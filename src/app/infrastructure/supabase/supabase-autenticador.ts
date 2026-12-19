import { Injectable, inject } from '@angular/core';
import { Autenticador } from '../../core/ports/autenticador';
import { Rol } from '../../core/domain/models';
import { environment } from '../../../environments/environment';
import { SupabaseCliente, mensajeError } from './cliente';

/**
 * Inicio de sesión con Supabase Auth: cada rol es un usuario (correo fijo en environment.ts)
 * y su contraseña es un PIN de 6 números. El rol real se lee de la tabla "perfiles".
 */
@Injectable()
export class SupabaseAutenticador extends Autenticador {
  readonly longitudPin = 6;
  readonly puedeCambiarPinAjeno = false;
  private readonly sb = inject(SupabaseCliente).db;

  async rolActual(): Promise<Rol | null> {
    const { data } = await this.sb.auth.getSession();
    if (!data.session) return null;
    try {
      return await this.leerRol();
    } catch {
      // Sin internet: confiamos en la sesión guardada para mostrar los datos en caché.
      return (localStorage.getItem('multiservicios-cruz:rol') as Rol | null) ?? null;
    }
  }

  async ingresar(rol: Rol, pin: string): Promise<boolean> {
    const { error } = await this.sb.auth.signInWithPassword({ email: environment.usuarios[rol], password: pin });
    if (error) {
      if (/invalid login credentials/i.test(error.message)) return false;
      throw mensajeError(error);
    }
    const real = await this.leerRol();
    if (real !== rol) {
      await this.sb.auth.signOut();
      throw new Error('Este usuario no tiene el rol asignado en la base de datos (revisa supabase/usuarios.sql).');
    }
    localStorage.setItem('multiservicios-cruz:rol', rol);
    return true;
  }

  async salir(): Promise<void> {
    localStorage.removeItem('multiservicios-cruz:rol');
    await this.sb.auth.signOut({ scope: 'local' });
  }

  async cambiarPin(_rol: Rol, pin: string): Promise<void> {
    if (!new RegExp(`^\\d{${this.longitudPin}}$`).test(pin)) throw new Error(`El PIN debe tener ${this.longitudPin} números.`);
    const { error } = await this.sb.auth.updateUser({ password: pin });
    if (error) throw mensajeError(error);
  }

  ayudaPin(): string | null {
    return null;
  }

  private async leerRol(): Promise<Rol | null> {
    const { data, error } = await this.sb.from('perfiles').select('rol').maybeSingle();
    if (error) throw error;
    return (data?.rol as Rol) ?? null;
  }
}
