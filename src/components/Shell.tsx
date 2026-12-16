"use client";

import { useState, useEffect, Fragment } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";
import PortalCliente from "@/components/PortalCliente";
import { ChatWidgetDueno, ChatWidgetConsulta } from "@/components/ChatWidget";
import { CampanaDueno } from "@/components/Campana";
import { LogoTampu } from "@/components/Logo";
import { useStore } from "@/lib/store";
import { grillaMes, nombreMes, DIAS_SEMANA, diaOcupado, solapan, hoyISO } from "@/lib/fechas";
import { planPorUnidades, CONTACTO_EMPRESAS, PLANES } from "@/lib/types";

const NAV = [
  { href: "/", label: "Inicio", icon: "home" },
  { href: "/unidades", label: "Unidades", icon: "building" },
  { href: "/gastos", label: "Gastos", icon: "wallet" },
  { href: "/reportes", label: "Reportes", icon: "chart" },
  { href: "/equipo", label: "Equipo", icon: "users" },
] as const;

function NavIcon({ name, size = 22 }: { name: string; size?: number }) {
  const p: Record<string, React.ReactNode> = {
    home: <><path d="M3 10.5 12 3l9 7.5" /><path d="M5 9.5V21h14V9.5" /></>,
    building: <><rect x="5" y="3" width="14" height="18" rx="1.5" /><path d="M9 7h.01M15 7h.01M9 11h.01M15 11h.01M10 21v-3h4v3" /></>,
    wallet: <><rect x="3" y="6" width="18" height="13" rx="2.5" /><path d="M3 10h18" /><path d="M16.5 14h.5" /></>,
    chart: <><path d="M4 20V4M4 20h16" /><rect x="7.5" y="12" width="2.5" height="5" /><rect x="12" y="8" width="2.5" height="9" /><rect x="16.5" y="5" width="2.5" height="12" /></>,
    users: <><circle cx="9" cy="8" r="3" /><path d="M3.5 20c0-3 2.5-5 5.5-5s5.5 2 5.5 5" /><path d="M16 6.2a3 3 0 0 1 0 5.6" /><path d="M15.5 15.2c2.6.3 4.5 2.2 4.5 4.8" /></>,
    gear: <><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" /></>,
    doc: <><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" /><path d="M14 3v5h5M9 13h6M9 17h6" /></>,
    chat: <><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" /></>,
    shield: <><path d="M12 3l7 3v5c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z" /><path d="M9.5 12l1.8 1.8 3.4-3.6" /></>,
    printer: <><path d="M7 9V3h10v6" /><rect x="3" y="9" width="18" height="7" rx="2" /><path d="M7 14h10v7H7z" /></>,
  };
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
      {p[name]}
    </svg>
  );
}

function esActivo(href: string, pathname: string) {
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}

function NavLink({ href, children }: { href: string; children: React.ReactNode }) {
  const pathname = usePathname();
  const activo = esActivo(href, pathname);
  return (
    <Link
      href={href}
      className={
        activo
          ? "text-sm font-semibold text-teal-600 dark:text-teal-400"
          : "text-sm text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-100 transition"
      }
    >
      {children}
    </Link>
  );
}

function useTema(): [boolean, () => void] {
  const [oscuro, setOscuro] = useState(false);
  useEffect(() => {
    setOscuro(document.documentElement.classList.contains("dark"));
  }, []);
  const alternar = () => {
    const nuevo = !document.documentElement.classList.contains("dark");
    document.documentElement.classList.toggle("dark", nuevo);
    try {
      localStorage.setItem("alquileres.tema", nuevo ? "dark" : "light");
    } catch {}
    setOscuro(nuevo);
  };
  return [oscuro, alternar];
}

function BotonTema() {
  const { t } = useStore();
  const [oscuro, alternar] = useTema();
  return (
    <button
      onClick={alternar}
      className="text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-100 transition text-base leading-none"
      aria-label={oscuro ? t("Cambiar a modo claro") : t("Cambiar a modo oscuro")}
      title={oscuro ? t("Modo claro") : t("Modo oscuro")}
    >
      {oscuro ? "☀" : "☾"}
    </button>
  );
}

