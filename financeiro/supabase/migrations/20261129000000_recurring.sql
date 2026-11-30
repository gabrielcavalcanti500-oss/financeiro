-- =========================================================
-- Contas fixas (recorrentes) em conta ou cartão
-- =========================================================
create table public.recurring_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  type text not null check (type in ('income', 'expense')),
  description text not null,
  amount numeric(14,2) not null check (amount > 0),
  category_id uuid references public.categories (id) on delete set null,
  account_id uuid references public.financial_accounts (id) on delete cascade,
  card_id uuid references public.credit_cards (id) on delete cascade,
  day_of_month int not null check (day_of_month between 1 and 28),
  start_month date not null check (extract(day from start_month) = 1),
  end_month date check (end_month is null or (extract(day from end_month) = 1 and end_month >= start_month)),
  -- Último mês (dia 1) já gerado: impede gerar de novo o que você excluiu.
  generated_through date,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- Ou em conta (receita/despesa), ou em cartão (só despesa).
  constraint recurring_account_or_card check (
    (account_id is not null and card_id is null)
    or (card_id is not null and account_id is null and type = 'expense')
  )
);
create index recurring_user_idx on public.recurring_transactions (user_id);

create trigger trg_recurring_updated before update on public.recurring_transactions
  for each row execute function public.set_updated_at();

alter table public.recurring_transactions enable row level security;
create policy "recurring: all own" on public.recurring_transactions
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and (account_id is null or exists (
      select 1 from public.financial_accounts a
      where a.id = account_id and a.user_id = (select auth.uid())))
    and (card_id is null or exists (
      select 1 from public.credit_cards c
      where c.id = card_id and c.user_id = (select auth.uid())))
    and (category_id is null or exists (
      select 1 from public.categories c
      where c.id = category_id and c.user_id = (select auth.uid())))
  );

grant select, insert, update, delete on public.recurring_transactions to authenticated;

-- Liga cada lançamento gerado à sua conta fixa.
alter table public.transactions
  add column recurring_id uuid references public.recurring_transactions (id) on delete set null;

-- ---------- gerar os lançamentos ----------
-- Conta: cria pendentes até p_months_ahead meses à frente.
-- Cartão: cria a compra no dia da cobrança (só quando o dia chega), já na fatura certa.
-- É seguro chamar quantas vezes quiser: só gera o que ainda não foi gerado.
create or replace function public.generate_recurring_transactions(p_months_ahead int default 2)
returns int
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_now timestamp := (now() at time zone 'America/Sao_Paulo');
  v_today date := v_now::date;
  v_cur date := make_date(extract(year from v_now)::int, extract(month from v_now)::int, 1);
  v_ahead int := least(greatest(coalesce(p_months_ahead, 2), 0), 12);
  v_total int := 0;
  r record;
  v_m date;
  v_limit date;
  v_last date;
  v_d date;
  v_inv date;
  v_closing int;
begin
  if v_user is null then raise exception 'NOT_AUTHENTICATED'; end if;

  -- "for update" evita gerar em dobro se duas telas chamarem ao mesmo tempo.
  for r in
    select * from public.recurring_transactions where is_active for update
  loop
    v_last := null;
    v_m := coalesce((r.generated_through + interval '1 month')::date, r.start_month);
    if v_m < (v_cur - interval '24 months')::date then
      v_m := (v_cur - interval '24 months')::date;
    end if;

    if r.card_id is not null then
      v_limit := v_cur;
      select c.closing_day into v_closing from public.credit_cards c where c.id = r.card_id;
    else
      v_limit := (v_cur + (v_ahead * interval '1 month'))::date;
    end if;
    if r.end_month is not null and r.end_month < v_limit then
      v_limit := r.end_month;
    end if;

    while v_m <= v_limit loop
      v_d := (v_m + (r.day_of_month - 1) * interval '1 day')::date;

      if r.card_id is not null then
        exit when v_d > v_today; -- ainda não chegou o dia da cobrança
        v_inv := public.card_first_invoice(v_closing, v_d);

        insert into public.transactions (
          user_id, card_id, category_id, type, description, amount, transaction_date,
          payment_method, status, source,
          purchase_group_id, purchase_date, installment_number, installments_count,
          invoice_year, invoice_month, recurring_id
        ) values (
          r.user_id, r.card_id, r.category_id, 'expense', r.description, r.amount, v_d,
          'credit_card', 'paid', 'system',
          gen_random_uuid(), v_d, 1, 1,
          extract(year from v_inv)::int, extract(month from v_inv)::int, r.id
        );
      else
        insert into public.transactions (
          user_id, account_id, category_id, type, description, amount, transaction_date,
          status, source, recurring_id
        ) values (
          r.user_id, r.account_id, r.category_id, r.type, r.description, r.amount, v_d,
          'pending', 'system', r.id
        );
      end if;

      v_total := v_total + 1;
      v_last := v_m;
      v_m := (v_m + interval '1 month')::date;
    end loop;

    if v_last is not null then
      update public.recurring_transactions
         set generated_through = v_last
       where id = r.id;
    end if;
  end loop;

  return v_total;
end;
$$;

-- Exclui a conta fixa e as cobranças futuras ainda pendentes dela.
-- O que já foi pago (e as compras já feitas no cartão) continua no histórico.
create or replace function public.delete_recurring(p_id uuid)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_now timestamp := (now() at time zone 'America/Sao_Paulo');
  v_cur date := make_date(extract(year from v_now)::int, extract(month from v_now)::int, 1);
begin
  delete from public.transactions t
  where t.recurring_id = p_id
    and t.status = 'pending'
    and t.card_id is null
    and t.transaction_date >= v_cur;

  delete from public.recurring_transactions r where r.id = p_id;
  if not found then raise exception 'RECURRING_NOT_FOUND'; end if;
end;
$$;

grant execute on function public.generate_recurring_transactions(integer) to authenticated;
grant execute on function public.delete_recurring(uuid) to authenticated;