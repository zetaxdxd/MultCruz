import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Rol } from '../../core/domain/models';
import { SesionService } from '../../application/sesion.service';
import { IconoComponent } from '../shared/icono.component';
import { TIENDA } from '../shared/tienda';

@Component({
  selector: 'app-login',
  imports: [IconoComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="login">
      <header class="login-hero">
        <div class="logo">
          <svg viewBox="0 0 48 48" width="46" height="46" aria-hidden="true">
            <path d="M14 18h20l-2 22H16z" fill="#fff" opacity=".95" />
            <path d="M19 18v-3a5 5 0 0 1 10 0v3" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" />
            <path d="M24 24v10M19 29h10" stroke="#c2410c" stroke-width="3.2" stroke-linecap="round" />
          </svg>
        </div>
        <h1>{{ tienda.nombre }} <span>{{ tienda.apellido }}</span></h1>
        <p>{{ tienda.lema }}</p>
      </header>

      <main class="login-cuerpo">
        @if (!rol()) {
          <h2>¿Quién va a usar el celular?</h2>
          <button class="rol-card" type="button" (click)="elegir('almacen')">
            <span class="rol-icono almacen"><app-icono nombre="caja" [tam]="28" /></span>
            <span><b>Almacén</b><small>Dueño: productos, stock, alertas y consejos</small></span>
          </button>
          <button class="rol-card" type="button" (click)="elegir('ventas')">
            <span class="rol-icono ventas"><app-icono nombre="carrito" [tam]="28" /></span>
            <span><b>Ventas</b><small>Buscar y registrar lo que se vende</small></span>
          </button>
        } @else {
          <button class="btn-texto" type="button" (click)="volver()"><app-icono nombre="atras" [tam]="18" /> Cambiar</button>
          <h2>PIN de {{ rol() === 'almacen' ? 'Almacén' : 'Ventas' }}</h2>
          <div class="pin-puntos" [class.temblor]="error()" [class.verificando]="verificando()">
            @for (i of puntos; track i) {
              <span [class.lleno]="pin().length > i"></span>
            }
          </div>
          <p class="pin-error">{{ verificando() ? 'Verificando...' : error() || '&nbsp;' }}</p>
          <div class="teclado">
            @for (t of teclas; track t) {
              @if (t === '') {
                <span></span>
              } @else {
                <button type="button" (click)="tecla(t)" [attr.aria-label]="t === '<' ? 'Borrar' : t">
                  {{ t === '<' ? '⌫' : t }}
                </button>
              }
            }
          </div>
          @if (ayuda) {
            <p class="pin-ayuda">{{ ayuda }}</p>
          }
        }
      </main>
    </div>
  `,
})
export class LoginPage {
  private readonly sesion = inject(SesionService);
  private readonly router = inject(Router);
  protected readonly tienda = TIENDA;
  protected readonly teclas = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '<'];
  protected readonly rol = signal<Rol | null>(null);
  protected readonly pin = signal('');
  protected readonly error = signal('');
  protected readonly verificando = signal(false);
  protected readonly puntos = Array.from({ length: this.sesion.longitudPin }, (_, i) => i);
  protected readonly ayuda = this.sesion.ayudaPin();

  elegir(rol: Rol) {
    this.rol.set(rol);
    this.pin.set('');
    this.error.set('');
  }

  volver() {
    this.rol.set(null);
  }

  async tecla(t: string) {
    if (this.verificando()) return;
    this.error.set('');
    if (t === '<') return this.pin.update((p) => p.slice(0, -1));
    const largo = this.sesion.longitudPin;
    if (this.pin().length >= largo) return;
    this.pin.update((p) => p + t);
    if (this.pin().length < largo) return;
    const rol = this.rol()!;
    this.verificando.set(true);
    try {
      if (await this.sesion.ingresar(rol, this.pin())) {
        this.router.navigateByUrl(this.sesion.inicio(rol));
        return;
      }
      this.error.set('PIN incorrecto, intenta otra vez');
    } catch (e) {
      this.error.set(e instanceof Error ? e.message : 'No se pudo entrar');
    } finally {
      this.verificando.set(false);
    }
    setTimeout(() => this.pin.set(''), 350);
  }
}
