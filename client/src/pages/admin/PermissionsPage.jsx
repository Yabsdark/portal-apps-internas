import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../../api/client.js";
import { Button, ErrorText, Field, PageHeader, fieldClass } from "../../components/ui.jsx";

export function PermissionsPage() {
  const [users, setUsers] = useState([]);
  const [apps, setApps] = useState([]);
  const [userId, setUserId] = useState("");
  const [selected, setSelected] = useState([]);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    Promise.all([api("/api/users"), api("/api/apps")])
      .then(([userData, appData]) => {
        setUsers(userData.users);
        setApps(appData.apps);
        if (userData.users[0]) setUserId(userData.users[0].id);
      })
      .catch((requestError) => setError(requestError.message));
  }, []);

  useEffect(() => {
    if (!userId) return undefined;
    setSaved(false);
    api(`/api/permissions?userId=${encodeURIComponent(userId)}`)
      .then((data) => setSelected(data.permissions.map((permission) => permission.appId)))
      .catch((requestError) => setError(requestError.message));
    return undefined;
  }, [userId]);

  function toggle(appId) {
    setSaved(false);
    setSelected((current) => (
      current.includes(appId) ? current.filter((id) => id !== appId) : [...current, appId]
    ));
  }

  async function onSave(event) {
    event.preventDefault();
    setError("");
    setSaved(false);
    try {
      await api("/api/permissions", {
        method: "PUT",
        body: JSON.stringify({ userId, appIds: selected }),
      });
      setSaved(true);
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  return (
    <div>
      <PageHeader
        title="Permisos"
        text="Elige una persona y marca los programas que puede abrir. El dashboard solo muestra esa lista."
      />
      <ErrorText>{error}</ErrorText>
      <form onSubmit={onSave} className="mt-4 max-w-xl space-y-4">
        <Field label="Usuario">
          <select className={fieldClass} value={userId} onChange={(event) => setUserId(event.target.value)}>
            {users.map((user) => (
              <option key={user.id} value={user.id}>{user.displayName} ({user.username})</option>
            ))}
          </select>
        </Field>
        <ul className="space-y-2 rounded-2xl border border-line bg-panel p-4">
          {apps.map((app) => (
            <li key={app.id}>
              <label className="flex items-start gap-3 text-sm">
                <input type="checkbox" className="mt-1" checked={selected.includes(app.id)} onChange={() => toggle(app.id)} />
                <span>
                  <span className="font-medium">{app.name}</span>
                  <span className="block text-mist">{app.launchType === "internal" ? "Módulo interno" : "URL externa"}{app.isActive ? "" : " · inactivo"}</span>
                </span>
              </label>
            </li>
          ))}
          {apps.length === 0 ? (
            <li>
              <Link to="/admin/programas" className="text-sm font-semibold text-amber">Crear un programa</Link>
            </li>
          ) : null}
        </ul>
        <div className="flex items-center gap-3">
          <Button type="submit" disabled={!userId}>Guardar permisos</Button>
          {saved ? <span className="text-sm text-ok">Permisos actualizados</span> : null}
        </div>
      </form>
    </div>
  );
}
