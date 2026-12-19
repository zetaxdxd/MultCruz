import { Injectable, signal } from '@angular/core';

export interface Aviso {
  id: number;
  texto: string;
  tipo: 'ok' | 'error' | 'info';
}

/** Mensajes cortos que aparecen abajo ("Venta guardada"). */
@Injectable({ providedIn: 'root' })
export class AvisoService {
  readonly avisos = signal<Aviso[]>([]);
  private n = 0;

  mostrar(texto: string, tipo: Aviso['tipo'] = 'ok', ms = 3200): void {
    const aviso = { id: ++this.n, texto, tipo };
    // Máximo 2 a la vez para no tapar la pantalla.
    this.avisos.update((a) => [...a.slice(-1), aviso]);
    setTimeout(() => this.avisos.update((a) => a.filter((x) => x.id !== aviso.id)), ms);
  }

  error(e: unknown): void {
    this.mostrar(e instanceof Error ? e.message : String(e), 'error', 4500);
  }
}
