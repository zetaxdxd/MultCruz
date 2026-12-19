/**
 * Modelos del negocio. No dependen de Angular ni de dónde se guardan los datos.
 */

/** Primera alerta: "ya es hora de comprar". */
export const ALERTA_AMARILLA = 10;
/** Segunda alerta: "se está acabando". */
export const ALERTA_ROJA = 5;

export type Rol = 'almacen' | 'ventas';

export interface Producto {
  id: string;
  nombre: string;
  precio: number;
  stock: number;
  categoria: string;
  /** Dónde está guardado (vitrina, caja debajo del mostrador...). Evita que se pierda. */
  ubicacion: string;
  creadoEn: string; // ISO
}

export type TipoMovimiento = 'ingreso' | 'salida' | 'venta';

/** Todo cambio de stock queda registrado: compras, ventas y retiros. */
export interface Movimiento {
  id: string;
  productoId: string;
  tipo: TipoMovimiento;
  cantidad: number;
  fecha: string; // ISO
  nota?: string;
  /** Precio al que se vendió (solo ventas). */
  precioUnit?: number;
  anulada?: boolean;
}

export type NivelStock = 'agotado' | 'critico' | 'bajo' | 'ok';

export interface NuevoProducto {
  nombre: string;
  precio: number;
  stock: number;
  categoria?: string;
  ubicacion?: string;
}

/** Datos guardados en modo local (solo este celular). */
export interface Db {
  version: 1;
  productos: Producto[];
  movimientos: Movimiento[];
}

export function dbVacia(): Db {
  return { version: 1, productos: [], movimientos: [] };
}