export default function Shell({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [authListo, setAuthListo] = useState(false);
  const { rol, puedeEditar, avisos, accesoActivo, diasTrial, suscripcion, esAdmin, unidades, t } = useStore();
  const planActual = planPorUnidades(unidades.length);
  // Días hasta la renovación (solo aplica a suscripciones pagas por Mercado Pago).
  const diasRenovacion = suscripcion?.periodoFin ? Math.ceil((Date.parse(suscripcion.periodoFin) - Date.now()) / 86400000) : Infinity;
  // Avisamos de cambio de plan solo si paga por MP (tiene precio) y está por renovar (< 30 días).
  const ventanaRenovacion = suscripcion?.estado === "activa" && (suscripcion.precio ?? 0) > 0 && diasRenovacion < 30;
  const mantenimiento = avisos.filter((a) => a.tipo === "mantenimiento");
  const pathname = usePathname();
  const navVisible = NAV.filter((n) => n.href !== "/reportes" || puedeEditar("reportes"));

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setAuthListo(true);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => sub.subscription.unsubscribe();
  }, []);

  // Si la URL trae un link de cliente (?r=slug), lo guardamos para usarlo al registrarse.
  const [reservarSlug, setReservarSlug] = useState<string | null>(null);
  useEffect(() => {
    try {
      const r = new URLSearchParams(window.location.search).get("r");
      if (r) localStorage.setItem("alquileres.ref", r);
      setReservarSlug(r);
    } catch {}
  }, []);

  if (!authListo) {
    return <div className="min-h-screen grid place-items-center text-slate-400 dark:text-slate-500">{t("Cargando…")}</div>;
  }

  if (!session) return <Login />;

  if (rol === null) {
    return <div className="min-h-screen grid place-items-center text-slate-400 dark:text-slate-500">{t("Cargando…")}</div>;
  }

  if (rol === "cliente") return <PortalCliente session={session} />;

  // Un dueño/colaborador que abre el link de OTRO negocio puede reservar ahí como huésped.
  if ((rol === "dueno" || rol === "colaborador") && reservarSlug) {
    return (
      <ReservarComoHuesped
        slug={reservarSlug}
        email={session.user.email ?? ""}
        onCerrar={() => {
          setReservarSlug(null);
          try { localStorage.removeItem("alquileres.ref"); window.history.replaceState(null, "", window.location.pathname); } catch {}
        }}
      />
    );
  }

  if ((rol === "dueno" || rol === "colaborador") && !accesoActivo) {
    return <Paywall esDueno={rol === "dueno"} email={session.user.email ?? ""} />;
  }

  return (
    <div className="min-h-screen text-slate-900 dark:text-slate-100">
      <header className="bg-white/80 dark:bg-slate-900/70 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-700/60 sticky top-0 z-20">
        <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-6">
            <Link href="/" className="flex items-center gap-2 text-xl font-bold tracking-tight text-slate-800 dark:text-slate-100">
              <LogoTampu size={28} />
              tampu
            </Link>
            <nav className="hidden sm:flex items-center gap-5">
              {navVisible.map((n) => <NavLink key={n.href} href={n.href}>{t(n.label)}</NavLink>)}
            </nav>
          </div>
          <div className="flex items-center gap-3 text-sm">
            <BotonTema />
            <CampanaDueno />
            {esAdmin && (
              <Link
                href="/admin"
                aria-label="Admin"
                title="Admin"
                className={`transition ${esActivo("/admin", pathname) ? "text-teal-600 dark:text-teal-400" : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-100"}`}
              >
                <NavIcon name="shield" size={20} />
              </Link>
            )}
            <Link
              href="/planillas"
              aria-label="Planillas del mes"
              title="Planillas del mes"
              className={`transition ${esActivo("/planillas", pathname) ? "text-teal-600 dark:text-teal-400" : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-100"}`}
            >
              <NavIcon name="printer" size={20} />
            </Link>
            <Link
              href="/documentos"
              aria-label="Documentos"
              title="Documentos"
              className={`transition ${esActivo("/documentos", pathname) ? "text-teal-600 dark:text-teal-400" : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-100"}`}
            >
              <NavIcon name="doc" size={20} />
            </Link>
            <Link
              href="/configuracion"
              aria-label="Configuración"
              title="Configuración"
              className={`transition ${esActivo("/configuracion", pathname) ? "text-teal-600 dark:text-teal-400" : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-100"}`}
            >
              <NavIcon name="gear" size={20} />
            </Link>
            <span className="text-slate-500 dark:text-slate-400 hidden md:inline max-w-[160px] truncate">{session.user.email}</span>
            <button onClick={() => supabase.auth.signOut()} className="text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-100 transition">
              {t("Salir")}
            </button>
          </div>
        </div>
      </header>

      {mantenimiento.map((a) => (
        <div key={a.id} className="bg-amber-100 dark:bg-amber-500/15 border-b border-amber-200 dark:border-amber-500/20 text-amber-800 dark:text-amber-300 text-sm px-4 py-2 text-center">
          🛠 <b>{a.titulo}</b>{a.cuerpo ? ` — ${a.cuerpo}` : ""}
        </div>
      ))}

      {rol === "dueno" && suscripcion?.estado === "trial" && (
        <div className="bg-teal-600 text-white text-sm px-4 py-2 text-center">
          {t("Prueba gratis: te quedan")} <b>{diasTrial} {diasTrial === 1 ? t("día") : t("días")}</b>.{" "}
          {planActual.contacto ? (
            <>{t("Plan")} {t(planActual.nombre)} {t("(a medida).")}{" "}
            <a href={`mailto:${CONTACTO_EMPRESAS}?subject=Plan%20Empresas%20tampu`} className="underline font-medium hover:opacity-90">{t("Escribinos →")}</a></>
          ) : (
            <>{t("Plan")} {t(planActual.nombre)} ${planActual.precio.toLocaleString("es-AR")}{t("/mes")}.{" "}
            <button onClick={iniciarSuscripcion} className="underline font-medium hover:opacity-90">{t("Suscribite ahora →")}</button></>
          )}
        </div>
      )}

      {rol === "dueno" && ventanaRenovacion && !planActual.contacto && planActual.precio > (suscripcion!.precio ?? 0) && (
        <div className="bg-amber-500 text-white text-sm px-4 py-2 text-center">
          {t("Creciste a")} <b>{unidades.length} {t("unidades")}</b> → {t("te corresponde el plan")} {t(planActual.nombre)} (${planActual.precio.toLocaleString("es-AR")}{t("/mes")}).{" "}
          <button onClick={actualizarPlan} className="underline font-medium hover:opacity-90">{t("Actualizar mi plan →")}</button>
        </div>
      )}

      {rol === "dueno" && ventanaRenovacion && planActual.contacto && (
        <div className="bg-amber-500 text-white text-sm px-4 py-2 text-center">
          {t("Tu cuenta creció al plan")} <b>{t("Empresas")}</b> ({unidades.length} {t("unidades")}).{" "}
          <a href={`mailto:${CONTACTO_EMPRESAS}?subject=Plan%20Empresas%20tampu`} className="underline font-medium hover:opacity-90">{t("Escribinos →")}</a>
        </div>
      )}

      <main key={pathname} className="max-w-5xl mx-auto px-4 py-6 pb-24 sm:pb-8 animate-in">{children}</main>

      {/* Barra inferior tipo app (solo mobile) */}
      <nav className="sm:hidden fixed bottom-0 inset-x-0 z-20 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-t border-slate-200 dark:border-slate-700/60">
        <div className="grid max-w-md mx-auto" style={{ gridTemplateColumns: `repeat(${navVisible.length}, minmax(0, 1fr))` }}>
          {navVisible.map((n) => {
            const activo = esActivo(n.href, pathname);
            return (
              <Link
                key={n.href}
                href={n.href}
                className={`flex flex-col items-center gap-0.5 py-2 transition ${activo ? "text-teal-600 dark:text-teal-400" : "text-slate-400 dark:text-slate-500"}`}
              >
                <NavIcon name={n.icon} size={22} />
                <span className="text-[10px] font-medium">{t(n.label)}</span>
              </Link>
            );
          })}
        </div>
      </nav>

      <ChatWidgetDueno />
    </div>
  );
}

