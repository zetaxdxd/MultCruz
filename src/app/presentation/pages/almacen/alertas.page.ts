import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { InventarioService } from '../../../application/inventario.service';
import { Producto } from '../../../core/domain/models';
import { mensajeAlerta } from '../../../core/domain/reglas';
import { ConsejoComponent } from '../../shared/consejo.component';
import { IconoComponent } from '../../shared/icono.component';
import { OsitoComponent } from '../../shared/osito.component';
import { AvisoService } from '../../shared/aviso.service';
import { PIPES } from '../../shared/formato';
import { TIENDA } from '../../shared/tienda';
import { ProductoHojaComponent } from './producto-hoja.component';

@Component({
  selector: 'app-alertas',
  imports: [ConsejoComponent, IconoComponent, OsitoComponent, ProductoHojaComponent, ...PIPES],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="cab-pagina">
      <h1>Alertas de stock</h1>
      <p class="tenue">Amarilla con 10 o menos · Roja con 5 o menos</p>
    </section>

    @if (inv.alertas().length) {
      <button type="button" class="btn btn-primario btn-bloque" (click)="compartirLista()">
        <app-icono nombre="lista" [tam]="20" /> Lista de compras para Tarapoto
      </button>
    }

    @for (p of inv.alertas(); track p.id) {
      <article class="alerta" [attr.data-nivel]="p.stock | nivel">
        <button type="button" class="alerta-cab" (click)="abierto.set(p.id)">
          <span class="alerta-num">{{ p.stock }}</span>
          <span class="alerta-txt">
            <b>{{ p.nombre }}</b>
            <span>{{ mensaje(p) }}</span>
          </span>
          <span class="flecha">›</span>
        </button>
        @if (inv.avisoVisible(p) && inv.analisis().get(p.id); as a) {
          <app-consejo [analisis]="a" (cerrar)="inv.cerrarAviso(p)" />
        }
      </article>
    } @empty {
      <div class="vacio tarjeta">
        <app-osito forma="completo" [tam]="90" />
        <h3>Todo en orden</h3>
        <p>Ningún producto tiene 10 o menos unidades.</p>
      </div>
    }

    @if (abierto(); as id) {
      <app-producto-hoja [productoId]="id" (cerrar)="abierto.set(null)" />
    }
  `,
})
export class AlertasPage {
  protected readonly inv = inject(InventarioService);
  private readonly aviso = inject(AvisoService);
  protected readonly abierto = signal<string | null>(null);

  protected readonly listaCompras = computed(() =>
    this.inv
      .alertas()
      .map((p) => ({ p, a: this.inv.analisis().get(p.id)! }))
      .filter(({ p, a }) => a.tono !== 'no-comprar' || p.stock === 0),
  );

  mensaje(p: Producto) {
    return mensajeAlerta(p.stock);
  }

  async compartirLista() {
    const lineas = this.listaCompras().map(({ p, a }) => {
      const cant = a.sugerenciaCompra > 0 ? a.sugerenciaCompra : Math.max(1, 10 - p.stock);
      return `• ${p.nombre}: ${cant} unid. (quedan ${p.stock})`;
    });
    const texto = `🛒 Lista de compras – ${TIENDA.nombre} ${TIENDA.apellido}\n${new Date().toLocaleDateString('es-PE')}\n\n${
      lineas.join('\n') || 'Nada urgente por comprar.'
    }`;
    try {
      if (navigator.share) {
        await navigator.share({ title: 'Lista de compras', text: texto });
      } else {
        await navigator.clipboard.writeText(texto);
        this.aviso.mostrar('Lista copiada. Pégala en WhatsApp o en tus notas.', 'info');
      }
    } catch {
      /* el usuario canceló */
    }
  }
}
