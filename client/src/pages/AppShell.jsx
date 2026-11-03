import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api } from "../api/client.js";
import { Button } from "../components/ui.jsx";
import { useUsage } from "../context/UsageContext.jsx";
import { useUsageSession } from "../hooks/useUsageSession.js";
import { formatDuration } from "../lib/format.js";
import TableroApp from "../tablero/App.tsx";
import { Formulario902 } from "../nueve02/Formulario.jsx";
import { PantallaUnificador } from "../unificador/Pantalla.jsx";
import { PantallaConsiliaciones } from "../consiliaciones/Pantalla.jsx";
import { PantallaVaciado } from "../vaciado/Pantalla.jsx";
import { PantallaDictamenes } from "../dictamenes/Pantalla.jsx";
import { PantallaNomina } from "../nomina/Pantalla.jsx";
import { PantallaEtolsaat } from "../etolsaat/Pantalla.jsx";

export function AppShell() {
  const { slug } = useParams();
  const [app, setApp] = useState(undefined);
  const [error, setError] = useState("");

  useEffect(() => {
    api("/api/apps/mine")
      .then((data) => setApp(data.apps.find((item) => item.slug === slug) || null))
      .catch((requestError) => setError(requestError.message));
  }, [slug]);

  if (error) return <ShellMessage title="No se pudo abrir" text={error} />;
  if (app === undefined) return <ShellMessage title="Abriendo programa…" text="Comprobando tu acceso." />;
  if (!app) return <ShellMessage title="Sin acceso" text="Este programa no está en tu lista o ya no está activo." />;
  if (app.launchType === "external") return <ExternalHint app={app} />;
  return <InternalModule app={app} />;
}

function InternalModule({ app }) {
  const navigate = useNavigate();
  const { session, idle, error } = useUsageSession(app.id);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (session?.closeReason === "idle_timeout") navigate("/");
  }, [session?.closeReason, navigate]);

  useEffect(() => {
    if (session?.status !== "active") return undefined;
    const timer = window.setInterval(() => setTick((value) => value + 1), 1000);
    return () => window.clearInterval(timer);
  }, [session?.status, session?.activeSeconds, session?.id]);

  const active = (session?.activeSeconds || 0) + (session?.status === "active" ? tick : 0);

  if (app.slug === "tablero") {
    return (
      <div className="flex h-screen flex-col bg-[#12110f]">
        <header className="flex items-center justify-between gap-3 border-b border-stone-800 px-4 py-2 text-sm text-stone-300">
          <Link to="/" className="hover:text-white">Volver al portal</Link>
          <span>{idle ? "En pausa por inactividad" : "En uso"} · {formatDuration(active)}</span>
        </header>
        {idle ? (
          <div className="bg-amber/15 px-4 py-2 text-sm text-amber">
            Inactividad detectada. El contador de uso está en pausa.
          </div>
        ) : null}
        {error ? <p className="px-4 py-2 text-sm text-danger">{error}</p> : null}
        <div className="min-h-0 flex-1">
          <TableroApp />
        </div>
      </div>
    );
  }

  return (
    <main className="min-h-screen">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-line px-6 py-4">
        <div>
          <Link to="/" className="text-sm text-mist hover:text-foam">Volver al portal</Link>
          <h1 className="text-2xl font-semibold">{app.name}</h1>
        </div>
        <p className="text-sm text-mist">
          {idle ? "En pausa por inactividad" : "En uso"} · {formatDuration(active)}
        </p>
      </header>
      {idle ? (
        <div className="bg-amber/15 px-6 py-3 text-sm text-amber">
          Inactividad detectada. El contador de uso está en pausa y el evento quedó registrado.
        </div>
      ) : null}
      <section className="mx-auto max-w-4xl px-6 py-10">
        {error ? <p className="mb-4 text-sm text-danger">{error}</p> : null}
        <div className="rounded-3xl border border-line bg-panel p-8">
          <p className="text-sm font-semibold tracking-[0.16em] text-amber uppercase">Módulo interno</p>
          <h2 className="mt-3 text-3xl font-semibold">{app.name}</h2>
          <p className="mt-4 max-w-2xl text-mist">
            {app.description || "Este programa corre dentro del portal. El tiempo de uso se está registrando."}
          </p>
          {app.slug === "902" ? (
            <Formulario902 />
          ) : app.slug === "unificador" ? (
            <PantallaUnificador />
          ) : app.slug === "consiliaciones" ? (
            <PantallaConsiliaciones />
          ) : app.slug === "vaciado-gastos" ? (
            <PantallaVaciado />
          ) : app.slug === "dictamenes-anexo-3" ? (
            <PantallaDictamenes />
          ) : app.slug === "recalculo-nomina" ? (
            <PantallaNomina />
          ) : app.slug === "90-etolsaat" ? (
            <PantallaEtolsaat />
          ) : (
            <div className="mt-8 rounded-2xl border border-dashed border-line bg-ink/50 p-6 text-sm leading-6 text-mist">
              <p>Este programa todavía no tiene pantalla propia dentro del portal.</p>
              <Button className="mt-4" onClick={() => navigate("/")}>Volver al portal</Button>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}

function ExternalHint({ app }) {
  const { openExternal } = useUsage();
  const navigate = useNavigate();
  const [error, setError] = useState("");

  async function onOpen() {
    try {
      await openExternal(app);
      navigate("/");
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  return (
    <ShellMessage
      title={app.name}
      text="Este programa se abre en otra pestaña. El portal mantiene la sesión desde el dock inferior."
      action={<Button onClick={onOpen}>Abrir programa</Button>}
      error={error}
    />
  );
}

function ShellMessage({ title, text, action, error }) {
  return (
    <main className="grid min-h-screen place-items-center px-6">
      <div className="max-w-lg text-center">
        <h1 className="text-2xl font-semibold">{title}</h1>
        <p className="mt-3 text-sm text-mist">{text}</p>
        {error ? <p className="mt-3 text-sm text-danger">{error}</p> : null}
        <div className="mt-6 flex justify-center gap-2">
          <Link to="/" className="rounded-lg border border-line px-4 py-2 text-sm">Volver</Link>
          {action}
        </div>
      </div>
    </main>
  );
}