// Inicia el flujo de suscripción: pide el link de pago al backend y redirige a Mercado Pago.
async function iniciarSuscripcion() {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) return;
  try {
    const res = await fetch("/api/suscribir", { method: "POST", headers: { Authorization: `Bearer ${session.access_token}` } });
    const j = await res.json().catch(() => ({}));
    if (j.init_point) window.location.href = j.init_point;
    else alert("No se pudo iniciar la suscripción. Probá de nuevo en un momento.");
  } catch {
    alert("No se pudo iniciar la suscripción. Probá de nuevo en un momento.");
  }
}

// Sube de plan: actualiza el monto de la suscripción en Mercado Pago.
async function actualizarPlan() {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) return;
  try {
    const res = await fetch("/api/plan/actualizar", { method: "POST", headers: { Authorization: `Bearer ${session.access_token}` } });
    const j = await res.json().catch(() => ({}));
    if (j.init_point) { window.location.href = j.init_point; return; }
    if (j.ok) { alert(`Listo, tu plan ahora es ${j.plan} ($${(j.precio ?? 0).toLocaleString("es-AR")}/mes).`); window.location.reload(); return; }
    alert("No se pudo actualizar el plan. Probá de nuevo en un rato.");
  } catch {
    alert("No se pudo actualizar el plan.");
  }
}

