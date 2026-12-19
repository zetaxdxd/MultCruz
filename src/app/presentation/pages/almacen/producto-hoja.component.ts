import { ChangeDetectionStrategy, Component, computed, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { InventarioService } from '../../../application/inventario.service';
import { mensajeAlerta } from '../../../core/domain/reglas';
import { HojaComponent } from '../../shared/hoja.component';
import { IconoComponent } from '../../shared/icono.component';
import { ConsejoComponent } from '../../shared/consejo.component';
import { AvisoService } from '../../shared/aviso.service';
import { PIPES } from '../../shared/formato';

const TIPO_TEXTO = { ingreso: 'Entró', salida: 'Retirado', venta: 'Vendido' } as const;

/** Detalle de un producto para el dueño: añadir/quitar stock, editar y ver su historial. */
@Component({
  selector: 'app-producto-hoja',
  imports: [FormsModule, HojaComponent, IconoComponent, ConsejoComponent, ...PIPES],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-hoja (cerrar)="cerrar.emit()">
      @if (producto(); as p) {
        @if (!editando()) {
          <div class="detalle-cab">
            <span class="pildora" [attr.data-nivel]="p.stock | nivel">{{ p.stock | etiquetaNivel }}</span>
            <h2>{{ p.nombre }}</h2>
            <p class="tenue">{{ p.categoria }} · {{ p.precio | soles }}</p>
            @if (p.ubicacion) {
              <p class="ubic"><app-icono nombre="ubicacion" [tam]="16" /> {{ p.ubicacion }}</p>
            }
          </div>

          <div class="stock-grande" [attr.data-nivel]="p.stock | nivel">
            <b>{{ p.stock }}</b><span>en stock</span>
          </div>
          @if (p.stock <= 10) {
            <p class="alerta-linea" [attr.data-nivel]="p.stock | nivel">{{ alerta() }}</p>
          }

          <div class="ajuste">
            <label class="etq">¿Cuántos?</label>
            <div class="contador">
              <button type="button" (click)="cambiar(-1)" aria-label="Menos"><app-icono nombre="menos" /></button>
              <input type="number" inputmode="numeric" min="1" [(ngModel)]="cantidad" />
              <button type="button" (click)="cambiar(1)" aria-label="Más"><app-icono nombre="mas" /></button>
            </div>
            <input class="campo" [(ngModel)]="nota" placeholder="Nota (opcional): compra Tarapoto, dañado..." />
            <div class="fila-btns">
              <button type="button" class="btn btn-peligro-suave" [disabled]="inv.guardando()" (click)="ajustar(-1)"><app-icono nombre="menos" [tam]="18" /> Quitar stock</button>
              <button type="button" class="btn btn-exito" [disabled]="inv.guardando()" (click)="ajustar(1)"><app-icono nombre="mas" [tam]="18" /> Añadir stock</button>
            </div>
          </div>

          @if (analisis(); as a) {
            <app-consejo [analisis]="a" [cerrable]="false" />
          }

          <h3 class="titulo-sec">Últimos movimientos</h3>
          <ul class="movs">
            @for (m of movimientos(); track m.id) {
              <li [class.anulada]="m.anulada">
                <span class="mov-tipo" [attr.data-tipo]="m.tipo">{{ m.tipo === 'ingreso' ? '+' : '−' }}{{ m.cantidad }}</span>
                <span>{{ tipoTexto[m.tipo] }}{{ m.nota ? ' · ' + m.nota : '' }}{{ m.anulada ? ' (anulada)' : '' }}</span>
                <small>{{ m.fecha | fechaCorta }}</small>
              </li>
            } @empty {
              <li class="tenue">Sin movimientos todavía.</li>
            }
          </ul>

          <div class="fila-btns">
            <button type="button" class="btn btn-claro" (click)="empezarEdicion()"><app-icono nombre="lapiz" [tam]="18" /> Editar</button>
            <button type="button" class="btn btn-claro peligro" (click)="eliminar()"><app-icono nombre="basura" [tam]="18" /> Eliminar</button>
          </div>
        } @else {
          <h2>Editar producto</h2>
          <form class="form" (ngSubmit)="guardarEdicion()">
            <label>Nombre<input class="campo" name="nombre" [(ngModel)]="edicion.nombre" required /></label>
            <label>Precio (S/)<input class="campo" name="precio" type="number" inputmode="decimal" step="0.1" [(ngModel)]="edicion.precio" /></label>
            <label>Categoría<input class="campo" name="categoria" [(ngModel)]="edicion.categoria" /></label>
            <label>¿Dónde está guardado?<input class="campo" name="ubicacion" [(ngModel)]="edicion.ubicacion" /></label>
            <div class="fila-btns">
              <button type="button" class="btn btn-claro" (click)="editando.set(false)">Cancelar</button>
              <button type="submit" class="btn btn-primario" [disabled]="inv.guardando()">Guardar</button>
            </div>
          </form>
        }
      }
    </app-hoja>
  `,
})
export class ProductoHojaComponent {
  protected readonly inv = inject(InventarioService);
  private readonly aviso = inject(AvisoService);
  readonly productoId = input.required<string>();
  readonly cerrar = output<void>();

  protected readonly tipoTexto = TIPO_TEXTO;
  protected readonly producto = computed(() => this.inv.productos().find((p) => p.id === this.productoId()));
  protected readonly analisis = computed(() => this.inv.analisis().get(this.productoId()));
  protected readonly movimientos = computed(() => (this.inv.movimientos(), this.inv.movimientosDe(this.productoId())));
  protected readonly alerta = computed(() => mensajeAlerta(this.producto()?.stock ?? 0));
  protected readonly editando = signal(false);
  protected cantidad = 1;
  protected nota = '';
  protected edicion = { nombre: '', precio: 0, categoria: '', ubicacion: '' };

  cambiar(d: number) {
    this.cantidad = Math.max(1, (Number(this.cantidad) || 0) + d);
  }

  async ajustar(signo: 1 | -1) {
    const n = Number(this.cantidad);
    try {
      await this.inv.ajustarStock(this.productoId(), signo * n, this.nota);
      this.aviso.mostrar(signo > 0 ? `Se añadieron ${n} unidades` : `Se quitaron ${n} unidades`);
      this.cantidad = 1;
      this.nota = '';
    } catch (e) {
      this.aviso.error(e);
    }
  }

  empezarEdicion() {
    const p = this.producto()!;
    this.edicion = { nombre: p.nombre, precio: p.precio, categoria: p.categoria, ubicacion: p.ubicacion };
    this.editando.set(true);
  }

  async guardarEdicion() {
    try {
      await this.inv.editarProducto(this.productoId(), { ...this.edicion, precio: Number(this.edicion.precio) });
      this.aviso.mostrar('Producto actualizado');
      this.editando.set(false);
    } catch (e) {
      this.aviso.error(e);
    }
  }

  async eliminar() {
    const p = this.producto()!;
    if (!confirm(`¿Eliminar "${p.nombre}"? Esta acción no se puede deshacer. Su historial de ventas se conserva.`)) return;
    try {
      await this.inv.eliminarProducto(p.id);
      this.aviso.mostrar('Producto eliminado', 'info');
      this.cerrar.emit();
    } catch (e) {
      this.aviso.error(e);
    }
  }
}
