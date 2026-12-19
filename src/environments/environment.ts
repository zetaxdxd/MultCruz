/**
 * Configuración de la conexión a la base de datos.
 *
 * - url y anonKey: Supabase → Project Settings → API (o "Connect").
 *   La anon/publishable key es pública por diseño: la seguridad la ponen las reglas del archivo supabase/esquema.sql.
 *   NUNCA pongas aquí la "service_role" / "secret" key.
 * - Si url queda vacío, la app funciona en MODO PRUEBA: los datos se guardan solo en este celular.
 */
export const environment = {
  supabase: {
    url: 'https://rfimzkcnudiuftnleyak.supabase.co',
    anonKey: 'sb_publishable_sN6-31XrgtAn_SziP2EZjA_Ucn88OaN',
  },
  /** Correos de los dos usuarios creados en Supabase → Authentication → Users. */
  usuarios: {
    almacen: 'almacen@multiservicioscruz.com',
    ventas: 'ventas@multiservicioscruz.com',
  },
};
