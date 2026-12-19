import { Movimiento, Producto } from './models';
import { DIA_MS, hace } from './fechas';

/**
 * Asistente de decisiones: lee lo que entró y lo que se vendió en los últimos 30 días
 * y le dice al dueño, en palabras simples, si conviene comprar y cuánto.
 */

export type Tono = 'comprar' | 'moderado' | 'no-comprar' | 'sin-datos';

export interface Analisis {
  diasObservados: number;
  vendidos: number;
  ingresados: number;
  ritmoDiario: number;
  diasRestantes: number | null;
  porcentajeSalida: number | null;
  sugerenciaCompra: number;
  tono: Tono;
  titulo: string;
  mensaje: string;
}

const VENTANA = 30;

const unos = (n: number) => (n === 1 ? '1' : `unos ${n}`);

export function textoRitmo(ritmoDiario: number): string {
  if (ritmoDiario >= 1) return `${unos(Math.round(ritmoDiario))} por día`;
  const semana = ritmoDiario * 7;
  if (semana >= 1) return `${unos(Math.round(semana))} por semana`;
  const mes = ritmoDiario * 30;
  return mes >= 1 ? `${unos(Math.round(mes))} al mes` : 'casi nada';
}

export function analizarProducto(p: Producto, movimientos: Movimiento[], ahora: Date = new Date()): Analisis {
  const desde = hace(VENTANA, ahora).getTime();
  const edadDias = Math.max(1, Math.ceil((ahora.getTime() - new Date(p.creadoEn).getTime()) / DIA_MS));
  const diasObservados = Math.min(VENTANA, edadDias);

  let vendidos = 0;
  let ingresados = 0;
  for (const m of movimientos) {
    if (m.productoId !== p.id || m.anulada || new Date(m.fecha).getTime() < desde) continue;
    if (m.tipo === 'venta') vendidos += m.cantidad;
    else if (m.tipo === 'ingreso') ingresados += m.cantidad;
  }

  const ritmoDiario = vendidos / diasObservados;
  const diasRestantes = ritmoDiario > 0 ? Math.floor(p.stock / ritmoDiario) : null;
  const porcentajeSalida = ingresados > 0 ? Math.round((vendidos / ingresados) * 100) : null;
  const sugerenciaCompra = Math.max(0, Math.ceil(ritmoDiario * VENTANA) - p.stock);

  const base = { diasObservados, vendidos, ingresados, ritmoDiario, diasRestantes, porcentajeSalida, sugerenciaCompra };
  const periodo = diasObservados >= VENTANA ? 'este mes' : `en ${diasObservados} días`;

  if (vendidos === 0 && diasObservados < 7) {
    return {
      ...base,
      tono: 'sin-datos',
      titulo: 'Producto nuevo',
      mensaje: 'Todavía no hay suficientes ventas para darte un consejo. Vuelve a mirar en unos días.',
    };
  }

  if (vendidos === 0) {
    return {
      ...base,
      tono: 'no-comprar',
      titulo: 'No se está vendiendo',
      mensaje: `${capitalizar(periodo)} no se vendió ninguno. Te recomiendo no comprar más por ahora; ponlo más a la vista o recomiéndalo a tus clientes.`,
    };
  }

  // "Trajiste X" solo tiene sentido si lo vendido salió de lo que entró en el periodo.
  const detalleEntrada =
    ingresados >= vendidos && ingresados > 0
      ? `Trajiste ${ingresados} y se vendieron ${vendidos} ${periodo}`
      : `Se vendieron ${vendidos} ${periodo}`;

  if (porcentajeSalida !== null && porcentajeSalida < 50) {
    return {
      ...base,
      tono: 'no-comprar',
      titulo: 'Poca salida',
      mensaje: `${detalleEntrada} (salió el ${porcentajeSalida}%). Este producto no tiene mucho margen de venta, así que te recomiendo no comprar mucho${
        sugerenciaCompra > 0 ? `: con ${sugerenciaCompra} te alcanza para un mes.` : '. Con lo que tienes te alcanza.'
      }`,
    };
  }

  if (diasRestantes !== null && diasRestantes > 60) {
    return {
      ...base,
      tono: 'no-comprar',
      titulo: 'Se vende lento',
      mensaje: `${detalleEntrada}: ${textoRitmo(ritmoDiario)}. Aunque quedan pocos, te alcanzan para varios meses. No necesitas comprar ahora; mejor invierte en lo que sale más.`,
    };
  }

  if (diasRestantes !== null && diasRestantes <= 7) {
    return {
      ...base,
      tono: 'comprar',
      titulo: 'Se vende rápido',
      mensaje: `${detalleEntrada}. Se vende ${textoRitmo(ritmoDiario)} y lo que tienes alcanza para ${
        diasRestantes <= 1 ? 'un día o menos' : `unos ${diasRestantes} días`
      }. Cómpralo en tu próximo viaje: te sugiero ${unos(sugerenciaCompra)} para cubrir el mes.`,
    };
  }

  return {
    ...base,
    tono: 'moderado',
    titulo: 'Venta normal',
    mensaje: `${detalleEntrada}. Se vende ${textoRitmo(ritmoDiario)}; te alcanza para unos ${diasRestantes} días.${
      sugerenciaCompra > 0 ? ` Para todo el mes, compra ${unos(sugerenciaCompra)}.` : ' Por ahora no necesitas comprar.'
    }`,
  };
}

function capitalizar(t: string): string {
  return t.charAt(0).toUpperCase() + t.slice(1);
}
