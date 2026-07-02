-- Row Level Security: aislamiento estricto por usuario (Artículo III,
-- NO NEGOCIABLE). Ninguna tabla de datos de usuario queda sin RLS.

alter table accounts enable row level security;
alter table categories enable row level security;
alter table movements enable row level security;

-- accounts: solo el dueño puede leer/escribir sus propias cuentas.
create policy accounts_select_own on accounts
  for select using (auth.uid() = user_id);
create policy accounts_insert_own on accounts
  for insert with check (auth.uid() = user_id);
create policy accounts_update_own on accounts
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy accounts_delete_own on accounts
  for delete using (auth.uid() = user_id);

-- categories: lectura de categorías del sistema (user_id null) + propias;
-- escritura únicamente sobre las propias (nunca sobre las del sistema).
create policy categories_select_visible on categories
  for select using (user_id is null or auth.uid() = user_id);
create policy categories_insert_own on categories
  for insert with check (auth.uid() = user_id);
create policy categories_update_own on categories
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy categories_delete_own on categories
  for delete using (auth.uid() = user_id);

-- movements: solo el dueño puede leer/escribir sus propios movimientos.
create policy movements_select_own on movements
  for select using (auth.uid() = user_id);
create policy movements_insert_own on movements
  for insert with check (auth.uid() = user_id);
create policy movements_update_own on movements
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy movements_delete_own on movements
  for delete using (auth.uid() = user_id);
