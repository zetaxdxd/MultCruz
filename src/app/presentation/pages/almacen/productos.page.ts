import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { InventarioService } from '../../../application/inventario.service';
import { filtrarProductos } from '../../../core/domain/busqueda';
import { nivelStock } from '../../../core/domain/reglas';
import { BuscadorComponent } from '../../shared/buscador.component';
import { IconoComponent } from '../../shared/icono.component';
import { PIPES } from '../../shared/formato';
import { ProductoHojaComponent } from './producto-hoja.component';

type Filtro = 'todos' | 'bajo' | 'agotado';

@Component({
  selector: 'app-productos',
  imports: [RouterLink, BuscadorComponent, IconoComponent, ProductoHojaComponent, ...PIPES],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="pegajoso">
      <app-buscador [(texto)]="consulta" />
      <div class="filtros">
        <button type="button" [class.activo]="filtro() === 'todos'" (click)="filtro.set('todos')">Todos ({{ inv.productos().length }})</button>
        <button type="button" [class.activo]="filtro() === 'bajo'" (click)="filtro.set('bajo')">Stock bajo ({{ inv.alertas().length }})</button>
        <button type="button" [class.activo]="filtro() === 'agotado'" (click)="filtro.set('agotado')">Agotados ({{ agotados() }})</button>
      </div>
    </div>

    <ul class="lista-prod">
      @for (p of lista(); track p.id) {
        <li>
          <button type="button" class="prod" (click)="abierto.set(p.id)">
            <span class="prod-inicial" [attr.data-nivel]="p.stock | nivel">{{ p.nombre.charAt(0) }}</span>
            <span class="prod-info">
              <b>{{ p.nombre }}</b>
              <small>{{ p.categoria }}{{ p.ubicacion ? ' · ' + p.ubicacion : '' }}</small>
            </span>
            <span class="prod-der">
              <b>{{ p.precio | soles }}</b>
              <span class="stock" [attr.data-nivel]="p.stock | nivel">{{ p.stock }} unid.</span>
            </span>
          </button>
        </li>
      } @empty {
        <li class="vacio">
          <app-icono nombre="lupa" [tam]="36" />
          <p>No encontré "{{ consulta() }}".</p>
          <a routerLink="/almacen/nuevo" class="btn btn-primario">Crear producto nuevo</a>
        </li>
      }
    </ul>

    @if (abierto(); as id) {
      <app-producto-hoja [productoId]="id" (cerrar)="abierto.set(null)" />
    }
  `,
})
export class ProductosPage {
  protected readonly inv = inject(InventarioService);
  protected readonly consulta = signal('');
  protected readonly filtro = signal<Filtro>('todos');
  protected readonly abierto = signal<string | null>(null);
  protected readonly agotados = computed(() => this.inv.productos().filter((p) => p.stock <= 0).length);

  protected readonly lista = computed(() => {
    const base = filtrarProductos(this.inv.productos(), this.consulta());
    const f = this.filtro();
    if (f === 'bajo') return base.filter((p) => nivelStock(p.stock) !== 'ok');
    if (f === 'agotado') return base.filter((p) => p.stock <= 0);
    return base;
  });
}