function Paywall({ esDueno, email }: { esDueno: boolean; email: string }) {
  const { unidades, t } = useStore();
  const [cargando, setCargando] = useState(false);
  const plan = planPorUnidades(unidades.length);
  async function suscribir() { setCargando(true); await iniciarSuscripcion(); setCargando(false); }

  return (
    <div className="min-h-screen grid place-items-center px-4 bg-gradient-to-br from-teal-50 via-stone-50 to-emerald-50 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950">
      <div className="w-full max-w-sm text-center animate-in">
        <LogoTampu size={64} className="rounded-2xl shadow-lg shadow-teal-500/25 mx-auto" />
        <h1 className="mt-4 font-display text-2xl font-semibold text-slate-800 dark:text-slate-100">{t("Tu prueba terminó")}</h1>
        {esDueno && plan.contacto ? (
          <>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-2">
              {t("Con")} {unidades.length} {t("unidades te corresponde el plan")} <b>{t("Empresas")}</b>, {t("a medida. Escribinos y armamos tu suscripción.")}
            </p>
            <a
              href={`mailto:${CONTACTO_EMPRESAS}?subject=Plan%20Empresas%20tampu&body=Hola,%20tengo%20${unidades.length}%20unidades%20y%20quiero%20el%20plan%20Empresas.`}
              className="mt-5 block w-full rounded-lg bg-teal-600 text-white py-3 text-sm font-semibold shadow-sm hover:bg-teal-700 active:scale-[.98] transition"
            >
              {t("Escribinos para tu plan")}
            </a>
            <button onClick={() => location.reload()} className="mt-3 text-xs text-teal-600 dark:text-teal-400 hover:underline">{t("Ya está activo — actualizar")}</button>
          </>
        ) : esDueno ? (
          <>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-2">
              {t("Suscribite para seguir gestionando tus alquileres con tampu. Tus datos están guardados y vuelven apenas reactivás.")}
            </p>
            <div className="mt-4 rounded-xl border border-teal-200 dark:border-teal-500/30 bg-teal-50/60 dark:bg-teal-500/10 p-4">
              <div className="text-xs uppercase tracking-wide text-teal-700 dark:text-teal-300 font-semibold">{t("Plan")} {t(plan.nombre)}</div>
              <div className="text-3xl font-semibold text-slate-800 dark:text-slate-100 mt-1 tabular-nums">${plan.precio.toLocaleString("es-AR")}<span className="text-sm font-normal text-slate-500 dark:text-slate-400">{t("/mes")}</span></div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">{t("Según tus")} {unidades.length} {unidades.length === 1 ? t("unidad") : t("unidades")} {t("cargadas.")}</div>
            </div>
            <button
              onClick={suscribir}
              disabled={cargando}
              className="mt-5 w-full rounded-lg bg-teal-600 text-white py-3 text-sm font-semibold shadow-sm hover:bg-teal-700 active:scale-[.98] transition disabled:opacity-50"
            >
              {cargando ? t("Redirigiendo…") : t("Suscribirme con Mercado Pago")}
            </button>
            <button onClick={() => location.reload()} className="mt-3 text-xs text-teal-600 dark:text-teal-400 hover:underline">{t("Ya pagué — actualizar")}</button>
          </>
        ) : (
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-2">
            {t("El acceso del negocio está suspendido. Avisale al propietario para que renueve la suscripción.")}
          </p>
        )}
        <button onClick={() => supabase.auth.signOut()} className="mt-6 block mx-auto text-sm text-slate-400 hover:text-slate-600 dark:hover:text-slate-300">{t("Salir")} ({email})</button>
      </div>
    </div>
  );
}

// Calendario compacto para elegir fechas viendo lo ocupado. Las noches ocupadas
// (reservas + bloqueos) no se pueden seleccionar. Clic = check-in; 2º clic = check-out.
type Rango = { desde: string; hasta: string };
function MiniCalendario({ ocupados, checkIn, checkOut, onPick }: { ocupados: Rango[]; checkIn: string; checkOut: string; onPick: (iso: string) => void }) {
  const { t } = useStore();
  const ahora = new Date();
  const [anio, setAnio] = useState(ahora.getFullYear());
  const [mes, setMes] = useState(ahora.getMonth());
  const hoy = hoyISO();
  const celdas = grillaMes(anio, mes);

  function mover(d: number) {
    const m = mes + d;
    if (m < 0) { setMes(11); setAnio((a) => a - 1); }
    else if (m > 11) { setMes(0); setAnio((a) => a + 1); }
    else setMes(m);
  }
  const noche = (iso: string) => ocupados.some((o) => diaOcupado(iso, o.desde, o.hasta));
  const enRango = (iso: string) => Boolean(checkIn && checkOut && iso >= checkIn && iso < checkOut);

  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-700 p-3">
      <div className="flex items-center justify-between mb-2">
        <button type="button" onClick={() => mover(-1)} className="px-2 py-0.5 rounded hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-500">‹</button>
        <div className="text-sm font-medium text-slate-700 dark:text-slate-200 capitalize">{t(nombreMes(mes))} {anio}</div>
        <button type="button" onClick={() => mover(1)} className="px-2 py-0.5 rounded hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-500">›</button>
      </div>
      <div className="grid grid-cols-7 gap-0.5 mb-1">
        {DIAS_SEMANA.map((d) => <div key={d} className="text-center text-[10px] font-medium text-slate-400 py-0.5">{t(d)}</div>)}
      </div>
      <div className="grid grid-cols-7 gap-0.5">
        {celdas.map((c) => {
          const pasado = c.iso < hoy;
          const ocupado = noche(c.iso);
          const esCheckIn = c.iso === checkIn;
          const esCheckOut = c.iso === checkOut;
          const dentro = enRango(c.iso);
          // El día de check-out puede estar "ocupado" como noche por la reserva que sale: igual se puede elegir como salida.
          const deshabilitado = !c.delMes || pasado || (ocupado && !esCheckOut);
          let clases = "text-slate-600 dark:text-slate-300 hover:bg-teal-50 dark:hover:bg-teal-500/10";
          if (deshabilitado) clases = ocupado ? "bg-rose-100 dark:bg-rose-500/20 text-rose-400 dark:text-rose-300 line-through cursor-not-allowed" : "text-slate-300 dark:text-slate-600 cursor-not-allowed";
          else if (esCheckIn || esCheckOut) clases = "bg-teal-600 text-white font-semibold";
          else if (dentro) clases = "bg-teal-100 dark:bg-teal-500/20 text-teal-800 dark:text-teal-200";
          return (
            <button key={c.iso} type="button" disabled={deshabilitado} onClick={() => onPick(c.iso)} title={ocupado ? t("Ocupado") : ""}
              className={`aspect-square rounded-md grid place-items-center text-xs transition ${c.delMes ? "" : "opacity-0 pointer-events-none"} ${clases}`}>
              {c.dia}
            </button>
          );
        })}
      </div>
      <div className="flex items-center gap-3 mt-2 pt-2 border-t border-slate-100 dark:border-slate-700 text-[10px] text-slate-400">
        <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded bg-rose-200 dark:bg-rose-500/30" /> {t("Ocupado")}</span>
        <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded bg-teal-600" /> {t("Tu estadía")}</span>
      </div>
    </div>
  );
}

