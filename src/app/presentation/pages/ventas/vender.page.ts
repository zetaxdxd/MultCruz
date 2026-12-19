import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { InventarioService } from '../../../application/inventario.service';
import { Producto } from '../../../core/domain/models';
import { filtrarProductos } from '../../../core/domain/busqueda';
import { nivelStock } from '../../../core/domain/reglas';
import { BuscadorComponent } from '../../shared/buscador.component';
import { HojaComponent } from '../../shared/hoja.component';
import { IconoComponent } from '../../shared/icono.component';
import { AvisoService } from '../../shared/aviso.service';
import { PIPES, soles } from '../../shared/formato';

/** Pantalla del vendedor: buscar, elegir cantidad y confirmar en dos pasos. */
@Component({
  selector: 'app-vender',
  imports: [BuscadorComponent, HojaComponent, IconoComponent, ...PIPES],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="pegajoso">
      <div class="hoy-tira">
        <span>Hoy: <b>{{ inv.resumenHoy().total | soles }}</b></span>
        <span>{{ inv.resumenHoy().unidades }} unid. vendidas</span>
      </div>
      <app-buscador [(texto)]="consulta" placeholder="¿Qué producto vendes?" />
    </div>

    <ul class="lista-prod">
      @for (p of lista(); track p.id) {
        <li>
          <div class="prod" [class.sin-stock]="p.stock <= 0">
            <span class="prod-inicial" [attr.data-nivel]="p.stock | nivel">{{ p.nombre.charAt(0) }}</span>
            <span class="prod-info">
              <b>{{ p.nombre }}</b>
              <small><span class="stock" [attr.data-nivel]="p.stock | nivel">{{ p.stock > 0 ? p.stock + ' disponibles' : 'Agotado' }}</span></small>
            </span>
            <span class="prod-der">
              <b>{{ p.precio | soles }}</b>
              <button type="button" class="btn btn-vender" [disabled]="p.stock <= 0" (click)="abrir(p)">Vender</button>
            </span>
          </div>
        </li>
      } @empty {
        <li class="vacio">
          <app-icono nombre="lupa" [tam]="36" />
          <p>No encontré "{{ consulta() }}". Avisa al dueño para que lo registre.</p>
        </li>
      }
    </ul>

    @if (elegido(); as p) {
      <app-hoja (cerrar)="cerrar()">
        @if (!confirmando()) {
          <div class="detalle-cab">
            <h2>{{ p.nombre }}</h2>
            <p class="tenue">{{ p.precio | soles }} c/u · quedan {{ p.stock }}</p>
          </div>
          <label class="etq">Cantidad</label>
          <div class="contador grande">
            <button type="button" (click)="cambiar(-1)" [disabled]="cantidad() <= 1" aria-label="Menos"><app-icono nombre="menos" /></button>
            <output>{{ cantidad() }}</output>
            <button type="button" (click)="cambiar(1)" [disabled]="cantidad() >= p.stock" aria-label="Más"><app-icono nombre="mas" /></button>
          </div>
          <div class="total-venta"><span>Total a cobrar</span><b>{{ total() | soles }}</b></div>
          <button type="button" class="btn btn-primario btn-bloque" (click)="confirmando.set(true)">Continuar</button>
        } @else {
          <div class="confirmar">
            <span class="confirmar-icono"><app-icono nombre="carrito" [tam]="30" /></span>
            <h2>¿Confirmas la venta?</h2>
            <p class="confirmar-detalle"><b>{{ cantidad() }} × {{ p.nombre }}</b></p>
            <p class="confirmar-total">{{ total() | soles }}</p>
            <div class="fila-btns">
              <button type="button" class="btn btn-claro" (click)="confirmando.set(false)">No, volver</button>
              <button type="button" class="btn btn-exito" [disabled]="inv.guardando()" (click)="vender(p)"><app-icono nombre="check" [tam]="20" /> {{ inv.guardando() ? 'Guardando...' : 'Sí, vendido' }}</button>
            </div>
          </div>
        }
      </app-hoja>
    }
  `,
})
export class VenderPage {
  protected readonly inv = inject(InventarioService);
  private readonly aviso = inject(AvisoService);
  protected readonly consulta = signal('');
  protected readonly elegidoId = signal<string | null>(null);
  protected readonly cantidad = signal(1);
  protected readonly confirmando = signal(false);

  /** Con stock primero; los agotados al final. */
  protected readonly lista = computed(() =>
    filtrarProductos(this.inv.productos(), this.consulta()).sort((a, b) => Number(b.stock > 0) - Number(a.stock > 0)),
  );
  protected readonly elegido = computed(() => this.inv.productos().find((p) => p.id === this.elegidoId()));
  protected readonly total = computed(() => (this.elegido()?.precio ?? 0) * this.cantidad());

  abrir(p: Producto) {
    this.elegidoId.set(p.id);
    this.cantidad.set(1);
    this.confirmando.set(false);
  }

  cerrar() {
    this.elegidoId.set(null);
  }

  cambiar(d: number) {
    const max = this.elegido()?.stock ?? 1;
    this.cantidad.update((c) => Math.min(max, Math.max(1, c + d)));
  }

  async vender(p: Producto) {
    try {
      const v = await this.inv.vender(p.id, this.cantidad());
      const hora = new Date(v.fecha).toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' });
      this.aviso.mostrar(`Venta guardada ✓ ${v.cantidad} × ${p.nombre} · ${soles(v.cantidad * p.precio)} · ${hora}`);
      const quedan = p.stock - v.cantidad;
      if (nivelStock(quedan) !== 'ok') {
        setTimeout(() => this.aviso.mostrar(quedan <= 0 ? `${p.nombre} se agotó. Avisa al dueño.` : `Quedan ${quedan} de ${p.nombre}. Avisa al dueño.`, 'info', 4500), 400);
      }
      this.cerrar();
      this.consulta.set('');
    } catch (e) {
      this.aviso.error(e);
    }
  }
}
