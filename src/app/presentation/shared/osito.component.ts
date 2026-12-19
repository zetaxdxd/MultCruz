import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';

/**
 * Osito Cruz: mascota original de la tienda (osito de peluche color crema, nariz de corazón y lacito lila).
 * - forma "cara": solo la cabecita (barra, asistente).
 * - forma "completo": de cuerpo entero abrazando una fresa (portada, pantallas vacías).
 * - forma "saluda": de cuerpo entero saludando con la mano (inicio).
 */
@Component({
  selector: 'app-osito',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (forma() === 'cara') {
      <svg [attr.width]="tam()" [attr.height]="tam()" viewBox="0 0 120 110" aria-hidden="true">
        <ng-container *ngTemplateOutlet="cabeza" />
      </svg>
    } @else {
      <svg [attr.width]="tam()" [attr.height]="tam() * 1.33" viewBox="0 0 120 160" aria-hidden="true">
        <!-- cuerpo -->
        <ellipse cx="38" cy="150" rx="15" ry="9" fill="#eac3a8" />
        <ellipse cx="82" cy="150" rx="15" ry="9" fill="#eac3a8" />
        <ellipse cx="60" cy="122" rx="34" ry="30" fill="#f6dcc8" />
        <ellipse cx="60" cy="126" rx="20" ry="18" fill="#fff6ee" />
        @if (forma() === 'saluda') {
          <ellipse cx="25" cy="118" rx="10" ry="16" fill="#eac3a8" transform="rotate(20 25 118)" />
          <ellipse cx="100" cy="88" rx="10" ry="17" fill="#eac3a8" transform="rotate(-35 100 88)" />
          <path d="M60 128c-6-4-8.5-7-8.5-10 0-2.4 1.9-4.2 4.2-4.2 1.8 0 3.3 1 4.3 2.4 1-1.4 2.5-2.4 4.3-2.4 2.3 0 4.2 1.8 4.2 4.2 0 3-2.5 6-8.5 10z" fill="#ef4f86" opacity=".85" />
        } @else {
          <!-- fresa abrazada -->
          <g transform="translate(42 104) scale(1.15)">
            <path d="M16 9.5c-6.2 0-10.5 3.1-10.5 8 0 6.1 5.3 12 10.5 12s10.5-5.9 10.5-12c0-4.9-4.3-8-10.5-8z" fill="#ef4f86" />
            <g fill="#fff3b0"><ellipse cx="11" cy="17" rx=".9" ry="1.3" /><ellipse cx="16" cy="16" rx=".9" ry="1.3" /><ellipse cx="21" cy="17" rx=".9" ry="1.3" /><ellipse cx="13.5" cy="21.5" rx=".9" ry="1.3" /><ellipse cx="18.5" cy="21.5" rx=".9" ry="1.3" /></g>
            <path d="M16 10.5c-2.4-.4-5.6-.2-7.6 1.7 2.4.9 5.4.6 7.6-1.7zm0 0c2.4-.4 5.6-.2 7.6 1.7-2.4.9-5.4.6-7.6-1.7z" fill="#5bbf8a" />
          </g>
          <ellipse cx="34" cy="120" rx="10" ry="15" fill="#eac3a8" transform="rotate(-25 34 120)" />
          <ellipse cx="86" cy="120" rx="10" ry="15" fill="#eac3a8" transform="rotate(25 86 120)" />
        }
        <g transform="translate(0 -4)"><ng-container *ngTemplateOutlet="cabeza" /></g>
      </svg>
    }

    <ng-template #cabeza>
      <!-- orejas -->
      <svg:circle cx="28" cy="28" r="17" fill="#f6dcc8" />
      <svg:circle cx="92" cy="28" r="17" fill="#f6dcc8" />
      <svg:circle cx="28" cy="28" r="9" fill="#ffc9dc" />
      <svg:circle cx="92" cy="28" r="9" fill="#ffc9dc" />
      <!-- cabeza -->
      <svg:ellipse cx="60" cy="58" rx="42" ry="38" fill="#f6dcc8" />
      <svg:path d="M52 22c3-5 13-5 16 0-5-1.5-11-1.5-16 0z" fill="#eac3a8" />
      <!-- hocico -->
      <svg:ellipse cx="60" cy="72" rx="19" ry="14" fill="#fff6ee" />
      <!-- nariz de corazón -->
      <svg:path d="M60 72.5c-5.5-3.6-7.6-6.3-7.6-8.9 0-2.1 1.7-3.7 3.7-3.7 1.6 0 2.9.9 3.9 2.2 1-1.3 2.3-2.2 3.9-2.2 2 0 3.7 1.6 3.7 3.7 0 2.6-2.1 5.3-7.6 8.9z" fill="#ef4f86" />
      <svg:path d="M54.5 77.5q5.5 4.5 11 0" stroke="#8a3d62" stroke-width="2.2" stroke-linecap="round" fill="none" />
      <!-- ojos -->
      <svg:circle cx="43" cy="55" r="5" fill="#3f2b45" />
      <svg:circle cx="77" cy="55" r="5" fill="#3f2b45" />
      <svg:circle cx="44.6" cy="53.4" r="1.7" fill="#fff" />
      <svg:circle cx="78.6" cy="53.4" r="1.7" fill="#fff" />
      <!-- mejillas -->
      <svg:ellipse cx="33" cy="70" rx="7" ry="4.5" fill="#ff6f9f" opacity=".45" />
      <svg:ellipse cx="87" cy="70" rx="7" ry="4.5" fill="#ff6f9f" opacity=".45" />
      <!-- lacito lila -->
      <svg:path d="M92 14l-13-7v14z M92 14l13-7v14z" fill="#b597ec" />
      <svg:circle cx="92" cy="14" r="4" fill="#9a78e0" />
    </ng-template>
  `,
  imports: [NgTemplateOutlet],
  styles: ':host{display:inline-flex;line-height:0}',
})
export class OsitoComponent {
  readonly forma = input<'cara' | 'completo' | 'saluda'>('cara');
  readonly tam = input(40);
}
