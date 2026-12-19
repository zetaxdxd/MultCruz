import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { Analisis } from '../../core/domain/asesor';
import { IconoComponent } from './icono.component';
import { OsitoComponent } from './osito.component';

/** Mensaje del asistente debajo de una alerta. Se queda hasta que el dueño lo cierre. */
@Component({
  selector: 'app-consejo',
  imports: [IconoComponent, OsitoComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="consejo" [attr.data-tono]="analisis().tono">
      <div class="consejo-cab">
        <span class="consejo-ia"><app-osito [tam]="18" /> Osito Cruz</span>
        <strong>{{ analisis().titulo }}</strong>
        @if (cerrable()) {
          <button type="button" class="consejo-cerrar" (click)="cerrar.emit()" aria-label="Cerrar consejo">
            <app-icono nombre="x" [tam]="16" />
          </button>
        }
      </div>
      <p>{{ analisis().mensaje }}</p>
      @if (analisis().sugerenciaCompra > 0 && analisis().tono !== 'sin-datos') {
        <span class="consejo-sug">Compra sugerida: <b>{{ analisis().sugerenciaCompra }} unid.</b></span>
      }
    </div>
  `,
})
export class ConsejoComponent {
  readonly analisis = input.required<Analisis>();
  readonly cerrable = input(true);
  readonly cerrar = output<void>();
}
