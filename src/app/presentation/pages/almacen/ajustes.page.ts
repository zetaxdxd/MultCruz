import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { InventarioService } from '../../../application/inventario.service';
import { SesionService } from '../../../application/sesion.service';
import { Rol } from '../../../core/domain/models';
import { AvisoService } from '../../shared/aviso.service';
import { IconoComponent } from '../../shared/icono.component';

@Component({
  selector: 'app-ajustes',
  imports: [FormsModule, IconoComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="cab-pagina"><h1>Ajustes</h1></section>

    <section class="tarjeta form">
      <h2 class="titulo-sec">Cambiar PIN</h2>
      @if (sesion.puedeCambiarPinAjeno) {
        <div class="dos-col">
          <label>Almacén<input class="campo" name="pa" inputmode="numeric" [maxlength]="largo" [(ngModel)]="pinAlmacen" [placeholder]="largo + ' números'" /></label>
          <label>Ventas<input class="campo" name="pv" inputmode="numeric" [maxlength]="largo" [(ngModel)]="pinVentas" [placeholder]="largo + ' números'" /></label>
        </div>
      } @else {
        <label>Mi PIN nuevo (Almacén)<input class="campo" name="pa" inputmode="numeric" [maxlength]="largo" [(ngModel)]="pinAlmacen" [placeholder]="largo + ' números'" /></label>
        <p class="tenue">El PIN de Ventas se cambia en Supabase → Authentication → Users.</p>
      }
      <button type="button" class="btn btn-primario" (click)="guardarPines()">Guardar PIN</button>
    </section>

    <section class="tarjeta form">
      <h2 class="titulo-sec">Copia de seguridad</h2>
      @if (inv.modoLocal) {
        <p class="tenue">Los datos viven en este celular. Descarga una copia cada semana y guárdala en WhatsApp o Drive.</p>
      } @else {
        <p class="tenue">Tus datos están guardados en la nube (Postgres). Puedes descargar una copia de los últimos 60 días cuando quieras.</p>
      }
      <button type="button" class="btn btn-claro" (click)="exportar()"><app-icono nombre="compartir" [tam]="18" /> Descargar copia</button>
      @if (inv.modoLocal) {
        <label class="btn btn-claro">Restaurar copia<input type="file" accept="application/json" hidden (change)="importar($event)" /></label>
      }
    </section>

    @if (inv.modoLocal) {
      <section class="tarjeta form">
        <h2 class="titulo-sec">Datos de ejemplo</h2>
        <p class="tenue">Carga 16 productos con un mes de ventas para probar el sistema. Reemplaza los datos actuales.</p>
        <button type="button" class="btn btn-claro" (click)="demo()">Cargar ejemplo</button>
        <button type="button" class="btn btn-claro peligro" (click)="borrar()"><app-icono nombre="basura" [tam]="18" /> Borrar todo</button>
      </section>
    }
  `,
})
export class AjustesPage {
  protected readonly inv = inject(InventarioService);
  protected readonly sesion = inject(SesionService);
  private readonly aviso = inject(AvisoService);
  protected readonly largo = this.sesion.longitudPin;
  protected pinAlmacen = '';
  protected pinVentas = '';

  async guardarPines() {
    try {
      const cambios: Array<[Rol, string]> = [];
      if (this.pinAlmacen) cambios.push(['almacen', this.pinAlmacen]);
      if (this.pinVentas) cambios.push(['ventas', this.pinVentas]);
      if (!cambios.length) throw new Error('Escribe al menos un PIN nuevo.');
      for (const [r, p] of cambios) await this.sesion.cambiarPin(r, p);
      this.pinAlmacen = this.pinVentas = '';
      this.aviso.mostrar('PIN actualizado');
    } catch (e) {
      this.aviso.error(e);
    }
  }

  exportar() {
    const blob = new Blob([this.inv.exportar()], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `multiservicios-cruz-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  async importar(ev: Event) {
    const archivo = (ev.target as HTMLInputElement).files?.[0];
    if (!archivo) return;
    try {
      if (!confirm('¿Restaurar esta copia? Se reemplazarán los datos actuales.')) return;
      await this.inv.importar(await archivo.text());
      this.aviso.mostrar('Copia restaurada');
    } catch (e) {
      this.aviso.error(e);
    }
  }

  async demo() {
    if (!confirm('¿Cargar datos de ejemplo? Se reemplazarán los datos actuales.')) return;
    await this.inv.cargarDemo();
    this.aviso.mostrar('Datos de ejemplo cargados');
  }

  async borrar() {
    if (!confirm('¿Borrar TODOS los productos y ventas? No se puede deshacer.')) return;
    await this.inv.borrarTodo();
    this.aviso.mostrar('Datos borrados', 'info');
  }
}