// Vista para reservar en el negocio de un link, estando logueado (aunque seas
// dueño de otro negocio). Reserva como huésped sin cambiar tu cuenta.
type UnidadSlug = { id: string; nombre: string; tipo_unidad: string; color: string; foto: string | null; localidad: string; capacidad: number; ambientes: number; precio_dia: number | null; moneda: string | null };
function ReservarComoHuesped({ slug, email, onCerrar }: { slug: string; email: string; onCerrar: () => void }) {
  const { dolarOficial, t } = useStore();
  const [negocio, setNegocio] = useState<string>("");
  const [unidades, setUnidades] = useState<UnidadSlug[]>([]);
  const [cargando, setCargando] = useState(true);
  const [sel, setSel] = useState<UnidadSlug | null>(null);
  const [checkIn, setCheckIn] = useState("");
  const [checkOut, setCheckOut] = useState("");
  const [huesped, setHuesped] = useState("");
  const [contacto, setContacto] = useState("");
  const [estado, setEstado] = useState<"form" | "enviando" | "listo" | "error">("form");
  const [error, setError] = useState("");
  const [ocupacion, setOcupacion] = useState<Record<string, Rango[]>>({});

  useEffect(() => {
    (async () => {
      const { data: n } = await supabase.rpc("negocio_por_slug", { p_slug: slug });
      if (typeof n === "string") setNegocio(n);
      const { data: us } = await supabase.rpc("negocio_unidades_slug", { p_slug: slug });
      setUnidades((us as UnidadSlug[]) ?? []);
      const { data: oc } = await supabase.rpc("unidad_ocupacion_slug", { p_slug: slug });
      const mapa: Record<string, Rango[]> = {};
      for (const o of (oc as { unidad_id: string; desde: string; hasta: string }[]) ?? []) {
        (mapa[o.unidad_id] ??= []).push({ desde: o.desde, hasta: o.hasta });
      }
      setOcupacion(mapa);
      setCargando(false);
    })();
  }, [slug]);

  // Selección de fechas en el calendario: 1º clic = check-in, 2º = check-out.
  function pickFecha(iso: string) {
    setError("");
    if (!sel) return;
    const ocup = ocupacion[sel.id] ?? [];
    if (!checkIn || checkOut) { setCheckIn(iso); setCheckOut(""); return; }
    if (iso <= checkIn) { setCheckIn(iso); setCheckOut(""); return; }
    // Verificar que el tramo elegido no pise ninguna noche ocupada.
    if (ocup.some((o) => solapan(checkIn, iso, o.desde, o.hasta))) {
      setError(t("Hay fechas ocupadas en ese rango. Elegí otras.")); setCheckOut(""); return;
    }
    setCheckOut(iso);
  }

  const cantNoches = checkIn && checkOut && checkIn < checkOut ? Math.round((Date.parse(checkOut) - Date.parse(checkIn)) / 86400000) : 0;
  // Precio por noche mostrado en pesos (si la unidad está en USD, lo convierte al dólar oficial).
  const labelNoche = (u: UnidadSlug): string | null => {
    if (!u.precio_dia) return null;
    if (u.moneda === "USD") return dolarOficial ? `$${Math.round(u.precio_dia * dolarOficial).toLocaleString("es-AR")}${t("/noche")}` : `US$${u.precio_dia.toLocaleString("es-AR")}${t("/noche")}`;
    return `$${Math.round(u.precio_dia).toLocaleString("es-AR")}${t("/noche")}`;
  };
  const labelTotal = (u: UnidadSlug): string | null => {
    if (!u.precio_dia || cantNoches <= 0) return null;
    if (u.moneda === "USD" && !dolarOficial) return `US$${(u.precio_dia * cantNoches).toLocaleString("es-AR")}`;
    const porNoche = u.moneda === "USD" ? Math.round(u.precio_dia * (dolarOficial || 0)) : Math.round(u.precio_dia);
    return `$${(porNoche * cantNoches).toLocaleString("es-AR")}`;
  };

  async function reservar() {
    if (!sel || !checkIn || !checkOut || checkIn >= checkOut) { setError(t("Completá unidad y fechas válidas.")); return; }
    setEstado("enviando");
    const { error } = await supabase.rpc("reservar_en_slug", {
      p_slug: slug, p_unidad: sel.id, p_check_in: checkIn, p_check_out: checkOut,
      p_huesped: huesped.trim() || email, p_contacto: contacto.trim(),
    });
    if (error) { setError(error.message); setEstado("error"); return; }
    setEstado("listo");
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-teal-50 via-stone-50 to-emerald-50 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950 px-4 py-8">
      <div className="max-w-2xl mx-auto animate-in">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2">
            <LogoTampu size={28} />
            <span className="font-bold tracking-tight text-slate-800 dark:text-slate-100">{negocio || t("Reservar")}</span>
          </div>
          <button onClick={onCerrar} className="text-sm text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-100">{t("← Volver a mi cuenta")}</button>
        </div>

        {cargando ? (
          <p className="text-center text-slate-400 py-12">{t("Cargando…")}</p>
        ) : estado === "listo" ? (
          <div className="card p-8 text-center">
            <div className="text-4xl mb-2">✅</div>
            <h2 className="font-display text-xl font-semibold text-slate-800 dark:text-slate-100">{t("Solicitud enviada")}</h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-2">{t("Tu reserva quedó")} <b>{t("pendiente de aprobación")}</b> {t("del propietario. Te va a avisar cuando la confirme.")}</p>
            <button onClick={onCerrar} className="btn-primario mt-5">{t("Volver a mi cuenta")}</button>
          </div>
        ) : (
          <div className="space-y-5">
            <div>
              <h2 className="text-sm font-semibold text-slate-700 dark:text-slate-200 mb-2">{t("Elegí la unidad")}</h2>
              <div className="grid sm:grid-cols-2 gap-3">
                {unidades.map((u) => (
                  <Fragment key={u.id}>
                    <button onClick={() => { setSel(sel?.id === u.id ? null : u); setCheckIn(""); setCheckOut(""); setError(""); }} className={`text-left card p-0 overflow-hidden transition ${sel?.id === u.id ? "ring-2 ring-teal-500" : "hover:border-teal-400"}`}>
                      {u.foto ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={u.foto} alt={u.nombre} className="w-full h-40 object-cover" />
                      ) : (
                        <div className="w-full h-40 grid place-items-center bg-slate-100 dark:bg-slate-700/40 text-3xl" style={{ color: u.color }}>🏠</div>
                      )}
                      <div className="p-3">
                        <div className="flex items-center gap-2">
                          <span className="w-3 h-3 rounded-full shrink-0" style={{ background: u.color }} />
                          <span className="text-sm font-medium text-slate-800 dark:text-slate-100 truncate">{u.nombre}</span>
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                          {u.tipo_unidad} · {u.localidad} · {t("hasta")} {u.capacidad} {u.capacidad === 1 ? t("huésped") : t("huéspedes")}
                        </div>
                        {labelNoche(u) && <div className="text-sm font-semibold text-teal-700 dark:text-teal-300 mt-1">{labelNoche(u)}</div>}
                      </div>
                    </button>

                    {sel?.id === u.id && (
                      <div className="sm:col-span-2 card p-4 space-y-3">
                        <div className="text-sm font-semibold text-slate-700 dark:text-slate-200">{t("Reservar")} {u.nombre}</div>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {!checkIn ? t("Tocá el día de llegada en el calendario.") : !checkOut ? t("Ahora tocá el día de salida.") : <>{t("Del")} <b>{checkIn}</b> {t("al")} <b>{checkOut}</b> · <button type="button" onClick={() => { setCheckIn(""); setCheckOut(""); }} className="text-teal-600 hover:underline">{t("cambiar")}</button></>}
                        </p>
                        <MiniCalendario ocupados={ocupacion[u.id] ?? []} checkIn={checkIn} checkOut={checkOut} onPick={pickFecha} />
                        {labelTotal(u) && (
                          <div className="rounded-lg bg-teal-50 dark:bg-teal-500/10 border border-teal-200 dark:border-teal-500/30 px-3 py-2 text-sm text-teal-800 dark:text-teal-200">
                            {t("Total estimado:")} <b>{labelTotal(u)}</b> <span className="text-teal-600/80 dark:text-teal-300/70">({cantNoches} {cantNoches === 1 ? t("noche") : t("noches")})</span>
                          </div>
                        )}
                        <label className="block text-xs text-slate-500 dark:text-slate-400">{t("A nombre de")}<input value={huesped} onChange={(e) => setHuesped(e.target.value)} placeholder={email} className="input mt-1" /></label>
                        <label className="block text-xs text-slate-500 dark:text-slate-400">{t("Contacto (tel)")}<input value={contacto} onChange={(e) => setContacto(e.target.value)} className="input mt-1" placeholder="+54 9 223…" /></label>
                        {error && <p className="text-sm text-rose-600 dark:text-rose-400">{error}</p>}
                        <button onClick={reservar} disabled={estado === "enviando"} className="btn-primario w-full disabled:opacity-50">
                          {estado === "enviando" ? t("Enviando…") : `${t("Reservar")} ${u.nombre}`}
                        </button>
                        <p className="text-[11px] text-slate-400 dark:text-slate-500 text-center">{t("La reserva queda pendiente hasta que el propietario la apruebe.")}</p>
                      </div>
                    )}
                  </Fragment>
                ))}
                {unidades.length === 0 && <p className="text-sm text-slate-400">{t("Este negocio no tiene unidades publicadas.")}</p>}
              </div>
            </div>
          </div>
        )}
      </div>
      <ChatWidgetConsulta slug={slug} />
    </div>
  );
}

