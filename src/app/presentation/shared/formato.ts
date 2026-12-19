import { Pipe, PipeTransform } from '@angular/core';
import { NivelStock } from '../../core/domain/models';
import { ETIQUETA_NIVEL, nivelStock } from '../../core/domain/reglas';

export const soles = (n: number) => 'S/ ' + (n ?? 0).toFixed(2);

@Pipe({ name: 'soles' })
export class SolesPipe implements PipeTransform {
  transform(n: number): string {
    return soles(n);
  }
}

@Pipe({ name: 'nivel' })
export class NivelPipe implements PipeTransform {
  transform(stock: number): NivelStock {
    return nivelStock(stock);
  }
}

@Pipe({ name: 'etiquetaNivel' })
export class EtiquetaNivelPipe implements PipeTransform {
  transform(stock: number): string {
    return ETIQUETA_NIVEL[nivelStock(stock)];
  }
}

@Pipe({ name: 'fechaCorta' })
export class FechaCortaPipe implements PipeTransform {
  transform(iso: string, soloHora = false): string {
    const d = new Date(iso);
    const hora = d.toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' });
    if (soloHora) return hora;
    return `${d.toLocaleDateString('es-PE', { day: '2-digit', month: 'short' })} · ${hora}`;
  }
}

@Pipe({ name: 'nombreDia' })
export class NombreDiaPipe implements PipeTransform {
  transform(clave: string): string {
    const [a, m, d] = clave.split('-').map(Number);
    const fecha = new Date(a, m - 1, d);
    const hoy = new Date();
    const ayer = new Date(hoy.getTime() - 86400000);
    if (fecha.toDateString() === hoy.toDateString()) return 'Hoy';
    if (fecha.toDateString() === ayer.toDateString()) return 'Ayer';
    const t = fecha.toLocaleDateString('es-PE', { weekday: 'long', day: 'numeric', month: 'long' });
    return t.charAt(0).toUpperCase() + t.slice(1);
  }
}

export const PIPES = [SolesPipe, NivelPipe, EtiquetaNivelPipe, FechaCortaPipe, NombreDiaPipe];
