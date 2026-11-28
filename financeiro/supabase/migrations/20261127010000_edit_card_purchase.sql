-- Edita uma compra no cartão (todas as parcelas) de uma vez, tudo ou nada.
-- Se mudou só descrição/categoria/observação, atualiza no lugar (vale mesmo com fatura paga).
-- Se mudou valor, parcelas, data ou cartão, recalcula as parcelas e as faturas,
-- mas só se nenhuma fatura atual da compra tiver pagamento.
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

  -- Não mexe em faturas que já receberam pagamento.
  if exists (
    select 1
    from public.transactions t
    join public.transactions p
      on p.card_id = t.card_id
     and p.invoice_year = t.invoice_year
     and p.invoice_month = t.invoice_month
     and p.type = 'card_payment'
    where t.purchase_group_id = p_group_id and t.type = 'expense'
  ) then
    raise exception 'INVOICE_HAS_PAYMENTS';
  end if;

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

  return p_group_id;
end;
$$;

grant execute on function public.update_card_purchase(uuid, uuid, uuid, text, numeric, integer, date, text) to authenticated;