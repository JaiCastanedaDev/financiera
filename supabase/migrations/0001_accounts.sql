-- Cuentas donde el usuario tiene dinero. Modelo unificado con
-- 001-daily-expense-tracker: 'spending' deriva su saldo de movements,
-- 'savings' mantiene un saldo manual (fuera de alcance de esta funcionalidad).
create table if not exists accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  type text not null default 'spending' check (type in ('spending', 'savings')),
  manual_balance_cents bigint,
  created_at timestamptz not null default now(),
  constraint manual_balance_required_for_savings
    check (type <> 'savings' or manual_balance_cents is not null)
);

create index if not exists accounts_user_id_idx on accounts (user_id);
