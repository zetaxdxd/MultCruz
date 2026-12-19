import { Injectable, computed, inject, signal } from '@angular/core';
import { Datos, InventarioRepository } from '../core/ports/inventario.repository';
import { ALERTA_AMARILLA, Movimiento, NuevoProducto, Producto } from '../core/domain/models';
import { nivelStock, validarCantidad, validarProducto } from '../core/domain/reglas';
import { analizarProducto, Analisis } from '../core/domain/asesor';
import { hace, inicioDelDia } from '../core/domain/fechas';
import { generarDatosDemo } from './datos-demo';

const CLAVE_CACHE = 'multiservicios-cruz:cache';
const CLAVE_AVISOS = 'multiservicios-cruz:avisos-cerrados';
/** Cuántos días de movimientos se traen (el asistente usa 30, el historial hasta 30). */
const DIAS_HISTORIA = 60;

export type EstadoConexion = 'cargando' | 'listo' | 'sin-conexion';

/** Casos de uso de la tienda: productos, stock, ventas y alertas. */
@Injectable({ providedIn: 'root' })
export class InventarioService {
  private readonly repo = inject(InventarioRepository);
  private readonly datos = signal<Datos>({ productos: [], movimientos: [] });
  private readonly avisosCerrados = signal<Record<string, string>>(leerJson(CLAVE_AVISOS, {}));
  private dejarDeEscuchar: (() => void) | null = null;
  private temporizador: ReturnType<typeof setTimeout> | undefined;

  readonly modoLocal = this.repo.modoLocal;
  readonly estado = signal<EstadoConexion>('cargando');
  readonly guardando = signal(false);

  readonly productos = computed(() =>
    [...this.datos().productos].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')),
  );
  readonly movimientos = computed(() => this.datos().movimientos);

  readonly ventas = computed(() =>
    this.movimientos()
      .filter((m) => m.tipo === 'venta')
      .sort((a, b) => b.fecha.localeCompare(a.fecha)),
  );

  /** Productos con 10 o menos, los más urgentes primero. */
  readonly alertas = computed(() =>
    this.productos()
      .filter((p) => p.stock <= ALERTA_AMARILLA)
      .sort((a, b) => a.stock - b.stock),
  );
  readonly alertasRojas = computed(() => this.alertas().filter((p) => nivelStock(p.stock) !== 'bajo'));

  readonly analisis = computed(() => {
    const movs = this.movimientos();
    const ahora = new Date();
    const mapa = new Map<string, Analisis>();
    for (const p of this.productos()) mapa.set(p.id, analizarProducto(p, movs, ahora));
    return mapa;
  });

  readonly resumenHoy = computed(() => {
    const desde = inicioDelDia().toISOString();
    const hoy = this.ventas().filter((v) => !v.anulada && v.fecha >= desde);
    return {
      ventas: hoy.length,
      unidades: hoy.reduce((s, v) => s + v.cantidad, 0),
      total: hoy.reduce((s, v) => s + v.cantidad * (v.precioUnit ?? 0), 0),
    };
  });

  /** Lo más vendido y lo que no se mueve en los últimos 30 días. */
  readonly rotacion = computed(() => {
    const desde = hace(30).toISOString();
    const vendidos = new Map<string, number>();
    for (const v of this.ventas()) {
      if (v.anulada || v.fecha < desde) continue;
      vendidos.set(v.productoId, (vendidos.get(v.productoId) ?? 0) + v.cantidad);
    }
    const conVentas = this.productos()
      .map((p) => ({ producto: p, cantidad: vendidos.get(p.id) ?? 0 }))
      .sort((a, b) => b.cantidad - a.cantidad);
    return {
      top: conVentas.filter((x) => x.cantidad > 0).slice(0, 5),
      sinMovimiento: conVentas.filter((x) => x.cantidad === 0 && x.producto.stock > 0),
    };
  });

  // ----- Ciclo de vida -----

  /** Se llama al iniciar sesión: carga los datos y escucha los cambios de otros celulares. */
  async iniciar(): Promise<void> {
    this.detener();
    await this.recargar();
    this.dejarDeEscuchar = this.repo.escucharCambios(() => this.programarRecarga());
    document.addEventListener('visibilitychange', this.alVolver);
    window.addEventListener('online', this.alVolver);
  }

  detener(): void {
    this.dejarDeEscuchar?.();
    this.dejarDeEscuchar = null;
    document.removeEventListener('visibilitychange', this.alVolver);
    window.removeEventListener('online', this.alVolver);
  }

  /** Al cerrar sesión: no dejar datos en el celular. */
  limpiar(): void {
    this.detener();
    localStorage.removeItem(CLAVE_CACHE);
    this.datos.set({ productos: [], movimientos: [] });
    this.estado.set('cargando');
  }

