-- =====================================================================
--  Multiservicios Cruz — esquema de base de datos (Supabase / Postgres)
--  Pegar completo en: Supabase → SQL Editor → New query → Run
--  Se puede volver a ejecutar sin perder datos.
-- =====================================================================

-- ---------- Tablas ----------

-- Qué rol tiene cada usuario de Supabase Auth.
create table if not exists public.perfiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  rol     text not null check (rol in ('almacen', 'ventas'))
);

create table if not exists public.productos (
  id        uuid primary key default gen_random_uuid(),
  nombre    text not null check (length(trim(nombre)) > 0),
  precio    numeric(10, 2) not null check (precio > 0),
  stock     integer not null default 0 check (stock >= 0),
  categoria text not null default 'General',
  ubicacion text not null default '',
  creado_en timestamptz not null default now()
);
create unique index if not exists productos_nombre_unico on public.productos (lower(trim(nombre)));

-- Todo cambio de stock: compras (ingreso), retiros (salida) y ventas.
create table if not exists public.movimientos (
  id          uuid primary key default gen_random_uuid(),
  producto_id uuid references public.productos (id) on delete set null,
  tipo        text not null check (tipo in ('ingreso', 'salida', 'venta')),
  cantidad    integer not null check (cantidad > 0),
  precio_unit numeric(10, 2),
  nota        text,
  anulada     boolean not null default false,
  fecha       timestamptz not null default now(),
  usuario_id  uuid default auth.uid()
);
create index if not exists movimientos_fecha_idx on public.movimientos (fecha desc);
create index if not exists movimientos_producto_idx on public.movimientos (producto_id);

-- ---------- Rol del usuario actual ----------

create or replace function public.mi_rol()
returns text
language sql stable security definer set search_path = public
as $$ select rol from public.perfiles where user_id = auth.uid() $$;

-- ---------- Seguridad: nadie entra sin usuario y rol ----------

alter table public.perfiles    enable row level security;
alter table public.productos   enable row level security;
alter table public.movimientos enable row level security;

drop policy if exists "ver mi perfil" on public.perfiles;
create policy "ver mi perfil" on public.perfiles
  for select to authenticated using (user_id = auth.uid());

drop policy if exists "ver productos" on public.productos;
create policy "ver productos" on public.productos
  for select to authenticated using (public.mi_rol() is not null);

drop policy if exists "almacen edita productos" on public.productos;
create policy "almacen edita productos" on public.productos
  for update to authenticated using (public.mi_rol() = 'almacen') with check (public.mi_rol() = 'almacen');

drop policy if exists "almacen elimina productos" on public.productos;
create policy "almacen elimina productos" on public.productos
  for delete to authenticated using (public.mi_rol() = 'almacen');

drop policy if exists "ver movimientos" on public.movimientos;
create policy "ver movimientos" on public.movimientos
  for select to authenticated using (public.mi_rol() is not null);

-- El stock NO se puede tocar directamente: solo con las funciones de abajo.
-- Permisos explícitos (no dependen de "Grant API access to new tables automatically").
revoke all on public.perfiles, public.productos, public.movimientos from anon, authenticated;
grant usage on schema public to authenticated;
grant select on public.perfiles, public.productos, public.movimientos to authenticated;
grant update (nombre, precio, categoria, ubicacion) on public.productos to authenticated;
grant delete on public.productos to authenticated;
grant execute on function public.mi_rol() to authenticated;

-- ---------- Operaciones (atómicas: dos celulares a la vez no descuadran el stock) ----------

create or replace function public.crear_producto(
  p_id uuid, p_nombre text, p_precio numeric, p_stock integer, p_categoria text, p_ubicacion text
) returns public.productos
language plpgsql security definer set search_path = public
as $$
declare v public.productos;
begin
  if public.mi_rol() is distinct from 'almacen' then raise exception 'Solo el almacén puede crear productos.'; end if;
  if p_stock < 0 then raise exception 'El stock debe ser 0 o más.'; end if;
  begin
    insert into public.productos (id, nombre, precio, stock, categoria, ubicacion)
    values (coalesce(p_id, gen_random_uuid()), trim(p_nombre), p_precio, p_stock,
            coalesce(nullif(trim(p_categoria), ''), 'General'), coalesce(trim(p_ubicacion), ''))
    returning * into v;
  exception when unique_violation then
    raise exception 'Ya existe un producto con ese nombre. Búscalo y añádele stock.';
  end;
  if p_stock > 0 then
    insert into public.movimientos (producto_id, tipo, cantidad, nota, fecha)
    values (v.id, 'ingreso', p_stock, 'Stock inicial', v.creado_en);
  end if;
  return v;
