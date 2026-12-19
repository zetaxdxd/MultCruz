# Multiservicios Cruz

Inventario y ventas para celular. Angular 19 (PWA instalable) + Postgres en Supabase + hosting gratis en Render.

```
Celular dueño  ─┐                         ┌─ Render: la app (pantallas)
                ├──► internet ──────────► │
Celular ventas ─┘                         └─ Supabase: Postgres + API + usuarios
```

## Puesta en marcha (una sola vez)

### 1. Subir el código a GitHub
1. En github.com → **New repository** → nombre `multiservicios-cruz` → **Private** → *sin* README ni .gitignore → Create.
2. En esta carpeta:
   ```bash
   git remote add origin https://github.com/TU_USUARIO/multiservicios-cruz.git
   git push -u origin main
   ```

### 2. Crear la base de datos en Supabase
1. supabase.com → **New project** → nombre `multiservicios-cruz`, región **São Paulo (sa-east-1)** (la más cercana a Perú), guarda la contraseña de la base de datos.
2. **SQL Editor → New query** → pega todo `supabase/esquema.sql` → **Run**.
3. **Authentication → Users → Add user → Create new user** (marca *Auto Confirm User*), dos veces:
   - `almacen@multiservicioscruz.com` con contraseña = PIN de 6 números del dueño
   - `ventas@multiservicioscruz.com` con contraseña = PIN de 6 números del vendedor
   (Si cambias los correos, cámbialos también en `src/environments/environment.ts` y en `supabase/usuarios.sql`.)
4. **SQL Editor** → pega `supabase/usuarios.sql` → **Run**. Debe mostrar 2 filas.
5. **Project Settings → API** (o botón **Connect**): copia la **Project URL** y la **anon / publishable key**.
   ⚠️ Nunca uses la *service_role / secret* key en la app.

### 3. Conectar la app
Pega la URL y la key en `src/environments/environment.ts`, luego:
```bash
git commit -am "Conectar Supabase" && git push
```

### 4. Publicar en Render
1. render.com → entra con GitHub → **New → Static Site** → elige el repositorio.
2. Build command: `npm ci && npx ng build` · Publish directory: `dist/multiservicios-cruz/browser`
   (o **New → Blueprint**, que lee `render.yaml`).
3. Te da un enlace `https://multiservicios-cruz.onrender.com`. Cada `git push` vuelve a publicar solo.

### 5. Instalar en los celulares
Abrir el enlace en Chrome → menú ⋮ → **Instalar aplicación** (o "Agregar a pantalla principal").

## Usuarios
| Rol | Entra con | Qué hace |
|---|---|---|
| Almacén (dueño) | PIN de 6 números | Productos, añadir/quitar stock, alertas, asistente, historial, anular ventas |
| Ventas | PIN de 6 números | Buscar producto, vender con confirmación, ver ventas de hoy |

Sin Supabase configurado (URL vacía) la app funciona en **modo prueba**: datos solo en ese celular, PIN 1234 / 0000.

## Seguridad (en Postgres, no en la app)
- Sin usuario con rol no se ve nada (Row Level Security).
- El stock solo cambia con las funciones `crear_producto`, `ajustar_stock`, `vender`, `anular_venta`; nadie puede editarlo directamente.
- Ventas no puede cambiar precios, stock ni anular ventas.
- Dos celulares vendiendo el último producto a la vez: solo una venta pasa.

## Arquitectura (limpia)
```
src/app/
  core/domain/            Reglas del negocio (alertas, búsqueda, asesor). Sin Angular.
  core/ports/             Interfaces: InventarioRepository, Autenticador.
  application/            Casos de uso: InventarioService, SesionService.
  infrastructure/supabase Adaptador Postgres/Supabase.
  infrastructure/local    Adaptador modo prueba (localStorage).
  presentation/           Pantallas y componentes.
supabase/                 SQL del esquema y de usuarios.
```

## Desarrollo
```bash
npm install
npx ng serve      # http://localhost:4200
npx ng build      # dist/multiservicios-cruz/browser
```
