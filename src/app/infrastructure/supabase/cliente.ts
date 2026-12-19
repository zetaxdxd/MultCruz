import { Injectable } from '@angular/core';
import { SupabaseClient, createClient } from '@supabase/supabase-js';
import { environment } from '../../../environments/environment';

/** Candado simple dentro de la página (evita el bloqueo de Navigator Locks con Angular). */
let cola: Promise<unknown> = Promise.resolve();
function candado<R>(_nombre: string, _espera: number, fn: () => Promise<R>): Promise<R> {
  const resultado = cola.then(fn, fn);
  cola = resultado.catch(() => undefined);
  return resultado;
}

@Injectable({ providedIn: 'root' })
export class SupabaseCliente {
  readonly db: SupabaseClient = createClient(environment.supabase.url, environment.supabase.anonKey, {
    auth: { persistSession: true, autoRefreshToken: true, storageKey: 'multiservicios-cruz:auth', lock: candado },
  });
}

/** Convierte errores técnicos en mensajes para el usuario. */
export function mensajeError(e: unknown): Error {
  const msg = (e as { message?: string })?.message ?? String(e);
  if (/failed to fetch|network|load failed|fetch/i.test(msg) || !navigator.onLine) {
    return new Error('Sin conexión a internet. Revisa tus datos móviles e intenta otra vez.');
  }
  if (/jwt|session|token/i.test(msg)) return new Error('Tu sesión venció. Sal y vuelve a entrar.');
  return new Error(msg);
}
