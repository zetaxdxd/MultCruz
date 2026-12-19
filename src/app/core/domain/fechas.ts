export const DIA_MS = 24 * 60 * 60 * 1000;

export function inicioDelDia(fecha: Date = new Date()): Date {
  const d = new Date(fecha);
  d.setHours(0, 0, 0, 0);
  return d;
}

export function hace(dias: number, desde: Date = new Date()): Date {
  return new Date(desde.getTime() - dias * DIA_MS);
}

export function claveDia(iso: string): string {
  const d = new Date(iso);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
