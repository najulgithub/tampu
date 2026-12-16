"use client";

import { useState } from "react";
import type { Reserva, Bloqueo, Canal } from "@/lib/types";
import { COLOR_CANAL } from "@/lib/types";
import { grillaMes, nombreMes, DIAS_SEMANA, diaOcupado, hoyISO } from "@/lib/fechas";
import { useStore } from "@/lib/store";

export default function Calendario({
  reservas,
  bloqueos = [],
  onClickDia,
  onClickReserva,
  onClickBloqueo,
}: {
  reservas: Reserva[];
  bloqueos?: Bloqueo[];
  onClickDia?: (iso: string) => void;
  onClickReserva?: (r: Reserva) => void;
  onClickBloqueo?: (b: Bloqueo) => void;
}) {
  const { t } = useStore();
  const ahora = new Date();
  const [anio, setAnio] = useState(ahora.getFullYear());
  const [mes, setMes] = useState(ahora.getMonth());
  const hoy = hoyISO();

  const celdas = grillaMes(anio, mes);

  function mover(delta: number) {
    const m = mes + delta;
    if (m < 0) {
      setMes(11);
      setAnio((a) => a - 1);
    } else if (m > 11) {
      setMes(0);
      setAnio((a) => a + 1);
    } else {
      setMes(m);
    }
  }

  function reservaEnDia(iso: string): Reserva | undefined {
    return reservas.find((r) => diaOcupado(iso, r.checkIn, r.checkOut));
  }
  function bloqueoEnDia(iso: string): Bloqueo | undefined {
    return bloqueos.find((b) => diaOcupado(iso, b.desde, b.hasta));
  }

  // Un alquiler termina a la mañana y otro puede arrancar a la tarde: el día de
  // fin nunca es noche ocupada. Vale igual para una reserva propia (check-out)
  // que para un bloqueo importado (hasta), así que los tratamos igual.
  type Ocupante = { id: string; nombre: string; color: { bg: string; texto: string; hex: string } };
  const GRIS = { bg: "bg-slate-300 dark:bg-slate-500", texto: "text-slate-700 dark:text-slate-100", hex: "#94a3b8" };
  const colorDe = (canal: string) => COLOR_CANAL[canal as Canal] ?? GRIS;
  const deReserva = (r: Reserva): Ocupante => ({ id: r.id, nombre: `${r.huesped} · ${t(r.canal)}`, color: colorDe(r.canal) });
  const deBloqueo = (b: Bloqueo): Ocupante => ({ id: "bloq-" + b.id, nombre: `${t("Bloqueado")} · ${b.plataforma}`, color: colorDe(b.plataforma) });

  // Quién pasa la noche de ese día.
  function ocupaNoche(iso: string): Ocupante | null {
    const r = reservaEnDia(iso);
    if (r) return deReserva(r);
    const b = bloqueoEnDia(iso);
    return b ? deBloqueo(b) : null;
  }
  // Quién se va esa mañana (deja la tarde libre).
  function seVa(iso: string): Ocupante | null {
    const r = reservas.find((x) => x.checkOut === iso);
    if (r) return deReserva(r);
    const b = bloqueos.find((x) => x.hasta === iso);
    return b ? deBloqueo(b) : null;
  }

  return (
    <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700/70 shadow-sm p-4">
      <div className="flex items-center justify-between mb-4">
        <button onClick={() => mover(-1)} className="px-2 py-1 rounded-md hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-500 dark:text-slate-400" aria-label="Mes anterior">
          ‹
        </button>
        <div className="font-semibold text-slate-800 dark:text-slate-100 capitalize">
          {t(nombreMes(mes))} {anio}
        </div>
        <button onClick={() => mover(1)} className="px-2 py-1 rounded-md hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-500 dark:text-slate-400" aria-label="Mes siguiente">
          ›
        </button>
      </div>

      <div className="grid grid-cols-7 gap-1 mb-1">
        {DIAS_SEMANA.map((d) => (
          <div key={d} className="text-center text-xs font-medium text-slate-400 dark:text-slate-500 py-1">
            {t(d)}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1">
        {celdas.map((c) => {
          // Quién pasa la noche (ocupa el día) y quién se va esa mañana.
          const noche = ocupaNoche(c.iso);
          const salida = seVa(c.iso);
          const esHoy = c.iso === hoy;
          const corte = noche && salida && noche.id !== salida.id;

          let style: React.CSSProperties | undefined;
          let clases = "bg-slate-50 dark:bg-slate-700/40 ring-1 ring-inset ring-slate-200/80 dark:ring-slate-600/50 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700/70";
          let title = "Libre";

          if (corte) {
            // Día de transición: se va uno (mañana) y entra otro (tarde) → diagonal.
            style = {
              background: `linear-gradient(135deg, ${salida!.color.hex} 0 48%, transparent 48% 52%, ${noche!.color.hex} 52% 100%)`,
              textShadow: "0 1px 2px rgba(0,0,0,0.5)",
            };
            clases = "text-white font-bold";
            title = `${t("Sale")} ${salida!.nombre} · ${t("Entra")} ${noche!.nombre}`;
          } else if (noche) {
            clases = `${noche.color.bg} ${noche.color.texto} font-semibold`;
            title = noche.nombre;
          } else if (salida) {
            // Se va alguien y no entra nadie: media celda (mañana ocupada, tarde libre).
            style = { background: `linear-gradient(135deg, ${salida.color.hex}cc 0 48%, transparent 48%)` };
            clases = "text-slate-700 dark:text-slate-200 font-semibold";
            title = `${t("Sale")} ${salida.nombre}`;
          }

          const onClick = () => {
            // Si alguien pasa la noche, se abre esa reserva (o el bloqueo).
            // Si el día sólo tiene una salida, la tarde está libre: arrancamos
            // una reserva nueva desde ese día, que es justamente para lo que
            // sirve. La reserva que se va se sigue abriendo desde sus noches.
            if (!noche) { if (onClickDia) onClickDia(c.iso); return; }
            if (noche.id.startsWith("bloq-")) {
              const b = bloqueos.find((x) => "bloq-" + x.id === noche.id);
              if (b && onClickBloqueo) onClickBloqueo(b);
            } else {
              const r = reservas.find((x) => x.id === noche.id);
              if (r && onClickReserva) onClickReserva(r);
            }
          };

          return (
            <button
              key={c.iso}
              onClick={onClick}
              style={style}
              className={[
                "aspect-square rounded-lg grid place-items-center text-xs sm:text-sm transition relative",
                c.delMes ? "" : "opacity-30",
                clases,
                esHoy ? "ring-2 ring-teal-500 ring-inset" : "",
              ].join(" ")}
              title={title}
            >
              {c.dia}
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 mt-4 pt-3 border-t border-slate-100 dark:border-slate-700">
        <span className="text-xs text-slate-400 dark:text-slate-500">{t("Días con color = ocupado:")}</span>
        {Object.entries(COLOR_CANAL).map(([canal, c]) => (
          <div key={canal} className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
            <span className={`w-2.5 h-2.5 rounded-full ${c.punto}`} />
            {t(canal)}
          </div>
        ))}
        <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
          <span
            className="w-2.5 h-2.5 rounded-sm border border-slate-300 dark:border-slate-600"
            style={{ background: "linear-gradient(135deg, #64748bcc 0 48%, transparent 48%)" }}
          />
          {t("Media celda = se va a la mañana, la tarde queda libre")}
        </div>
      </div>
    </div>
  );
}
