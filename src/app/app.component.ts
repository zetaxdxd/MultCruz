import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { AvisoService } from './presentation/shared/aviso.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <router-outlet />
    <div class="avisos" aria-live="polite">
      @for (a of avisos.avisos(); track a.id) {
        <div class="aviso" [attr.data-tipo]="a.tipo">{{ a.texto }}</div>
      }
    </div>
  `,
})
export class AppComponent {
  protected readonly avisos = inject(AvisoService);
}
