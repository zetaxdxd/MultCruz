import { Injectable } from '@angular/core';
import { CambiosProducto, Datos, InventarioRepository } from '../../core/ports/inventario.repository';
import { Db, Movimiento, NuevoProducto, Producto, dbVacia } from '../../core/domain/models';
import { normalizar } from '../../core/domain/busqueda';

const CLAVE = 'multiservicios-cruz:db';

/** MODO PRUEBA: los datos viven solo en este celular. Imita las mismas reglas que Postgres. */
@Injectable()
export class LocalInventarioRepository extends InventarioRepository {
  readonly modoLocal = true;

  async cargar(): Promise<Datos> {
    const db = this.leer();
    return { productos: db.productos, movimientos: db.movimientos };
  }

  async crearProducto(d: NuevoProducto & { id: string }): Promise<Producto> {
    return this.cambiar((db) => {
      if (db.productos.some((p) => normalizar(p.nombre) === normalizar(d.nombre))) {
        throw new Error('Ya existe un producto con ese nombre. Búscalo y añádele stock.');
      }
      const ahora = new Date().toISOString();
      const p: Producto = {
        id: d.id, nombre: d.nombre.trim(), precio: d.precio, stock: d.stock,
        categoria: d.categoria?.trim() || 'General', ubicacion: d.ubicacion?.trim() || '', creadoEn: ahora,
      };
      db.productos.push(p);
      if (p.stock > 0) db.movimientos.push(this.mov(p.id, 'ingreso', p.stock, { nota: 'Stock inicial', fecha: ahora }));
      return p;
    });
  }

  async editarProducto(id: string, cambios: CambiosProducto): Promise<void> {
    this.cambiar((db) => Object.assign(this.buscar(db, id), cambios));
  }

  async eliminarProducto(id: string): Promise<void> {
    this.cambiar((db) => (db.productos = db.productos.filter((p) => p.id !== id)));
  }

  async ajustarStock(id: string, delta: number, nota: string): Promise<void> {
    this.cambiar((db) => {
      const p = this.buscar(db, id);
      if (p.stock + delta < 0) throw new Error(`No puedes quitar ${-delta}: solo hay ${p.stock}.`);
      p.stock += delta;
      db.movimientos.push(this.mov(id, delta > 0 ? 'ingreso' : 'salida', Math.abs(delta), { nota: nota.trim() || undefined }));
    });
  }

  async vender(id: string, cantidad: number, ventaId: string): Promise<Movimiento> {
    return this.cambiar((db) => {
      const p = this.buscar(db, id);
      if (cantidad > p.stock) throw new Error(`Solo hay ${p.stock} en stock.`);
      p.stock -= cantidad;
      const v = { ...this.mov(id, 'venta', cantidad, { precioUnit: p.precio }), id: ventaId };
      db.movimientos.push(v);
      return v;
    });
  }

  async anularVenta(ventaId: string): Promise<void> {
    this.cambiar((db) => {
      const v = db.movimientos.find((m) => m.id === ventaId && m.tipo === 'venta' && !m.anulada);
      if (!v) return;
      v.anulada = true;
      const p = db.productos.find((x) => x.id === v.productoId);
      if (p) p.stock += v.cantidad;
    });
  }

  /** Avisa si otra pestaña del mismo navegador cambia los datos. */
  escucharCambios(alCambiar: () => void): () => void {
    const fn = (e: StorageEvent) => e.key === CLAVE && alCambiar();
    window.addEventListener('storage', fn);
    return () => window.removeEventListener('storage', fn);
  }

  async reemplazarTodo(datos: Datos): Promise<void> {
    this.guardar({ ...dbVacia(), productos: datos.productos, movimientos: datos.movimientos });
  }

  // ----- utilidades -----
  private leer(): Db {
    try {
      const crudo = localStorage.getItem(CLAVE);
      return crudo ? { ...dbVacia(), ...(JSON.parse(crudo) as Partial<Db>) } : dbVacia();
    } catch {
      return dbVacia();
    }
  }

  private guardar(db: Db): void {
    localStorage.setItem(CLAVE, JSON.stringify(db));
  }

  private cambiar<T>(fn: (db: Db) => T): T {
    const db = this.leer();
    const r = fn(db);
    this.guardar(db);
    return r;
  }

  private buscar(db: Db, id: string): Producto {
    const p = db.productos.find((x) => x.id === id);
    if (!p) throw new Error('Producto no encontrado.');
    return p;
  }

  private mov(productoId: string, tipo: Movimiento['tipo'], cantidad: number, extra: Partial<Movimiento> = {}): Movimiento {
    return { id: crypto.randomUUID(), productoId, tipo, cantidad, fecha: new Date().toISOString(), ...extra };
  }
}