// Landing pública de planes (accesible desde el login, sin estar logueado).
function LandingPlanes({ onCerrar }: { onCerrar: () => void }) {
  const { t } = useStore();
  const rango = (i: number) => {
    const p = PLANES[i];
    const desde = i === 0 ? 1 : PLANES[i - 1].hasta + 1;
    if (p.hasta === Infinity) return `${desde} ${t("o más unidades")}`;
    if (i === 0) return `${t("hasta")} ${p.hasta} ${t("unidades")}`;
    return `${desde} ${t("a")} ${p.hasta} ${t("unidades")}`;
  };
  return (
    <div className="min-h-screen px-4 py-10 bg-gradient-to-br from-teal-50 via-stone-50 to-emerald-50 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950">
      <div className="max-w-3xl mx-auto animate-in">
        <div className="flex flex-col items-center text-center mb-8">
          <LogoTampu size={56} className="rounded-2xl shadow-lg shadow-teal-500/25" />
          <h1 className="mt-4 font-display text-3xl font-semibold text-slate-800 dark:text-slate-100">{t("Planes")}</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1.5 max-w-md">
            {t("Empezá con")} <b>{t("30 días gratis")}</b>. {t("El precio depende de cuántas unidades gestiones — todas las funciones incluidas.")}
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {PLANES.map((p, i) => (
            <div
              key={p.nombre}
              className={`rounded-2xl border bg-white dark:bg-slate-800 shadow-sm p-5 ${p.nombre === "Pro" ? "border-teal-400 dark:border-teal-500/50 ring-1 ring-teal-400/40" : "border-slate-200 dark:border-slate-700/70"}`}
            >
              {p.nombre === "Pro" && <div className="text-[10px] font-bold uppercase tracking-wider text-teal-600 dark:text-teal-400 mb-1">{t("Más elegido")}</div>}
              <div className="font-display text-lg font-semibold text-slate-800 dark:text-slate-100">{t(p.nombre)}</div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{rango(i)}</div>
              <div className="mt-3">
                {p.contacto ? (
                  <div className="text-2xl font-semibold text-slate-800 dark:text-slate-100">{t("A convenir")}</div>
                ) : (
                  <div className="text-3xl font-semibold text-slate-800 dark:text-slate-100 tabular-nums">
                    ${p.precio.toLocaleString("es-AR")}<span className="text-sm font-normal text-slate-500 dark:text-slate-400">{t("/mes")}</span>
                  </div>
                )}
              </div>
              {p.contacto && (
                <a href={`mailto:${CONTACTO_EMPRESAS}?subject=Plan%20Empresas%20tampu`} className="mt-3 inline-block text-sm text-teal-600 dark:text-teal-400 hover:underline">{t("Escribinos →")}</a>
              )}
            </div>
          ))}
        </div>

        <p className="text-xs text-center text-slate-400 dark:text-slate-500 mt-6 max-w-lg mx-auto">
          {t("Cambiás de plan automáticamente al sumar unidades. Precios en pesos, podés cancelar cuando quieras.")}
        </p>

        <button onClick={onCerrar} className="mt-8 mx-auto block rounded-lg bg-teal-600 text-white px-6 py-2.5 text-sm font-semibold shadow-sm hover:bg-teal-700 active:scale-[.98] transition">
          {t("← Volver a ingresar")}
        </button>
      </div>
    </div>
  );
}

