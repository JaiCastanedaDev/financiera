-- Ingresos y gastos del usuario. El monto es siempre un entero positivo en
-- centavos; el signo aplicado (suma/resta) lo determina `type`.
create table if not exists movements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  account_id uuid not null references accounts (id) on delete restrict,
  category_id uuid not null references categories (id) on delete restrict,
  type text not null check (type in ('income', 'expense')),
  amount_cents bigint not null check (amount_cents > 0),
  occurred_on date not null default current_date,
  note text check (char_length(note) <= 280),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists movements_user_id_idx on movements (user_id);
create index if not exists movements_account_id_idx on movements (account_id);
create index if not exists movements_category_id_idx on movements (category_id);
create index if not exists movements_occurred_on_idx on movements (occurred_on);

create or replace function set_movements_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists movements_set_updated_at on movements;
create trigger movements_set_updated_at
  before update on movements
  for each row
  execute function set_movements_updated_at();

-- Un movimiento solo puede asociarse a una cuenta 'spending'; las cuentas
-- 'savings' (saldo manual, ver 001-daily-expense-tracker) quedan fuera de
-- alcance de esta funcionalidad.
create or replace function check_movement_account_is_spending()
returns trigger
language plpgsql
as $$
declare
  account_type text;
begin
  select type into account_type from accounts where id = new.account_id;
  if account_type is distinct from 'spending' then
    raise exception
      'movements.account_id debe referenciar una cuenta de tipo spending (id=%)',
      new.account_id;
  end if;
  return new;
end;
$$;

drop trigger if exists movements_check_account_type on movements;
create trigger movements_check_account_type
  before insert or update of account_id on movements
  for each row
  execute function check_movement_account_is_spending();
