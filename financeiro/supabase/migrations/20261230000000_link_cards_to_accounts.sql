-- =========================================================
-- Vincula cartão de crédito a uma conta (conta padrão da fatura)
-- =========================================================
-- O vínculo é opcional e não altera o saldo da conta.
-- O saldo só muda quando a fatura é paga usando essa conta.

alter table public.credit_cards
  add column account_id uuid references public.financial_accounts (id) on delete set null;

create index credit_cards_account_idx on public.credit_cards (account_id);

-- O cartão só pode apontar para uma conta do próprio usuário.
drop policy "cards: all own" on public.credit_cards;
create policy "cards: all own" on public.credit_cards
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and (account_id is null or exists (
      select 1 from public.financial_accounts a
      where a.id = account_id and a.user_id = (select auth.uid())))
  );

-- Expõe a conta vinculada junto ao resumo do cartão.
create or replace view public.card_summary
with (security_invoker = true) as
select
  c.id as card_id,
  c.user_id,
  c.name,
  c.credit_limit,
  c.closing_day,
  c.due_day,
  coalesce(sum(t.amount) filter (where t.type = 'expense'), 0)
    - coalesce(sum(t.amount) filter (where t.type = 'card_payment'), 0) as used,
  c.credit_limit
    - (coalesce(sum(t.amount) filter (where t.type = 'expense'), 0)
       - coalesce(sum(t.amount) filter (where t.type = 'card_payment'), 0)) as available,
  c.account_id,
  a.name as account_name
from public.credit_cards c
left join public.financial_accounts a on a.id = c.account_id
left join public.transactions t on t.card_id = c.id
group by c.id, a.name;

grant select on public.card_summary to authenticated;