function Login() {
  const { t } = useStore();
  const [modo, setModo] = useState<"ingresar" | "crear">("ingresar");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [aviso, setAviso] = useState("");
  const [cargando, setCargando] = useState(false);
  const [verPlanes, setVerPlanes] = useState(false);
  // Si llegó por un link de cliente (?r=slug), saludamos con el nombre del negocio.
  const [negocioInvita, setNegocioInvita] = useState<string | null>(null);

  useEffect(() => {
    let ref: string | null = null;
    try { ref = new URLSearchParams(window.location.search).get("r") ?? localStorage.getItem("alquileres.ref"); } catch {}
    if (!ref) return;
    setModo("crear"); // viene a reservar → registro por defecto
    supabase.rpc("negocio_por_slug", { p_slug: ref }).then(({ data }) => {
      if (typeof data === "string" && data) setNegocioInvita(data);
    });
  }, []);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setAviso("");
    setCargando(true);
    try {
      if (modo === "ingresar") {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (error) setError(t(traducir(error.message)));
      } else {
        const { data, error } = await supabase.auth.signUp({ email: email.trim(), password });
        if (error) setError(t(traducir(error.message)));
        else if (!data.session) setAviso(t("Te enviamos un email para confirmar la cuenta. Confirmalo y volvé a ingresar."));
      }
    } finally {
      setCargando(false);
    }
  }

  if (verPlanes) return <LandingPlanes onCerrar={() => setVerPlanes(false)} />;

  return (
    <div className="min-h-screen grid place-items-center px-4 bg-gradient-to-br from-teal-50 via-stone-50 to-emerald-50 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950">
      <div className="w-full max-w-sm animate-in">
        <div className="flex flex-col items-center text-center mb-6">
          <LogoTampu size={64} className="rounded-2xl shadow-lg shadow-teal-500/25" />
          <h1 className="mt-4 text-3xl font-bold tracking-tight text-slate-800 dark:text-slate-100">tampu</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1.5">
            {negocioInvita ? `${t("Reservá tu estadía en")} ${negocioInvita}.` : t("Gestioná tus propiedades, todo el año.")}
          </p>
        </div>

        <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700/70 shadow-xl p-7">
          <p className="text-sm font-medium text-slate-700 dark:text-slate-200 mb-4">
            {modo === "ingresar" ? t("Ingresá a tu cuenta") : t("Creá tu cuenta")}
          </p>

          <form onSubmit={enviar} className="space-y-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1">{t("Email")}</label>
              <input type="email" autoFocus value={email} onChange={(e) => setEmail(e.target.value)} required className="input" placeholder="email@ejemplo.com" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1">{t("Contraseña")}</label>
              <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6} className="input" placeholder="••••••••" />
            </div>

            {error && <p className="text-sm text-rose-600 dark:text-rose-400">{error}</p>}
            {aviso && <p className="text-sm text-emerald-600 dark:text-emerald-400">{aviso}</p>}

            <button type="submit" disabled={cargando} className="w-full rounded-lg bg-teal-600 text-white py-2.5 text-sm font-semibold shadow-sm hover:bg-teal-700 active:scale-[.98] transition disabled:opacity-50">
              {cargando ? "..." : modo === "ingresar" ? t("Ingresar") : t("Crear cuenta")}
            </button>
          </form>

          <div className="flex items-center gap-3 my-4">
            <div className="h-px flex-1 bg-slate-200 dark:bg-slate-700" />
            <span className="text-xs text-slate-400 dark:text-slate-500">{t("o")}</span>
            <div className="h-px flex-1 bg-slate-200 dark:bg-slate-700" />
          </div>

          <button
            type="button"
            onClick={() => {
              // Si vino por un link de cliente, lo mantenemos en el redirect para no perder el vínculo al volver de Google.
              let ref: string | null = null;
              try { ref = new URLSearchParams(window.location.search).get("r") ?? localStorage.getItem("alquileres.ref"); } catch {}
              const redirectTo = window.location.origin + (ref ? `/?r=${encodeURIComponent(ref)}` : "");
              supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo } });
            }}
            className="w-full flex items-center justify-center gap-2 rounded-lg border border-slate-300 dark:border-slate-600 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.1z" />
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.99.66-2.26 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23z" />
              <path fill="#FBBC05" d="M5.84 14.1a6.6 6.6 0 0 1 0-4.2V7.06H2.18a11 11 0 0 0 0 9.88l3.66-2.84z" />
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38z" />
            </svg>
            {t("Continuar con Google")}
          </button>

          <button
            onClick={() => { setModo(modo === "ingresar" ? "crear" : "ingresar"); setError(""); setAviso(""); }}
            className="mt-4 text-sm text-teal-600 dark:text-teal-400 hover:underline"
          >
            {modo === "ingresar" ? t("¿No tenés cuenta? Crear una") : t("¿Ya tenés cuenta? Ingresar")}
          </button>
        </div>

        <button
          onClick={() => setVerPlanes(true)}
          className="mt-5 mx-auto block text-sm font-medium text-slate-500 dark:text-slate-400 hover:text-teal-600 dark:hover:text-teal-400 transition"
        >
          {t("Ver planes y precios →")}
        </button>
      </div>
    </div>
  );
}

function traducir(msg: string): string {
  if (/invalid login credentials/i.test(msg)) return "Email o contraseña incorrectos.";
  if (/already registered/i.test(msg)) return "Ese email ya tiene cuenta.";
  if (/password should be at least/i.test(msg)) return "La contraseña debe tener al menos 6 caracteres.";
  if (/email not confirmed/i.test(msg)) return "Tenés que confirmar tu email antes de ingresar.";
  return msg;
}