end $$;

create or replace function public.ajustar_stock(p_producto uuid, p_delta integer, p_nota text default null)
returns public.productos
language plpgsql security definer set search_path = public
as $$
declare v public.productos;
begin
  if public.mi_rol() is distinct from 'almacen' then raise exception 'Solo el almacén puede cambiar el stock.'; end if;
  if p_delta = 0 then raise exception 'La cantidad debe ser 1 o más.'; end if;
  update public.productos set stock = stock + p_delta
   where id = p_producto and stock + p_delta >= 0
  returning * into v;
  if not found then
    select * into v from public.productos where id = p_producto;
    if not found then raise exception 'Producto no encontrado.'; end if;
    raise exception 'No puedes quitar %: solo hay %.', -p_delta, v.stock;
  end if;
  insert into public.movimientos (producto_id, tipo, cantidad, nota)
  values (p_producto, case when p_delta > 0 then 'ingreso' else 'salida' end, abs(p_delta), nullif(trim(p_nota), ''));
  return v;
end $$;

create or replace function public.vender(p_producto uuid, p_cantidad integer, p_id uuid default null)
returns public.movimientos
language plpgsql security definer set search_path = public
as $$
declare
  v_prod public.productos;
  v_mov  public.movimientos;
begin
  if public.mi_rol() is null then raise exception 'Inicia sesión para vender.'; end if;
  if p_cantidad is null or p_cantidad <= 0 then raise exception 'La cantidad debe ser 1 o más.'; end if;
  update public.productos set stock = stock - p_cantidad
   where id = p_producto and stock >= p_cantidad
  returning * into v_prod;
  if not found then
    select * into v_prod from public.productos where id = p_producto;
    if not found then raise exception 'Producto no encontrado.'; end if;
    raise exception 'Solo hay % en stock.', v_prod.stock;
  end if;
  insert into public.movimientos (id, producto_id, tipo, cantidad, precio_unit)
  values (coalesce(p_id, gen_random_uuid()), p_producto, 'venta', p_cantidad, v_prod.precio)
  returning * into v_mov;
  return v_mov;
end $$;

create or replace function public.anular_venta(p_venta uuid)
returns void
language plpgsql security definer set search_path = public
as $$
declare v public.movimientos;
begin
  if public.mi_rol() is distinct from 'almacen' then raise exception 'Solo el almacén puede anular ventas.'; end if;
  update public.movimientos set anulada = true
   where id = p_venta and tipo = 'venta' and not anulada
  returning * into v;
  if found and v.producto_id is not null then
    update public.productos set stock = stock + v.cantidad where id = v.producto_id;
  end if;
end $$;

revoke execute on function public.crear_producto(uuid, text, numeric, integer, text, text) from public, anon;
revoke execute on function public.ajustar_stock(uuid, integer, text) from public, anon;
revoke execute on function public.vender(uuid, integer, uuid) from public, anon;
revoke execute on function public.anular_venta(uuid) from public, anon;
grant execute on function public.crear_producto(uuid, text, numeric, integer, text, text) to authenticated;
grant execute on function public.ajustar_stock(uuid, integer, text) to authenticated;
grant execute on function public.vender(uuid, integer, uuid) to authenticated;
grant execute on function public.anular_venta(uuid) to authenticated;

-- ---------- Tiempo real: los otros celulares se enteran al instante ----------

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    begin alter publication supabase_realtime add table public.productos;   exception when duplicate_object then null; end;
    begin alter publication supabase_realtime add table public.movimientos; exception when duplicate_object then null; end;
  end if;
end $$;
