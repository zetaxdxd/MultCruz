import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { SesionService } from '../../application/sesion.service';
import { InventarioService } from '../../application/inventario.service';
import { IconoComponent } from '../shared/icono.component';
import { OsitoComponent } from '../shared/osito.component';
import { TIENDA } from '../shared/tienda';

interface ItemNav {
  ruta: string;
  icono: string;
  texto: string;
  destacado?: boolean;
  insignia?: number;
}

@Component({
  selector: 'app-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, IconoComponent, OsitoComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header class="barra">
      <div class="barra-marca">
        <span class="barra-logo"><app-osito [tam]="32" /></span>
        <div>
          <b>{{ tienda.nombre }} {{ tienda.apellido }}</b>
          <small>{{ esAlmacen() ? 'Almacén' : 'Ventas' }}</small>
        </div>
      </div>
      <div class="barra-acciones">
        @if (esAlmacen()) {
          <a routerLink="/almacen/ajustes" class="icono-btn" aria-label="Ajustes"><app-icono nombre="ajustes" /></a>
        }
        <button type="button" class="icono-btn" (click)="salir()" aria-label="Salir"><app-icono nombre="salir" /></button>
      </div>
    </header>

    <main class="contenido">
      @if (inv.estado() === 'sin-conexion') {
        <div class="banner-conexion">
          <span>Sin conexión. Estás viendo los últimos datos guardados.</span>
          <button type="button" (click)="inv.recargar()">Reintentar</button>
        </div>
      }
      @if (inv.modoLocal && esAlmacen()) {
        <div class="banner-prueba">Modo prueba: los datos se guardan solo en este celular.</div>
      }
      <router-outlet />
    </main>

    <nav class="nav-inferior" [class.dos]="!esAlmacen()">
      @for (item of items(); track item.ruta) {
        <a [routerLink]="item.ruta" routerLinkActive="activo" [class.destacado]="item.destacado">
          <span class="nav-icono">
            <app-icono [nombre]="item.icono" [tam]="item.destacado ? 28 : 22" />
            @if (item.insignia) {
              <i class="insignia">{{ item.insignia }}</i>
            }
          </span>
          <span>{{ item.texto }}</span>
        </a>
      }
    </nav>
  `,
})
export class ShellComponent {
  private readonly sesion = inject(SesionService);
  private readonly router = inject(Router);
  protected readonly inv = inject(InventarioService);
  protected readonly tienda = TIENDA;
  protected readonly esAlmacen = computed(() => this.sesion.rol() === 'almacen');

  protected readonly items = computed<ItemNav[]>(() =>
    this.esAlmacen()
      ? [
          { ruta: '/almacen/inicio', icono: 'inicio', texto: 'Inicio' },
          { ruta: '/almacen/productos', icono: 'caja', texto: 'Productos' },
          { ruta: '/almacen/nuevo', icono: 'mas', texto: 'Nuevo', destacado: true },
          { ruta: '/almacen/alertas', icono: 'campana', texto: 'Alertas', insignia: this.inv.alertas().length },
          { ruta: '/almacen/ventas', icono: 'recibo', texto: 'Ventas' },
        ]
      : [
          { ruta: '/ventas/vender', icono: 'carrito', texto: 'Vender' },
          { ruta: '/ventas/hoy', icono: 'recibo', texto: 'Ventas de hoy' },
        ],
  );

  async salir() {
    await this.sesion.salir();
    this.router.navigateByUrl('/');
  }
}
