import { Injectable, inject } from '@angular/core';
import { CambiosProducto, Datos, InventarioRepository } from '../../core/ports/inventario.repository';
import { Movimiento, NuevoProducto, Producto } from '../../core/domain/models';
import { SupabaseCliente, mensajeError } from './cliente';

// ----- Filas tal como están en Postgres (snake_case) -----
interface FilaProducto {
  id: string; nombre: string; precio: number | string; stock: number;
  categoria: string; ubicacion: string; creado_en: string;
}
interface FilaMovimiento {
  id: string; producto_id: string | null; tipo: Movimiento['tipo']; cantidad: number;
  precio_unit: number | string | null; nota: string | null; anulada: boolean; fecha: string;
}

const aProducto = (f: FilaProducto): Producto => ({
  id: f.id, nombre: f.nombre, precio: Number(f.precio), stock: f.stock,
  categoria: f.categoria, ubicacion: f.ubicacion, creadoEn: f.creado_en,
});

const aMovimiento = (f: FilaMovimiento): Movimiento => ({
  id: f.id, productoId: f.producto_id ?? '', tipo: f.tipo, cantidad: f.cantidad, fecha: f.fecha,
  precioUnit: f.precio_unit == null ? undefined : Number(f.precio_unit),
  nota: f.nota ?? undefined, anulada: f.anulada,
});

const PAGINA = 1000; // Supabase devuelve como máximo 1000 filas por consulta.

/** Datos compartidos en Postgres (Supabase). Las operaciones de stock son funciones atómicas del servidor. */
@Injectable()
export class SupabaseInventarioRepository extends InventarioRepository {
  readonly modoLocal = false;
  private readonly sb = inject(SupabaseCliente).db;

  async cargar(desde: Date): Promise<Datos> {
    const [productos, movimientos] = await Promise.all([
      this.todas<FilaProducto>((a, b) => this.sb.from('productos').select('*').order('nombre').range(a, b)),
      this.todas<FilaMovimiento>((a, b) =>
        this.sb.from('movimientos').select('*').gte('fecha', desde.toISOString()).order('fecha', { ascending: false }).range(a, b),
      ),
    ]);
    return { productos: productos.map(aProducto), movimientos: movimientos.map(aMovimiento) };
  }

  async crearProducto(d: NuevoProducto & { id: string }): Promise<Producto> {
    const fila = await this.rpc<FilaProducto>('crear_producto', {
      p_id: d.id, p_nombre: d.nombre, p_precio: d.precio, p_stock: d.stock,
      p_categoria: d.categoria ?? '', p_ubicacion: d.ubicacion ?? '',
    });
    return aProducto(fila);
  }

  async editarProducto(id: string, cambios: CambiosProducto): Promise<void> {
    const { data, error } = await this.sb.from('productos').update(cambios).eq('id', id).select('id');
    if (error) throw this.error(error);
    if (!data?.length) throw new Error('No tienes permiso para editar este producto.');
  }

  async eliminarProducto(id: string): Promise<void> {
    const { data, error } = await this.sb.from('productos').delete().eq('id', id).select('id');
    if (error) throw this.error(error);
    if (!data?.length) throw new Error('No tienes permiso para eliminar este producto.');
  }

  async ajustarStock(id: string, delta: number, nota: string): Promise<void> {
    await this.rpc('ajustar_stock', { p_producto: id, p_delta: delta, p_nota: nota || null });
  }

  async vender(id: string, cantidad: number, ventaId: string): Promise<Movimiento> {
    return aMovimiento(await this.rpc<FilaMovimiento>('vender', { p_producto: id, p_cantidad: cantidad, p_id: ventaId }));
  }

  async anularVenta(ventaId: string): Promise<void> {
    await this.rpc('anular_venta', { p_venta: ventaId });
  }

  escucharCambios(alCambiar: () => void): () => void {
    const canal = this.sb
      .channel('cambios-tienda')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'productos' }, alCambiar)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'movimientos' }, alCambiar)
      .subscribe();
    return () => void this.sb.removeChannel(canal);
  }

  async reemplazarTodo(): Promise<void> {
    throw new Error('Con la base de datos en la nube esta opción no está disponible.');
  }

  // ----- utilidades -----
  private async rpc<T>(fn: string, args: Record<string, unknown>): Promise<T> {
    const { data, error } = await this.sb.rpc(fn, args);
    if (error) throw this.error(error);
    return data as T;
  }

  private async todas<T>(consulta: (desde: number, hasta: number) => PromiseLike<{ data: T[] | null; error: unknown }>): Promise<T[]> {
    const filas: T[] = [];
    for (let i = 0; ; i += PAGINA) {
      const { data, error } = await consulta(i, i + PAGINA - 1);
      if (error) throw this.error(error);
      filas.push(...(data ?? []));
      if (!data || data.length < PAGINA) return filas;
    }
  }

  private error(e: unknown): Error {
    const err = e as { code?: string; message?: string };
    if (err.code === '23505') return new Error('Ya existe un producto con ese nombre.');
    if (err.code === '42501') return new Error('No tienes permiso para hacer esto.');
    return mensajeError(e);
  }
}
