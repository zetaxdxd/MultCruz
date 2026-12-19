import { ChangeDetectionStrategy, Component, input, model } from '@angular/core';
import { IconoComponent } from './icono.component';

@Component({
  selector: 'app-buscador',
  imports: [IconoComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <label class="buscador">
      <app-icono nombre="lupa" />
      <input type="search" [placeholder]="placeholder()" [value]="texto()" (input)="texto.set($any($event.target).value)"
        autocomplete="off" enterkeyhint="search" />
      @if (texto()) {
        <button type="button" (click)="texto.set('')" aria-label="Borrar búsqueda"><app-icono nombre="x" [tam]="18" /></button>
      }
    </label>
  `,
})
export class BuscadorComponent {
  readonly texto = model('');
  readonly placeholder = input('Buscar producto...');
}
