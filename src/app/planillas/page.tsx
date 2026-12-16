"use client";

import { useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { nombreMes } from "@/lib/fechas";
import { LogoTampu } from "@/components/Logo";
import { diasDelMes, estadiasDe, limpiezasDelMes, movimientoDe } from "@/lib/planillas";

export default function Planillas() {
  const { cargado, unidades, reservas, bloqueos, t } = useStore();
  const hoy = new Date();
  const [anio, setAnio] = useState(hoy.getFullYear());
  const [mes, setMes] = useState(hoy.getMonth()); // 0-11
  const [vista, setVista] = useState<"entradas" | "limpiezas">("entradas");

  const orden = useMemo(
    () => [...unidades].sort((a, b) => a.nombre.localeCompare(b.nombre, "es")),
    [unidades]
  );
  const dias = useMemo(() => diasDelMes(anio, mes), [anio, mes]);
  const estadias = useMemo(() => estadiasDe(reservas, bloqueos), [reservas, bloqueos]);
  const limpiezas = useMemo(() => limpiezasDelMes(estadias, orden, dias), [estadias, orden, dias]);

  function mover(delta: number) {
    const m = mes + delta;
    if (m < 0) { setMes(11); setAnio((a) => a - 1); }
    else if (m > 11) { setMes(0); setAnio((a) => a + 1); }
    else setMes(m);
  }

  const etiquetaMes = `${t(nombreMes(mes))} ${anio}`;
  const diaCorto = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;
  const tituloVista = vista === "entradas" ? t("Entradas y salidas") : t("Limpiezas");

  // El título del documento es el nombre que propone el navegador al guardar
  // el PDF, así que lo dejamos con la planilla y el mes antes de imprimir.
  function imprimir() {
    const previo = document.title;
    document.title = `${tituloVista} · ${etiquetaMes}`;
    const restaurar = () => {
      document.title = previo;
      window.removeEventListener("afterprint", restaurar);
    };
    window.addEventListener("afterprint", restaurar);
    window.print();
  }

  if (!cargado) return <p className="text-slate-500 dark:text-slate-400">{t("Cargando…")}</p>;

  return (
    <div className="space-y-6">
      <style>{estilosImpresion}</style>

      {/* Controles: no se imprimen */}
      <div className="no-print space-y-3">
        <div>
          <h1 className="font-display text-2xl font-semibold text-slate-800 dark:text-slate-100">{t("PDFs de gestión")}</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {t("Elegí el mes y la planilla. Cada una se guarda como su propio PDF.")}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800">
            <button onClick={() => mover(-1)} className="px-3 py-1.5 text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-100" aria-label={t("Mes anterior")}>‹</button>
            <span className="px-2 text-sm font-medium text-slate-700 dark:text-slate-200 capitalize min-w-[9rem] text-center">{etiquetaMes}</span>
            <button onClick={() => mover(1)} className="px-3 py-1.5 text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-100" aria-label={t("Mes siguiente")}>›</button>
          </div>
          {/* Cada planilla es su propio PDF: se elige una y se imprime sola. */}
          <div className="flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-0.5">
            {([["entradas", t("Entradas y salidas")], ["limpiezas", t("Limpiezas")]] as const).map(([k, etiqueta]) => (
              <button
                key={k}
                onClick={() => setVista(k)}
                className={`px-3 py-1 text-sm rounded-md transition ${vista === k ? "bg-teal-600 text-white" : "text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"}`}
              >
                {etiqueta}
              </button>
            ))}
          </div>
          <button onClick={imprimir} className="btn-primario">{t("Imprimir / Guardar PDF")}</button>
        </div>
        {orden.length === 0 && (
          <p className="text-sm text-amber-600">{t("Todavía no hay unidades cargadas.")}</p>
        )}
      </div>

      {/* ---------- Planilla 1: entradas y salidas ---------- */}
      {vista === "entradas" && (
      <section className="planilla">
        <Encabezado titulo={t("Entradas y salidas")} mes={etiquetaMes} />
        <p className="leyenda">
          {t("E = Entrada / S = Salida / E/S = Entrada y salida el mismo día")}
        </p>
        <table className="grilla">
          <thead>
            <tr>
              <th className="col-fecha">{t("Fecha")}</th>
              {orden.map((u) => <th key={u.id}>{u.nombre}</th>)}
            </tr>
          </thead>
          <tbody>
            {dias.map((iso) => (
              <tr key={iso}>
                <td className="col-fecha">{diaCorto(iso)}</td>
                {orden.map((u) => {
                  const mov = movimientoDe(estadias, u.id, iso);
                  return <td key={u.id} className={mov ? "marca" : ""}>{mov ?? ""}</td>;
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      )}

      {/* ---------- Planilla 2: limpiezas ---------- */}
      {vista === "limpiezas" && (
      <section className="planilla">
        <Encabezado titulo={t("Grilla de limpiezas")} mes={etiquetaMes} />
        <p className="leyenda">
          {t("X = limpieza normal / X con círculo = limpieza urgente: salida y entrada el mismo día")}
        </p>
        {limpiezas.filas.length === 0 ? (
          <p className="vacio">{t("No hay salidas este mes, así que no hay limpiezas para programar.")}</p>
        ) : (
          <table className="grilla">
            <thead>
              <tr>
                <th className="col-fecha">{t("Fecha")}</th>
                {orden.map((u) => <th key={u.id}>{u.nombre}</th>)}
                <th className="col-total">{t("Total")}</th>
              </tr>
            </thead>
            <tbody>
              {limpiezas.filas.map((f) => (
                <tr key={f.iso}>
                  <td className="col-fecha">{diaCorto(f.iso)}</td>
                  {orden.map((u) => {
                    const l = f.porUnidad[u.id];
                    return (
                      <td key={u.id} className={l ? "marca" : ""} title={l === "urgente" ? t("Limpieza urgente") : l === "normal" ? t("Limpieza") : undefined}>
                        {l === "urgente" ? <span className="redondel">X</span> : l === "normal" ? "X" : ""}
                      </td>
                    );
                  })}
                  <td className="col-total">{f.total}</td>
                </tr>
              ))}
              <tr className="pie">
                <td className="col-fecha">{t("Total")}</td>
                {orden.map((u) => <td key={u.id}>{limpiezas.porUnidad[u.id] ?? 0}</td>)}
                <td className="col-total">{limpiezas.total}</td>
              </tr>
            </tbody>
          </table>
        )}
      </section>
      )}
    </div>
  );
}

function Encabezado({ titulo, mes }: { titulo: string; mes: string }) {
  return (
    <div className="cabecera">
      <LogoTampu size={30} />
      <div>
        <h2>{titulo}</h2>
        <p className="capitalize">{mes}</p>
      </div>
    </div>
  );
}

// La planilla se imprime siempre en claro y apaisada, aunque la app esté en
// modo oscuro: es papel para colgar y escribirle encima a mano.
const estilosImpresion = `
.planilla {
  background: #fff;
  color: #111;
  border: 1px solid #d7dde3;
  border-radius: 14px;
  padding: 16px 18px 20px;
}
.planilla .cabecera { display: flex; align-items: center; gap: 10px; margin-bottom: 2px; }
.planilla .cabecera h2 { font-size: 17px; font-weight: 700; letter-spacing: -0.01em; }
.planilla .cabecera p { font-size: 12px; color: #5b6774; }
.planilla .leyenda { font-size: 11px; color: #5b6774; margin: 6px 0 10px; }
.planilla .vacio { font-size: 13px; color: #5b6774; padding: 8px 0 2px; }

.grilla { width: 100%; border-collapse: collapse; table-layout: fixed; }
.grilla th, .grilla td {
  border: 1px solid #c3ccd5;
  padding: 3px 2px;
  text-align: center;
  font-size: 10.5px;
  line-height: 1.35;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
/* El nombre de la unidad se parte en varias líneas: cortado con puntos
   suspensivos no se sabe qué columna es cuál, que es justo lo que hace falta. */
.grilla th {
  font-weight: 600;
  background: #f3f6f8;
  font-size: 9px;
  line-height: 1.2;
  white-space: normal;
  overflow-wrap: anywhere;
  vertical-align: bottom;
  padding: 4px 2px;
}
.grilla .col-fecha { width: 52px; font-variant-numeric: tabular-nums; background: #f7f9fa; font-weight: 600; }
.grilla .col-total { width: 46px; font-weight: 700; background: #f7f9fa; }
.grilla .marca { font-weight: 700; }
.grilla .pie td { font-weight: 700; background: #f3f6f8; }
/* La urgente es la misma X pero redondeada: se lee igual que las demás y a la
   vez salta a la vista cuál hay que tener pronta para la tarde. */
.grilla .redondel {
  display: inline-grid; place-items: center;
  width: 15px; height: 15px;
  border: 1.5px solid #111; border-radius: 999px;
  font-size: 9.5px; line-height: 1;
}

@media print {
  @page { size: A4 landscape; margin: 9mm; }
  header, nav, .no-print { display: none !important; }
  main { max-width: none !important; padding: 0 !important; }
  body { background: #fff !important; }
  .planilla { border: none; border-radius: 0; padding: 0; break-inside: avoid; }
  .grilla th, .grilla td { padding: 2.5px 2px; }
}
`;
