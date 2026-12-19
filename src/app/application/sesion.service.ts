import { Injectable, inject, signal } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Rol } from '../core/domain/models';
import { Autenticador } from '../core/ports/autenticador';
import { InventarioService } from './inventario.service';

@Injectable({ providedIn: 'root' })
export class SesionService {
  private readonly auth = inject(Autenticador);
  private readonly inventario = inject(InventarioService);
  readonly rol = signal<Rol | null>(null);
  readonly longitudPin = this.auth.longitudPin;
  readonly puedeCambiarPinAjeno = this.auth.puedeCambiarPinAjeno;

  /** Al abrir la app: si ya había sesión en este celular, entra directo. */
  async restaurar(): Promise<void> {
    try {
      const rol = await this.auth.rolActual();
      this.rol.set(rol);
      if (rol) await this.inventario.iniciar();
    } catch {
      this.rol.set(null);
    }
  }

  async ingresar(rol: Rol, pin: string): Promise<boolean> {
    if (!(await this.auth.ingresar(rol, pin))) return false;
    this.rol.set(rol);
    await this.inventario.iniciar();
    return true;
  }

  async salir(): Promise<void> {
    this.inventario.limpiar();
    this.rol.set(null);
    await this.auth.salir();
  }

  cambiarPin(rol: Rol, pin: string): Promise<void> {
    return this.auth.cambiarPin(rol, pin);
  }

  ayudaPin(): string | null {
    return this.auth.ayudaPin();
  }

  inicio(rol: Rol | null = this.rol()): string {
    return rol === 'almacen' ? '/almacen/inicio' : rol === 'ventas' ? '/ventas/vender' : '/';
  }
}

export const soloRol = (rol: Rol): CanActivateFn => () => {
  const sesion = inject(SesionService);
  return sesion.rol() === rol ? true : inject(Router).createUrlTree([sesion.inicio()]);
};

export const sinSesion: CanActivateFn = () => {
  const sesion = inject(SesionService);
  return sesion.rol() ? inject(Router).createUrlTree([sesion.inicio()]) : true;
};
