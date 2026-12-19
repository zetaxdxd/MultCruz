import { ChangeDetectionStrategy, Component, output } from '@angular/core';
import { IconoComponent } from './icono.component';

/** Panel que sube desde abajo (cómodo con el pulgar). */
@Component({
  selector: 'app-hoja',
  imports: [IconoComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="hoja-fondo" (click)="cerrar.emit()"></div>
    <section class="hoja" role="dialog" aria-modal="true">
      <div class="hoja-tirador"></div>
      <button class="hoja-cerrar" type="button" (click)="cerrar.emit()" aria-label="Cerrar"><app-icono nombre="x" /></button>
      <ng-content />
    </section>
  `,
})
export class HojaComponent {
  readonly cerrar = output<void>();
}
