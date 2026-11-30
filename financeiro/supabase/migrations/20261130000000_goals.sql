-- =========================================================
-- Metas de economia (caixinhas)
-- =========================================================
create table public.goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  target_amount numeric(14,2) not null check (target_amount > 0),
  deadline_month date check (deadline_month is null or extract(day from deadline_month) = 1),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index goals_user_idx on public.goals (user_id);

create trigger trg_goals_updated before update on public.goals
  for each row execute function public.set_updated_at();

alter table public.goals enable row level security;
create policy "goals: all own" on public.goals
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- Valores guardados (positivo) e retirados (negativo)
create table public.goal_contributions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  goal_id uuid not null references public.goals (id) on delete cascade,
  amount numeric(14,2) not null check (amount <> 0),
  contribution_date date not null default current_date,
  note text,
  created_at timestamptz not null default now()
);
create index goal_contributions_goal_idx on public.goal_contributions (goal_id);

alter table public.goal_contributions enable row level security;
create policy "goal_contributions: all own" on public.goal_contributions
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.goals g
      where g.id = goal_id and g.user_id = (select auth.uid())
    )
  );

grant select, insert, update, delete on public.goals to authenticated;
grant select, insert, update, delete on public.goal_contributions to authenticated;

-- Progresso: quanto já foi guardado em cada meta (soma exata, em NUMERIC)
create view public.goal_progress
with (security_invoker = true) as
select
  g.id as goal_id,
  g.user_id,
  g.name,
  g.target_amount,
  g.deadline_month,
  g.created_at,
  coalesce(sum(c.amount), 0) as saved
from public.goals g
left join public.goal_contributions c on c.goal_id = g.id
group by g.id;

grant select on public.goal_progress to authenticated;

-- Guardar (positivo) ou retirar (negativo). Impede retirar mais do que existe.
-- "for update" trava a meta enquanto confere, para duas telas não retirarem ao mesmo tempo.
create or replace function public.add_goal_contribution(
  p_goal_id uuid,
  p_amount numeric,
  p_date date,
  p_note text default null
)
returns numeric
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_saved numeric;
begin
  if v_user is null then raise exception 'NOT_AUTHENTICATED'; end if;
  if p_amount is null or p_amount = 0 then raise exception 'INVALID_AMOUNT'; end if;

  perform 1 from public.goals g where g.id = p_goal_id for update;
  if not found then raise exception 'GOAL_NOT_FOUND'; end if;

  select coalesce(sum(c.amount), 0) into v_saved
  from public.goal_contributions c
  where c.goal_id = p_goal_id;

  if v_saved + p_amount < 0 then
    raise exception 'INSUFFICIENT_GOAL_BALANCE:%', v_saved;
  end if;

  insert into public.goal_contributions (user_id, goal_id, amount, contribution_date, note)
  values (v_user, p_goal_id, p_amount, p_date, p_note);

  return v_saved + p_amount;
end;
$$;

grant execute on function public.add_goal_contribution(uuid, numeric, date, text) to authenticated;