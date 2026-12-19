import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { InventarioService } from '../../../application/inventario.service';
import { IconoComponent } from '../../shared/icono.component';
import { OsitoComponent } from '../../shared/osito.component';
import { PIPES } from '../../shared/formato';
import { TIENDA } from '../../shared/tienda';

@Component({
  selector: 'app-inicio',
  imports: [RouterLink, IconoComponent, OsitoComponent, ...PIPES],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="saludo">
      <div>
        <h1>{{ saludo() }}, {{ tienda.dueno }}</h1>
        <p>Así va tu tienda hoy</p>
      </div>
      <app-osito forma="saluda" [tam]="64" />
    </section>

    <div class="kpis">
      <div class="kpi kpi-principal">
        <small>Vendido hoy</small>
        <b>{{ inv.resumenHoy().total | soles }}</b>
        <span>{{ inv.resumenHoy().unidades }} unidades · {{ inv.resumenHoy().ventas }} {{ inv.resumenHoy().ventas === 1 ? 'venta' : 'ventas' }}</span>
      </div>
      <div class="kpi">
        <small>Productos</small>
        <b>{{ inv.productos().length }}</b>
        <span>{{ unidades() }} unid. en tienda</span>
      </div>
    </div>

    @if (inv.productos().length === 0) {
      <div class="vacio tarjeta">
        <app-osito forma="completo" [tam]="90" />
        <h3>Aún no hay productos</h3>
        <p>Empieza registrando lo que trajiste de Tarapoto.</p>
        <a routerLink="/almacen/nuevo" class="btn btn-primario">Crear primer producto</a>
        <a routerLink="/almacen/ajustes" class="btn-texto">o cargar datos de ejemplo</a>
      </div>
    } @else {
      @if (inv.alertas().length) {
        <a routerLink="/almacen/alertas" class="banner-alerta" [class.rojo]="inv.alertasRojas().length">
          <app-icono nombre="campana" [tam]="26" />
          <div>
            <b>{{ inv.alertas().length }} productos necesitan compra</b>
            <span>{{ inv.alertasRojas().length }} por agotarse (5 o menos) · {{ inv.alertas().length - inv.alertasRojas().length }} con stock bajo (10 o menos)</span>
          </div>
          <span class="flecha">›</span>
        </a>
      }

      <section class="tarjeta">
        <h2 class="titulo-sec"><app-icono nombre="sube" [tam]="18" /> Lo más vendido (30 días)</h2>
        @for (x of inv.rotacion().top; track x.producto.id; let i = $index) {
          <div class="barra-fila">
            <span class="pos">{{ i + 1 }}</span>
            <div class="barra-info">
              <span>{{ x.producto.nombre }}</span>
              <div class="barra-pista"><i [style.width.%]="(x.cantidad / maxTop()) * 100"></i></div>
            </div>
            <b>{{ x.cantidad }}</b>
          </div>
        } @empty {
          <p class="tenue">Cuando registres ventas, aquí verás lo que más sale.</p>
        }
      </section>

      @if (inv.rotacion().sinMovimiento.length) {
        <section class="tarjeta">
          <h2 class="titulo-sec">Sin ventas en 30 días</h2>
          <p class="tenue">Dinero parado. Ponlos a la vista o no vuelvas a comprarlos.</p>
          <div class="chips-lista">
            @for (x of inv.rotacion().sinMovimiento; track x.producto.id) {
              <span class="chip">{{ x.producto.nombre }} · {{ x.producto.stock }}</span>
            }
          </div>
        </section>
      }
    }
  `,
})
export class InicioPage {
  protected readonly inv = inject(InventarioService);
  protected readonly tienda = TIENDA;
  protected readonly unidades = computed(() => this.inv.productos().reduce((s, p) => s + p.stock, 0));
  protected readonly maxTop = computed(() => Math.max(1, ...this.inv.rotacion().top.map((x) => x.cantidad)));

  saludo(): string {
    const h = new Date().getHours();
    return h < 12 ? 'Buenos días' : h < 19 ? 'Buenas tardes' : 'Buenas noches';
  }
}
