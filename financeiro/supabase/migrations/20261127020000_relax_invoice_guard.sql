-- Excluir compra: só bloqueia se o pagamento já registrado passaria a ser maior que o novo total.
create or replace function public.delete_card_purchase(p_group_id uuid)
returns int
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_count int;
begin
  if exists (
    select 1
    from (
      select t.card_id, t.invoice_year, t.invoice_month, sum(t.amount) as removing
      from public.transactions t
      where t.purchase_group_id = p_group_id and t.type = 'expense'
      group by t.card_id, t.invoice_year, t.invoice_month
    ) r
    join public.card_invoices i
      on i.card_id = r.card_id
     and i.invoice_year = r.invoice_year
     and i.invoice_month = r.invoice_month
    where i.total - r.removing < i.paid
  ) then
    raise exception 'INVOICE_HAS_PAYMENTS';
  end if;

  delete from public.transactions t
  where t.purchase_group_id = p_group_id and t.type = 'expense';
  get diagnostics v_count = row_count;

  if v_count = 0 then raise exception 'PURCHASE_NOT_FOUND'; end if;
  return v_count;
end;
$$;

-- Editar compra: recalcula tudo e, no fim, confere as faturas afetadas (antigas e novas).
-- Se alguma ficar com mais pago do que total, desfaz tudo.
create or replace function public.update_card_purchase(
  p_group_id uuid,
  p_card_id uuid,
  p_category_id uuid,
  p_description text,
  p_total numeric,
  p_installments int,
  p_date date,
  p_notes text default null
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_old_card uuid;
  v_old_date date;
  v_old_count int;
  v_old_source text;
  v_old_total numeric;
  v_old jsonb;
  v_closing int;
  v_cat_type text;
  v_first date;
  v_base numeric;
  v_amount numeric;
  v_inv date;
  i int;
begin
  if v_user is null then raise exception 'NOT_AUTHENTICATED'; end if;
  if p_total is null or p_total <= 0 then raise exception 'INVALID_AMOUNT'; end if;
  if p_installments < 1 or p_installments > 48 then raise exception 'INVALID_INSTALLMENTS'; end if;

  v_base := round(p_total / p_installments, 2);
  if v_base <= 0 then raise exception 'INVALID_AMOUNT'; end if;

  select t.card_id, t.purchase_date, t.installments_count, t.source
    into v_old_card, v_old_date, v_old_count, v_old_source
  from public.transactions t
  where t.purchase_group_id = p_group_id and t.type = 'expense'
  order by t.installment_number
  limit 1;
  if not found then raise exception 'PURCHASE_NOT_FOUND'; end if;

  select sum(t.amount) into v_old_total
  from public.transactions t
  where t.purchase_group_id = p_group_id and t.type = 'expense';

  select c.closing_day into v_closing from public.credit_cards c where c.id = p_card_id;
  if not found then raise exception 'CARD_NOT_FOUND'; end if;

  if p_category_id is not null then
    select c.type into v_cat_type from public.categories c where c.id = p_category_id;
    if v_cat_type is distinct from 'expense' then raise exception 'INVALID_CATEGORY'; end if;
  end if;

  -- Nada de dinheiro mudou: atualiza só os textos, no lugar.
  if v_old_card = p_card_id and v_old_date = p_date
     and v_old_count = p_installments and v_old_total = p_total then
    update public.transactions t
       set description = p_description, category_id = p_category_id, notes = p_notes
     where t.purchase_group_id = p_group_id and t.type = 'expense';
    return p_group_id;
  end if;

  -- Guarda as faturas em que a compra estava, para conferir no fim.
  select coalesce(jsonb_agg(distinct jsonb_build_array(t.card_id, t.invoice_year, t.invoice_month)), '[]'::jsonb)
    into v_old
  from public.transactions t
  where t.purchase_group_id = p_group_id and t.type = 'expense';

  delete from public.transactions t
  where t.purchase_group_id = p_group_id and t.type = 'expense';

  v_first := public.card_first_invoice(v_closing, p_date);

  for i in 1..p_installments loop
    v_amount := case when i = p_installments
                     then p_total - v_base * (p_installments - 1)
                     else v_base end;
    v_inv := (v_first + ((i - 1) * interval '1 month'))::date;

    insert into public.transactions (
      user_id, card_id, category_id, type, description, amount, transaction_date,
      payment_method, notes, status, source,
      purchase_group_id, purchase_date, installment_number, installments_count,
      invoice_year, invoice_month
    ) values (
      v_user, p_card_id, p_category_id, 'expense', p_description, v_amount,
      (p_date + ((i - 1) * interval '1 month'))::date,
      'credit_card', p_notes, 'paid', v_old_source,
      p_group_id, p_date, i, p_installments,
      extract(year from v_inv)::int, extract(month from v_inv)::int
    );
  end loop;

  -- Nenhuma fatura afetada (antiga ou nova) pode ficar com mais pago do que total.
  if exists (
    select 1
    from public.card_invoices i
    where i.paid > i.total
      and (i.card_id, i.invoice_year, i.invoice_month) in (
        select (e ->> 0)::uuid, (e ->> 1)::int, (e ->> 2)::int
        from jsonb_array_elements(v_old) e
        union
        select t.card_id, t.invoice_year, t.invoice_month
        from public.transactions t
        where t.purchase_group_id = p_group_id and t.type = 'expense'
      )
  ) then
    raise exception 'INVOICE_HAS_PAYMENTS';
  end if;

  return p_group_id;
end;
$$;