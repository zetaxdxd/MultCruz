import { Injectable } from '@angular/core';
import { Autenticador } from '../../core/ports/autenticador';
import { Rol } from '../../core/domain/models';

const CLAVE_PINES = 'multiservicios-cruz:pines';
const CLAVE_ROL = 'multiservicios-cruz:rol';
const INICIALES: Record<Rol, string> = { almacen: '1234', ventas: '0000' };

/** MODO PRUEBA: PIN de 4 números guardado en este celular. */
@Injectable()
export class LocalAutenticador extends Autenticador {
  readonly longitudPin = 4;
  readonly puedeCambiarPinAjeno = true;

  async rolActual(): Promise<Rol | null> {
    return localStorage.getItem(CLAVE_ROL) as Rol | null;
  }

  async ingresar(rol: Rol, pin: string): Promise<boolean> {
    if (this.pines()[rol] !== pin) return false;
    localStorage.setItem(CLAVE_ROL, rol);
    return true;
  }

  async salir(): Promise<void> {
    localStorage.removeItem(CLAVE_ROL);
  }

  async cambiarPin(rol: Rol, pin: string): Promise<void> {
    if (!/^\d{4}$/.test(pin)) throw new Error('El PIN debe tener 4 números.');
    localStorage.setItem(CLAVE_PINES, JSON.stringify({ ...this.pines(), [rol]: pin }));
  }

  ayudaPin(): string | null {
    const p = this.pines();
    return p.almacen === INICIALES.almacen && p.ventas === INICIALES.ventas
      ? 'PIN inicial — Almacén: 1234 · Ventas: 0000. Cámbialos en Ajustes.'
      : null;
  }

  private pines(): Record<Rol, string> {
    try {
      return { ...INICIALES, ...JSON.parse(localStorage.getItem(CLAVE_PINES) ?? '{}') };
    } catch {
      return { ...INICIALES };
    }
  }
}
