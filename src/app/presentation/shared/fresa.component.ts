import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** Fresita, el símbolo de la tienda. */
@Component({
  selector: 'app-fresa',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <svg [attr.width]="tam()" [attr.height]="tam()" viewBox="0 0 32 32" aria-hidden="true">
      <path d="M16 9.5c-6.2 0-10.5 3.1-10.5 8 0 6.1 5.3 12 10.5 12s10.5-5.9 10.5-12c0-4.9-4.3-8-10.5-8z" fill="#ef4f86" />
      <path d="M16 9.5c-6.2 0-10.5 3.1-10.5 8 0 1.3.3 2.6.8 3.9C8 15.6 11.6 12.6 16 12.6s8 3 9.7 8.8c.5-1.3.8-2.6.8-3.9 0-4.9-4.3-8-10.5-8z" fill="#f78fb8" opacity=".55" />
      <g fill="#fff3b0">
        <ellipse cx="11" cy="17" rx=".9" ry="1.3" /><ellipse cx="16" cy="16" rx=".9" ry="1.3" /><ellipse cx="21" cy="17" rx=".9" ry="1.3" />
        <ellipse cx="13.5" cy="21.5" rx=".9" ry="1.3" /><ellipse cx="18.5" cy="21.5" rx=".9" ry="1.3" /><ellipse cx="16" cy="25.5" rx=".9" ry="1.3" />
      </g>
      <path d="M16 10.5c-2.4-.4-5.6-.2-7.6 1.7 2.4.9 5.4.6 7.6-1.7zm0 0c2.4-.4 5.6-.2 7.6 1.7-2.4.9-5.4.6-7.6-1.7zm0 0c-1.4-1.6-3.6-2.6-5.4-2.4 1 1.7 3.1 2.7 5.4 2.4zm0 0c1.4-1.6 3.6-2.6 5.4-2.4-1 1.7-3.1 2.7-5.4 2.4z" fill="#5bbf8a" />
      <path d="M16 10.5c0-2.5.7-4.6 2.2-6" stroke="#4a9e72" stroke-width="1.8" stroke-linecap="round" fill="none" />
    </svg>
  `,
  styles: ':host{display:inline-flex;line-height:0}',
})
export class FresaComponent {
  readonly tam = input(28);
}
