import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { InventarioService } from '../../application/inventario.service';
import { Movimiento } from '../../core/domain/models';
import { claveDia, hace, inicioDelDia } from '../../core/domain/fechas';
import { AvisoService } from '../shared/aviso.service';
import { IconoComponent } from '../shared/icono.component';
import { OsitoComponent } from '../shared/osito.component';
import { PIPES, soles } from '../shared/formato';

type Periodo = 1 | 7 | 30;

/** Historial de ventas. El dueño ve 1/7/30 días y puede anular; el vendedor solo ve hoy. */
@Component({
  selector: 'app-historial',
  imports: [IconoComponent, OsitoComponent, ...PIPES],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="cab-pagina">
      <h1>{{ esDueno ? 'Ventas' : 'Ventas de hoy' }}</h1>
    </section>

    @if (esDueno) {
      <div class="filtros">
        <button type="button" [class.activo]="periodo() === 1" (click)="periodo.set(1)">Hoy</button>
        <button type="button" [class.activo]="periodo() === 7" (click)="periodo.set(7)">7 días</button>
        <button type="button" [class.activo]="periodo() === 30" (click)="periodo.set(30)">30 días</button>
      </div>
    }

    <div class="total-periodo">
      <small>Total vendido</small>
      <b>{{ total() | soles }}</b>
      <span>{{ cantidadVentas() }} {{ cantidadVentas() === 1 ? 'venta' : 'ventas' }}</span>
    </div>

    @for (g of grupos(); track g.dia) {
      <section class="dia-grupo">
      <h3 class="dia-cab"><span>{{ g.dia | nombreDia }}</span><b>{{ g.total | soles }}</b></h3>
      <ul class="ventas">
        @for (v of g.ventas; track v.id) {
          <li [class.anulada]="v.anulada">
            <span class="hora">{{ v.fecha | fechaCorta: true }}</span>
            <span class="venta-info">
              <b>{{ nombre(v) }}</b>
              <small>{{ v.cantidad }} × {{ v.precioUnit ?? 0 | soles }}{{ v.anulada ? ' · anulada' : '' }}</small>
            </span>
            <b class="venta-total">{{ v.cantidad * (v.precioUnit ?? 0) | soles }}</b>
            @if (esDueno && !v.anulada) {
              <button type="button" class="icono-btn peq" (click)="anular(v)" aria-label="Anular venta"><app-icono nombre="x" [tam]="16" /></button>
            }
          </li>
        }
      </ul>
      </section>
    } @empty {
      <div class="vacio tarjeta">
        <app-osito forma="completo" [tam]="80" />
        <p>Todavía no hay ventas en este periodo.</p>
      </div>
    }
  `,
})
export class HistorialPage {
  private readonly inv = inject(InventarioService);
  private readonly aviso = inject(AvisoService);
  protected readonly esDueno = inject(ActivatedRoute).snapshot.data['dueno'] === true;
  protected readonly periodo = signal<Periodo>(1);

  private readonly nombres = computed(() => new Map(this.inv.productos().map((p) => [p.id, p.nombre])));

  private readonly ventas = computed(() => {
    const p = this.periodo();
    const desde = (p === 1 ? inicioDelDia() : inicioDelDia(hace(p - 1))).toISOString();
    return this.inv.ventas().filter((v) => v.fecha >= desde);
  });

  protected readonly validas = computed(() => this.ventas().filter((v) => !v.anulada));
  protected readonly total = computed(() => this.validas().reduce((s, v) => s + v.cantidad * (v.precioUnit ?? 0), 0));
  protected readonly cantidadVentas = computed(() => this.validas().length);

  protected readonly grupos = computed(() => {
    const mapa = new Map<string, Movimiento[]>();
    for (const v of this.ventas()) {
      const k = claveDia(v.fecha);
      mapa.set(k, [...(mapa.get(k) ?? []), v]);
    }
    return [...mapa.entries()].map(([dia, ventas]) => ({
      dia,
      ventas,
      total: ventas.filter((v) => !v.anulada).reduce((s, v) => s + v.cantidad * (v.precioUnit ?? 0), 0),
    }));
  });

  nombre(v: Movimiento) {
    return this.nombres().get(v.productoId) ?? 'Producto eliminado';
  }

  async anular(v: Movimiento) {
    if (!confirm(`¿Anular la venta de ${v.cantidad} × ${this.nombre(v)} (${soles(v.cantidad * (v.precioUnit ?? 0))})? El stock se devolverá.`)) return;
    try {
      await this.inv.anularVenta(v.id);
      this.aviso.mostrar('Venta anulada, stock devuelto', 'info');
    } catch (e) {
      this.aviso.error(e);
    }
  }
}
