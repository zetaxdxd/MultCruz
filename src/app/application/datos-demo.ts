import { Db, Movimiento, Producto, dbVacia } from '../core/domain/models';
import { DIA_MS } from '../core/domain/fechas';

/** Productos de ejemplo con 35 días de ventas, para probar el sistema y el asistente. */
const CATALOGO: Array<[string, string, number, number, number, string]> = [
  // nombre, categoría, precio, stock final, ventas por día, ubicación
  ['Cargador tipo C 20W', 'Cargadores', 25, 4, 0.6, 'Vitrina 1'],
  ['Cargador micro USB', 'Cargadores', 15, 9, 0.3, 'Vitrina 1'],
  ['Cable USB tipo C 1m', 'Cargadores', 10, 26, 0.9, 'Vitrina 1'],
  ['Batería AA Duracell (par)', 'Baterías', 6, 30, 1.2, 'Mostrador'],
  ['Batería AAA Panasonic (par)', 'Baterías', 5, 3, 0.8, 'Mostrador'],
  ['Foco LED 12W', 'Electricidad', 8, 22, 0.5, 'Estante 2'],
  ['Extensión 3 tomas 3m', 'Electricidad', 18, 7, 0.1, 'Estante 2'],
  ['Licuadora Oster', 'Electrodomésticos', 189, 2, 0.06, 'Caja grande - depósito'],
  ['Hervidor eléctrico 1.7L', 'Electrodomésticos', 65, 5, 0.05, 'Caja grande - depósito'],
  ['Balde 12 litros', 'Plastiquería', 12, 14, 0.3, 'Colgado en la entrada'],
  ['Tina plástica grande', 'Plastiquería', 25, 6, 0.07, 'Debajo del mostrador'],
  ['Táper set x3', 'Plastiquería', 15, 10, 0.4, 'Estante 3'],
  ['Muñeca bebé con biberón', 'Juguetes', 35, 8, 0, 'Estante juguetes'],
  ['Carrito a fricción', 'Juguetes', 12, 18, 0.25, 'Estante juguetes'],
  ['Audífonos con cable', 'Accesorios', 15, 5, 0.5, 'Vitrina 2'],
  ['Pegamento instantáneo', 'Ferretería', 3, 40, 0.7, 'Mostrador'],
];

export function generarDatosDemo(ahora = new Date()): Db {
  let semilla = 7;
  const azar = () => ((semilla = (semilla * 16807) % 2147483647) / 2147483647);
  const id = () => crypto.randomUUID();
  const db = dbVacia();
  const inicio = ahora.getTime() - 40 * DIA_MS;

  for (const [nombre, categoria, precio, stockFinal, ritmo, ubicacion] of CATALOGO) {
    const producto: Producto = {
      id: id(), nombre, categoria, precio, stock: stockFinal, ubicacion,
      creadoEn: new Date(inicio).toISOString(),
    };
    const ventas: Movimiento[] = [];
    for (let d = 35; d >= 1; d--) {
      const n = Math.floor(ritmo + azar());
      if (!n) continue;
      const fecha = new Date(ahora.getTime() - d * DIA_MS);
      fecha.setHours(8 + Math.floor(azar() * 12), Math.floor(azar() * 60));
      ventas.push({ id: id(), productoId: producto.id, tipo: 'venta', cantidad: n, fecha: fecha.toISOString(), precioUnit: precio });
    }
    const vendido = ventas.reduce((s, v) => s + v.cantidad, 0);
    const reposicion = Math.ceil(vendido / 2);
    db.movimientos.push(
      { id: id(), productoId: producto.id, tipo: 'ingreso', cantidad: stockFinal + vendido - reposicion, fecha: producto.creadoEn, nota: 'Stock inicial' },
      ...(reposicion > 0
        ? [{ id: id(), productoId: producto.id, tipo: 'ingreso' as const, cantidad: reposicion, fecha: new Date(ahora.getTime() - 15 * DIA_MS).toISOString(), nota: 'Compra en Tarapoto' }]
        : []),
      ...ventas,
    );
    db.productos.push(producto);
  }
  return db;
}
