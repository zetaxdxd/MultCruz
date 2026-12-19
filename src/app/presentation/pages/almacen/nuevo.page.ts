import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { InventarioService } from '../../../application/inventario.service';
import { filtrarProductos } from '../../../core/domain/busqueda';
import { AvisoService } from '../../shared/aviso.service';
import { IconoComponent } from '../../shared/icono.component';

@Component({
  selector: 'app-nuevo',
  imports: [FormsModule, IconoComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="cab-pagina">
      <h1>Nuevo producto</h1>
      <p class="tenue">Registra lo que trajiste para no perderle la pista.</p>
    </section>

    <form class="form tarjeta" (ngSubmit)="guardar()">
      <label>Nombre del producto *
        <input class="campo" name="nombre" [ngModel]="nombre()" (ngModelChange)="nombre.set($event)"
          placeholder="Ej: Cargador tipo C 20W" autocomplete="off" required />
      </label>
      @if (parecidos().length) {
        <p class="parecidos">¿Ya existe? {{ parecidos().join(', ') }}. Si es el mismo, mejor añádele stock desde Productos.</p>
      }
      <div class="dos-col">
        <label>Precio (S/) *
          <input class="campo" name="precio" type="number" inputmode="decimal" step="0.1" min="0" [(ngModel)]="precio" placeholder="0.00" />
        </label>
        <label>Stock inicial *
          <input class="campo" name="stock" type="number" inputmode="numeric" min="0" [(ngModel)]="stock" placeholder="0" />
        </label>
      </div>
      <label>Categoría
        <input class="campo" name="categoria" [(ngModel)]="categoria" list="categorias" placeholder="Ej: Cargadores, Plastiquería" />
        <datalist id="categorias">
          @for (c of categorias(); track c) {
            <option [value]="c"></option>
          }
        </datalist>
      </label>
      <label>¿Dónde lo guardas?
        <input class="campo" name="ubicacion" [(ngModel)]="ubicacion" placeholder="Ej: Vitrina 1, caja debajo del mostrador" />
      </label>
      <p class="ayuda"><app-icono nombre="ubicacion" [tam]="16" /> Anotar dónde está evita que las cajas se pierdan.</p>
      <button type="submit" class="btn btn-primario btn-bloque" [disabled]="inv.guardando()"><app-icono nombre="check" [tam]="20" /> {{ inv.guardando() ? 'Guardando...' : 'Guardar producto' }}</button>
    </form>
  `,
})
export class NuevoPage {
  protected readonly inv = inject(InventarioService);
  private readonly aviso = inject(AvisoService);
  protected readonly nombre = signal('');
  protected precio: number | null = null;
  protected stock: number | null = null;
  protected categoria = '';
  protected ubicacion = '';

  protected readonly categorias = computed(() => [...new Set(this.inv.productos().map((p) => p.categoria))].sort());
  protected readonly parecidos = computed(() =>
    this.nombre().trim().length < 3 ? [] : filtrarProductos(this.inv.productos(), this.nombre()).slice(0, 3).map((p) => p.nombre),
  );

  async guardar() {
    try {
      const p = await this.inv.crearProducto({
        nombre: this.nombre(),
        precio: Number(this.precio),
        stock: Number(this.stock ?? 0),
        categoria: this.categoria,
        ubicacion: this.ubicacion,
      });
      this.aviso.mostrar(`"${p.nombre}" guardado con ${p.stock} unidades`);
      this.nombre.set('');
      this.precio = null;
      this.stock = null;
      this.ubicacion = '';
    } catch (e) {
      this.aviso.error(e);
    }
  }
}
