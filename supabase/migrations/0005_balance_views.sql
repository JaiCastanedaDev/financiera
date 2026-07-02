-- Vistas y función de agregación derivadas de movements/accounts.
-- Ninguna usa SECURITY DEFINER: heredan/respetan RLS de las tablas base
-- (Artículo III) y nunca almacenan un saldo desincronizado (Artículo II).

-- Balance por cuenta: derivado de movements para 'spending',
-- manual_balance_cents para 'savings'.
create or replace view account_balances as
select
  a.id as account_id,
  a.user_id,
  a.name,
  a.type,
  case
    when a.type = 'savings' then a.manual_balance_cents
    else coalesce(
      sum(
        case
          when m.type = 'income' then m.amount_cents
          when m.type = 'expense' then -m.amount_cents
          else 0
        end
      ),
      0
    )
  end::bigint as balance_cents
from accounts a
left join movements m on m.account_id = a.id and a.type = 'spending'
group by a.id, a.user_id, a.name, a.type, a.manual_balance_cents;

-- Totales por categoría y mes (desglose de ingresos/gastos).
create or replace view category_totals as
select
  m.user_id,
  m.category_id,
  c.name as category_name,
  m.type,
  date_trunc('month', m.occurred_on)::date as period_month,
  sum(m.amount_cents)::bigint as total_cents
from movements m
join categories c on c.id = m.category_id
group by m.user_id, m.category_id, c.name, m.type, date_trunc('month', m.occurred_on);

-- Totales de ingresos/gastos para un rango de fechas arbitrario.
-- SECURITY INVOKER (por defecto): respeta RLS y filtra explícitamente por
-- auth.uid(), por lo que un usuario solo puede obtener sus propios totales.
create or replace function period_totals(p_start date, p_end date)
returns table (income_cents bigint, expense_cents bigint)
language sql
security invoker
stable
as $$
  select
    coalesce(sum(amount_cents) filter (where type = 'income'), 0)::bigint,
    coalesce(sum(amount_cents) filter (where type = 'expense'), 0)::bigint
  from movements
  where user_id = auth.uid()
    and occurred_on between p_start and p_end;
$$;
