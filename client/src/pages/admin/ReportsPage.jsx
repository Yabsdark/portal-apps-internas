import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../../api/client.js";
import { Button, ErrorText, Field, PageHeader, fieldClass } from "../../components/ui.jsx";
import { closeLabels, formatDateTime, formatDuration, statusLabels } from "../../lib/format.js";

const emptyFilters = { userId: "", appId: "", from: "", to: "" };

export function ReportsPage() {
  const [users, setUsers] = useState([]);
  const [apps, setApps] = useState([]);
  const [filters, setFilters] = useState(emptyFilters);
  const [sessions, setSessions] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([api("/api/users"), api("/api/apps")])
      .then(([userData, appData]) => {
        setUsers(userData.users);
        setApps(appData.apps);
      })
      .catch((requestError) => setError(requestError.message));
    load(emptyFilters);
  }, []);

  async function load(next) {
    const params = new URLSearchParams();
    Object.entries(next).forEach(([key, value]) => {
      if (value) params.set(key, value);
    });
    const data = await api(`/api/reports/usage?${params.toString()}`);
    setSessions(data.sessions);
  }

  async function onFilter(event) {
    event.preventDefault();
    setError("");
    try {
      await load(filters);
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  return (
    <div>
      <PageHeader
        title="Reportes"
        text="Quién abrió cada programa, a qué hora y cuánto tiempo estuvo en uso o en pausa."
      />
      <ErrorText>{error}</ErrorText>
      <form onSubmit={onFilter} className="mt-4 grid gap-3 rounded-2xl border border-line bg-panel p-4 md:grid-cols-5">
        <Field label="Usuario">
          <select className={fieldClass} value={filters.userId} onChange={(event) => setFilters({ ...filters, userId: event.target.value })}>
            <option value="">Todos</option>
            {users.map((user) => <option key={user.id} value={user.id}>{user.displayName}</option>)}
          </select>
        </Field>
        <Field label="Programa">
          <select className={fieldClass} value={filters.appId} onChange={(event) => setFilters({ ...filters, appId: event.target.value })}>
            <option value="">Todos</option>
            {apps.map((app) => <option key={app.id} value={app.id}>{app.name}</option>)}
          </select>
        </Field>
        <Field label="Desde">
          <input className={fieldClass} type="date" value={filters.from} onChange={(event) => setFilters({ ...filters, from: event.target.value })} />
        </Field>
        <Field label="Hasta">
          <input className={fieldClass} type="date" value={filters.to} onChange={(event) => setFilters({ ...filters, to: event.target.value })} />
        </Field>
        <div className="flex items-end">
          <Button type="submit" className="w-full">Filtrar</Button>
        </div>
      </form>

      <div className="mt-6 overflow-auto rounded-2xl border border-line">
        <table className="w-full min-w-[880px] text-left text-sm">
          <thead className="bg-panel text-mist">
            <tr>
              <th className="px-4 py-3 font-medium">Usuario</th>
              <th className="px-4 py-3 font-medium">Programa</th>
              <th className="px-4 py-3 font-medium">Inicio</th>
              <th className="px-4 py-3 font-medium">Fin</th>
              <th className="px-4 py-3 font-medium">Uso</th>
              <th className="px-4 py-3 font-medium">Pausa</th>
              <th className="px-4 py-3 font-medium">Estado</th>
              <th className="px-4 py-3 font-medium">Cierre</th>
            </tr>
          </thead>
          <tbody>
            {sessions.map((session) => (
              <tr key={session.id} className="border-t border-line">
                <td className="px-4 py-3">{session.user.displayName}</td>
                <td className="px-4 py-3">{session.app.name}</td>
                <td className="px-4 py-3">{formatDateTime(session.startedAt)}</td>
                <td className="px-4 py-3">{formatDateTime(session.endedAt)}</td>
                <td className="px-4 py-3">{formatDuration(session.activeSeconds)}</td>
                <td className="px-4 py-3">{formatDuration(session.idleSeconds)} · {session.idleEvents.length}</td>
                <td className="px-4 py-3">{statusLabels[session.status] || session.status}</td>
                <td className="px-4 py-3">{closeLabels[session.closeReason] || "—"}</td>
              </tr>
            ))}
            {sessions.length === 0 ? (
              <tr>
                <td className="px-4 py-8 text-mist" colSpan={8}>
                  <p>No hay sesiones para ese filtro.</p>
                  <div className="mt-3">
                    {filters.userId || filters.appId || filters.from || filters.to ? (
                      <Button
                        variant="ghost"
                        onClick={() => {
                          setFilters(emptyFilters);
                          load(emptyFilters).catch((requestError) => setError(requestError.message));
                        }}
                      >
                        Quitar filtros
                      </Button>
                    ) : (
                      <Link to="/" className="inline-flex items-center justify-center rounded-lg bg-amber px-4 py-2 text-sm font-semibold text-ink">
                        Abrir un programa
                      </Link>
                    )}
                  </div>
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}
