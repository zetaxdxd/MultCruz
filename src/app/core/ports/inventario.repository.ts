import { Movimiento, NuevoProducto, Producto } from '../domain/models';

export interface Datos {
  productos: Producto[];
  movimientos: Movimiento[];
}

export type CambiosProducto = Partial<Pick<Producto, 'nombre' | 'precio' | 'categoria' | 'ubicacion'>>;

/**
 * Puerto de datos. La aplicación solo conoce esta interfaz.
 * Implementaciones: Supabase (Postgres en la nube) y local (solo este celular, para pruebas).
 * Los errores se lanzan como Error con un mensaje listo para mostrar al usuario.
 */
export abstract class InventarioRepository {
  /** true = datos solo en este celular (modo prueba). */
  abstract readonly modoLocal: boolean;

  /** Todos los productos y los movimientos desde la fecha indicada. */
  abstract cargar(movimientosDesde: Date): Promise<Datos>;

  abstract crearProducto(datos: NuevoProducto & { id: string }): Promise<Producto>;
  abstract editarProducto(id: string, cambios: CambiosProducto): Promise<void>;
  abstract eliminarProducto(id: string): Promise<void>;
  abstract ajustarStock(id: string, delta: number, nota: string): Promise<void>;
  abstract vender(id: string, cantidad: number, ventaId: string): Promise<Movimiento>;
  abstract anularVenta(ventaId: string): Promise<void>;

  /** Avisa cuando otro celular cambia algo. Devuelve la función para dejar de escuchar. */
  abstract escucharCambios(alCambiar: () => void): () => void;

  /** Solo en modo local: reemplaza todos los datos (ejemplo, restaurar copia, borrar). */
  abstract reemplazarTodo(datos: Datos): Promise<void>;
}
