-- =====================================================================
--  Asignar el rol a los dos usuarios.
--  Antes: créalos en Supabase → Authentication → Users → Add user
--  (marca "Auto Confirm User"). Usa los mismos correos que pusiste en
--  src/environments/environment.ts. La contraseña es el PIN de 6 números.
-- =====================================================================

insert into public.perfiles (user_id, rol)
select id, 'almacen' from auth.users where email = 'almacen@multiservicioscruz.com'
on conflict (user_id) do update set rol = excluded.rol;

insert into public.perfiles (user_id, rol)
select id, 'ventas' from auth.users where email = 'ventas@multiservicioscruz.com'
on conflict (user_id) do update set rol = excluded.rol;

-- Debe mostrar 2 filas:
select u.email, p.rol from public.perfiles p join auth.users u on u.id = p.user_id;
