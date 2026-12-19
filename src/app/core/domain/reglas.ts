import { ALERTA_AMARILLA, ALERTA_ROJA, NivelStock, NuevoProducto } from './models';

export function nivelStock(stock: number): NivelStock {
  if (stock <= 0) return 'agotado';
  if (stock <= ALERTA_ROJA) return 'critico';
  if (stock <= ALERTA_AMARILLA) return 'bajo';
  return 'ok';
}

export const ETIQUETA_NIVEL: Record<NivelStock, string> = {
  agotado: 'Agotado',
  critico: 'Por agotarse',
  bajo: 'Stock bajo',
  ok: 'Disponible',
};

export function mensajeAlerta(stock: number): string {
  const nivel = nivelStock(stock);
  if (nivel === 'agotado') return 'Se acabó. Ya no hay en tienda.';
  if (nivel === 'critico') return `Solo quedan ${stock}. Se está acabando.`;
  if (nivel === 'bajo') return `Quedan ${stock}. Creo que ya es necesario que compres.`;
  return `Hay ${stock} en stock.`;
}

/** Valida los datos de un producto nuevo; lanza un Error con un mensaje para el usuario. */
export function validarProducto(datos: NuevoProducto): void {
  if (!datos.nombre?.trim()) throw new Error('Escribe el nombre del producto.');
  if (!(Number(datos.precio) > 0)) throw new Error('El precio debe ser mayor a 0.');
  if (!Number.isInteger(Number(datos.stock)) || Number(datos.stock) < 0) {
    throw new Error('El stock debe ser un número entero (0 o más).');
  }
}

export function validarCantidad(cantidad: number): void {
  if (!Number.isInteger(cantidad) || cantidad <= 0) throw new Error('La cantidad debe ser 1 o más.');
}
