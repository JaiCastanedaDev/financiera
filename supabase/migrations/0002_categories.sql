-- Categorías: predefinidas del sistema (user_id null, solo lectura para
-- todos los usuarios) o propias (user_id del dueño).
create table if not exists categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 40),
  applies_to text not null check (applies_to in ('income', 'expense', 'both')),
  created_at timestamptz not null default now()
);

create index if not exists categories_user_id_idx on categories (user_id);

-- Nombre único entre las categorías del sistema, para poder sembrar de
-- forma idempotente (ON CONFLICT) si la migración se re-ejecuta.
create unique index if not exists categories_system_name_idx
  on categories (name) where user_id is null;

-- Seed de categorías predefinidas del sistema (user_id = null).
-- "Sin categorizar" es obligatoria: es el fallback usado por el registro
-- rápido cuando el usuario no elige categoría (FR-002, Historia 1 Escenario 3).
insert into categories (name, applies_to, user_id) values
  ('Sin categorizar', 'both', null),
  ('Salario', 'income', null),
  ('Otros ingresos', 'income', null),
  ('Comida', 'expense', null),
  ('Transporte', 'expense', null),
  ('Entretenimiento', 'expense', null),
  ('Servicios', 'expense', null),
  ('Salud', 'expense', null)
on conflict (name) where user_id is null do nothing;
