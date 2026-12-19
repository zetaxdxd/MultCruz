/**
 * Solo para `ng serve` (desarrollo): MODO PRUEBA, datos en el navegador.
 * Así se puede probar sin tocar los datos reales de la tienda.
 * La versión publicada (ng build) usa environment.ts, conectada a Supabase.
 */
export const environment = {
  supabase: { url: '', anonKey: '' },
  usuarios: {
    almacen: 'almacen@multiservicioscruz.com',
    ventas: 'ventas@multiservicioscruz.com',
  },
};
