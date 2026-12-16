// Planillas mensuales para imprimir:
//  1) Entradas y salidas: una fila por día del mes, una columna por unidad.
//  2) Limpiezas: se limpia cuando alguien se va. Si ese mismo día entra otro,
//     la limpieza es urgente (hay que tenerla lista para la tarde).
import type { Bloqueo, Reserva, Unidad } from "./types";

export type Movimiento = "E" | "S" | "E/S";
export type Limpieza = "normal" | "urgente";

const pad = (n: number) => String(n).padStart(2, "0");

// Días del mes en ISO. mes: 0-11, como Date.
export function diasDelMes(anio: number, mes: number): string[] {
  const ultimo = new Date(anio, mes + 1, 0).getDate();
  return Array.from({ length: ultimo }, (_, i) => `${anio}-${pad(mes + 1)}-${pad(i + 1)}`);
}

// Una estadía es "alguien ocupando la unidad", venga de una reserva nuestra o
// de un calendario importado. Para la planilla las dos cuentan igual: el
// huésped de Airbnb entra y sale como cualquier otro.
export interface Estadia {
  unidadId: string;
  desde: string; // check-in (incl.)
  hasta: string; // check-out (excl.): esa mañana se va
}

export function estadiasDe(reservas: Reserva[], bloqueos: Bloqueo[]): Estadia[] {
  const deReservas: Estadia[] = reservas
    .filter((r) => (r.estado ?? "confirmada") !== "cancelada")
    .map((r) => ({ unidadId: r.unidadId, desde: r.checkIn, hasta: r.checkOut }));

  // Un bloqueo importado que coincide exacto con una reserva nuestra es el eco
  // de nuestra propia exportación iCal volviendo desde la plataforma. Contarlo
  // otra vez duplicaría la entrada y la salida en la planilla.
  const deBloqueos: Estadia[] = bloqueos
    .filter((b) => !deReservas.some((e) => e.unidadId === b.unidadId && e.desde === b.desde && e.hasta === b.hasta))
    .map((b) => ({ unidadId: b.unidadId, desde: b.desde, hasta: b.hasta }));

  return [...deReservas, ...deBloqueos];
}

// Qué pasa en una unidad un día dado.
export function movimientoDe(estadias: Estadia[], unidadId: string, iso: string): Movimiento | null {
  let entra = false;
  let sale = false;
  for (const e of estadias) {
    if (e.unidadId !== unidadId) continue;
    if (e.desde === iso) entra = true;
    if (e.hasta === iso) sale = true;
  }
  if (entra && sale) return "E/S";
  if (entra) return "E";
  if (sale) return "S";
  return null;
}

export interface FilaLimpieza {
  iso: string;
  porUnidad: Record<string, Limpieza | null>;
  total: number;
}

export interface GrillaLimpiezas {
  filas: FilaLimpieza[];                 // sólo los días que tienen alguna limpieza
  porUnidad: Record<string, number>;     // total por unidad (pie de la grilla)
  total: number;
}

// La limpieza se dispara con la salida. Si ese día además entra alguien, es
// urgente: hay que dejarla pronta entre la mañana y la tarde.
export function limpiezasDelMes(estadias: Estadia[], unidades: Unidad[], dias: string[]): GrillaLimpiezas {
  const filas: FilaLimpieza[] = [];
  const porUnidad: Record<string, number> = {};
  let total = 0;

  for (const u of unidades) porUnidad[u.id] = 0;

  for (const iso of dias) {
    const fila: FilaLimpieza = { iso, porUnidad: {}, total: 0 };
    for (const u of unidades) {
      const mov = movimientoDe(estadias, u.id, iso);
      const limpieza: Limpieza | null = mov === "E/S" ? "urgente" : mov === "S" ? "normal" : null;
      fila.porUnidad[u.id] = limpieza;
      if (limpieza) {
        fila.total++;
        porUnidad[u.id]++;
        total++;
      }
    }
    if (fila.total > 0) filas.push(fila);
  }

  return { filas, porUnidad, total };
}
