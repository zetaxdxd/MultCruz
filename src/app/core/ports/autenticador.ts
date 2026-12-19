import { Rol } from '../domain/models';

/** Puerto de inicio de sesión por rol + PIN. */
export abstract class Autenticador {
  /** Cuántos números tiene el PIN. */
  abstract readonly longitudPin: number;
  /** Si el dueño puede cambiar también el PIN del vendedor desde la app. */
  abstract readonly puedeCambiarPinAjeno: boolean;

  /** Rol de la sesión guardada en el celular, o null. */
  abstract rolActual(): Promise<Rol | null>;
  abstract ingresar(rol: Rol, pin: string): Promise<boolean>;
  abstract salir(): Promise<void>;
  abstract cambiarPin(rol: Rol, pin: string): Promise<void>;
  /** Texto de ayuda con los PIN iniciales, o null si ya se cambiaron. */
  abstract ayudaPin(): string | null;
}