  async recargar(): Promise<void> {
    try {
      const datos = await this.repo.cargar(hace(DIAS_HISTORIA));
      this.datos.set(datos);
      this.estado.set('listo');
      if (!this.modoLocal) localStorage.setItem(CLAVE_CACHE, JSON.stringify(datos));
    } catch {
      // Sin señal: mostramos lo último que se descargó.
      const cache = leerJson<Datos | null>(CLAVE_CACHE, null);
      if (cache) this.datos.set(cache);
      this.estado.set('sin-conexion');
    }
  }

  private readonly alVolver = () => {
    if (document.visibilityState === 'visible') this.programarRecarga();
  };

  private programarRecarga(): void {
    clearTimeout(this.temporizador);
    this.temporizador = setTimeout(() => this.recargar(), 300);
  }

  // ----- Consultas -----

  producto(id: string): Producto | undefined {
    return this.datos().productos.find((p) => p.id === id);
  }

  movimientosDe(id: string, limite = 15): Movimiento[] {
    return this.movimientos()
      .filter((m) => m.productoId === id)
      .sort((a, b) => b.fecha.localeCompare(a.fecha))
      .slice(0, limite);
  }

  // ----- Operaciones (todas pasan por la base de datos) -----

  crearProducto(datos: NuevoProducto): Promise<Producto> {
    validarProducto(datos);
    return this.ejecutar(() =>
      this.repo.crearProducto({
        id: crypto.randomUUID(),
        nombre: datos.nombre.trim(),
        precio: Number(datos.precio),
        stock: Number(datos.stock),
        categoria: datos.categoria?.trim() || 'General',
        ubicacion: datos.ubicacion?.trim() || '',
      }),
    );
  }

  editarProducto(id: string, cambios: Partial<Pick<Producto, 'nombre' | 'precio' | 'categoria' | 'ubicacion'>>): Promise<void> {
    const actual = this.producto(id);
    if (!actual) throw new Error('Producto no encontrado.');
    validarProducto({ ...actual, ...cambios });
    return this.ejecutar(() =>
      this.repo.editarProducto(id, { ...cambios, nombre: (cambios.nombre ?? actual.nombre).trim(), precio: Number(cambios.precio ?? actual.precio) }),
    );
  }

  eliminarProducto(id: string): Promise<void> {
    return this.ejecutar(() => this.repo.eliminarProducto(id));
  }

  /** Añadir (+) o quitar (-) stock, dejando registro. */
  ajustarStock(id: string, delta: number, nota = ''): Promise<void> {
    validarCantidad(Math.abs(delta));
    return this.ejecutar(() => this.repo.ajustarStock(id, delta, nota));
  }

  vender(id: string, cantidad: number): Promise<Movimiento> {
    validarCantidad(cantidad);
    return this.ejecutar(() => this.repo.vender(id, cantidad, crypto.randomUUID()));
  }

  /** Corrige una venta equivocada: devuelve el stock. */
  anularVenta(ventaId: string): Promise<void> {
    return this.ejecutar(() => this.repo.anularVenta(ventaId));
  }

  // ----- Avisos del asistente (se recuerdan en cada celular) -----

  avisoVisible(p: Producto): boolean {
    return this.avisosCerrados()[p.id] !== nivelStock(p.stock);
  }

  cerrarAviso(p: Producto): void {
    this.avisosCerrados.update((a) => ({ ...a, [p.id]: nivelStock(p.stock) }));
    localStorage.setItem(CLAVE_AVISOS, JSON.stringify(this.avisosCerrados()));
  }

  // ----- Copias -----

  exportar(): string {
    return JSON.stringify({ version: 1, exportado: new Date().toISOString(), ...this.datos() }, null, 2);
  }

  importar(json: string): Promise<void> {
    const d = JSON.parse(json) as Datos;
    if (!Array.isArray(d.productos) || !Array.isArray(d.movimientos)) {
      throw new Error('El archivo no es una copia válida de Multiservicios Cruz.');
    }
    return this.ejecutar(() => this.repo.reemplazarTodo({ productos: d.productos, movimientos: d.movimientos }));
  }

  cargarDemo(): Promise<void> {
    const demo = generarDatosDemo();
    return this.ejecutar(() => this.repo.reemplazarTodo({ productos: demo.productos, movimientos: demo.movimientos }));
  }

  borrarTodo(): Promise<void> {
    return this.ejecutar(() => this.repo.reemplazarTodo({ productos: [], movimientos: [] }));
  }

  private async ejecutar<T>(operacion: () => Promise<T>): Promise<T> {
    if (this.guardando()) throw new Error('Espera, se está guardando lo anterior.');
    this.guardando.set(true);
    try {
      const r = await operacion();
      await this.recargar();
      return r;
    } finally {
      this.guardando.set(false);
    }
  }
}

function leerJson<T>(clave: string, porDefecto: T): T {
  try {
    const crudo = localStorage.getItem(clave);
    return crudo ? (JSON.parse(crudo) as T) : porDefecto;
  } catch {
    return porDefecto;
  }
}
