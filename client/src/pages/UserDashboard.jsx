import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api/client.js";
import { AppCard } from "../components/AppCard.jsx";
import { Button } from "../components/ui.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { useUsage } from "../context/UsageContext.jsx";

export function UserDashboard() {
  const { user, logout } = useAuth();
  const { openExternal } = useUsage();
  const navigate = useNavigate();
  const [apps, setApps] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  function cargar() {
    setLoading(true);
    setError("");
    api("/api/apps/mine")
      .then((data) => setApps(data.apps))
      .catch((requestError) => setError(requestError.message))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    cargar();
  }, []);

  async function onOpen(app) {
    if (app.launchType === "internal") {
      navigate(`/apps/${app.slug}`);
      return;
    }
    try {
      await openExternal(app);
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  return (
    <main className="mx-auto min-h-screen max-w-6xl px-6 py-8">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm font-semibold tracking-[0.18em] text-amber uppercase">Aplicaciones</p>
          <h1 className="mt-1 text-3xl font-semibold">Hola, {user.displayName}</h1>
        </div>
        <div className="flex gap-2">
          {user.role === "admin" ? (
            <Button variant="ghost" onClick={() => navigate("/admin")}>Panel</Button>
          ) : null}
          <Button variant="ghost" onClick={logout}>Salir</Button>
        </div>
      </header>

      {error ? <p className="mt-6 text-sm text-danger">{error}</p> : null}

      {loading ? <p className="mt-16 text-sm text-mist">Cargando programas…</p> : null}

      {!loading && apps.length === 0 ? (
        <section className="mt-16 rounded-3xl border border-dashed border-line px-6 py-16 text-center">
          <h2 className="text-xl font-semibold">Todavía no tienes programas</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-mist">
            Cuando el administrador te dé acceso, aparecerán aquí.
          </p>
          <div className="mt-6 flex justify-center gap-2">
            {user.role === "admin" ? (
              <Button onClick={() => navigate("/admin/permisos")}>Asignar programas</Button>
            ) : null}
            <Button variant="ghost" onClick={cargar}>Actualizar</Button>
          </div>
        </section>
      ) : null}

      <section className="mt-10 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {apps.map((app, index) => (
          <AppCard key={app.id} app={app} index={index} onOpen={onOpen} />
        ))}
      </section>
    </main>
  );
}
