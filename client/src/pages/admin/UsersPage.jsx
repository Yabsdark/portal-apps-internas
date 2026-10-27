import { useEffect, useState } from "react";
import { api } from "../../api/client.js";
import { Button, ErrorText, Field, PageHeader, fieldClass } from "../../components/ui.jsx";
import { useAuth } from "../../context/AuthContext.jsx";

const emptyForm = { username: "", displayName: "", password: "", role: "user" };

export function UsersPage() {
  const { user: me } = useAuth();
  const [users, setUsers] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editing, setEditing] = useState(null);
  const [resetFor, setResetFor] = useState(null);
  const [nextPassword, setNextPassword] = useState("");
  const [error, setError] = useState("");

  async function load() {
    const data = await api("/api/users");
    setUsers(data.users);
  }

  useEffect(() => {
    load().catch((requestError) => setError(requestError.message));
  }, []);

  async function onCreate(event) {
    event.preventDefault();
    setError("");
    try {
      await api("/api/users", { method: "POST", body: JSON.stringify(form) });
      setForm(emptyForm);
      await load();
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  async function onSave(event) {
    event.preventDefault();
    setError("");
    try {
      await api(`/api/users/${editing.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          username: editing.username,
          displayName: editing.displayName,
          role: editing.role,
          isActive: editing.isActive,
        }),
      });
      setEditing(null);
      await load();
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  async function onReset(event) {
    event.preventDefault();
    setError("");
    try {
      await api(`/api/users/${resetFor.id}/reset-password`, {
        method: "POST",
        body: JSON.stringify({ password: nextPassword }),
      });
      setResetFor(null);
      setNextPassword("");
      await load();
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  async function onDelete(user) {
    if (!window.confirm(`¿Eliminar a ${user.displayName}?`)) return;
    setError("");
    try {
      await api(`/api/users/${user.id}`, { method: "DELETE" });
      await load();
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  return (
    <div>
      <PageHeader
        title="Usuarios"
        text="Crea cuentas, cambia el rol y restablece contraseñas. La persona deberá elegir una clave nueva al entrar."
      />
      <ErrorText>{error}</ErrorText>

      <form onSubmit={onCreate} className="mt-4 grid gap-3 rounded-2xl border border-line bg-panel p-4 md:grid-cols-4">
        <Field label="Usuario">
          <input className={fieldClass} value={form.username} onChange={(event) => setForm({ ...form, username: event.target.value })} required />
        </Field>
        <Field label="Nombre">
          <input className={fieldClass} value={form.displayName} onChange={(event) => setForm({ ...form, displayName: event.target.value })} required />
        </Field>
        <Field label="Contraseña temporal">
          <input className={fieldClass} type="password" minLength={8} value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} required />
        </Field>
        <Field label="Rol">
          <select className={fieldClass} value={form.role} onChange={(event) => setForm({ ...form, role: event.target.value })}>
            <option value="user">Usuario</option>
            <option value="admin">Administrador</option>
          </select>
        </Field>
        <div className="md:col-span-4">
          <Button type="submit">Crear usuario</Button>
        </div>
      </form>

      <div className="mt-6 overflow-auto rounded-2xl border border-line">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead className="bg-panel text-mist">
            <tr>
              <th className="px-4 py-3 font-medium">Nombre</th>
              <th className="px-4 py-3 font-medium">Usuario</th>
              <th className="px-4 py-3 font-medium">Rol</th>
              <th className="px-4 py-3 font-medium">Estado</th>
              <th className="px-4 py-3 font-medium">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {users.map((user) => (
              <tr key={user.id} className="border-t border-line">
                <td className="px-4 py-3">{user.displayName}</td>
                <td className="px-4 py-3">{user.username}</td>
                <td className="px-4 py-3">{user.role === "admin" ? "Administrador" : "Usuario"}</td>
                <td className="px-4 py-3">
                  {user.isActive ? "Activo" : "Inactivo"}
                  {user.mustChangePassword ? " · cambia clave" : ""}
                </td>
                <td className="px-4 py-3">
                  <div className="flex gap-2">
                    <Button variant="ghost" onClick={() => setEditing(user)}>Editar</Button>
                    <Button variant="ghost" onClick={() => setResetFor(user)}>Clave</Button>
                    {user.id !== me.id ? <Button variant="danger" onClick={() => onDelete(user)}>Eliminar</Button> : null}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {editing ? (
        <form onSubmit={onSave} className="mt-4 grid gap-3 rounded-2xl border border-line bg-panel p-4 md:grid-cols-4">
          <Field label="Usuario">
            <input className={fieldClass} value={editing.username} onChange={(event) => setEditing({ ...editing, username: event.target.value })} />
          </Field>
          <Field label="Nombre">
            <input className={fieldClass} value={editing.displayName} onChange={(event) => setEditing({ ...editing, displayName: event.target.value })} />
          </Field>
          <Field label="Rol">
            <select className={fieldClass} value={editing.role} onChange={(event) => setEditing({ ...editing, role: event.target.value })}>
              <option value="user">Usuario</option>
              <option value="admin">Administrador</option>
            </select>
          </Field>
          <Field label="Estado">
            <select className={fieldClass} value={String(editing.isActive)} onChange={(event) => setEditing({ ...editing, isActive: event.target.value === "true" })}>
              <option value="true">Activo</option>
              <option value="false">Inactivo</option>
            </select>
          </Field>
          <div className="flex gap-2 md:col-span-4">
            <Button type="submit">Guardar cambios</Button>
            <Button variant="ghost" onClick={() => setEditing(null)}>Cancelar</Button>
          </div>
        </form>
      ) : null}

      {resetFor ? (
        <form onSubmit={onReset} className="mt-4 flex flex-wrap items-end gap-3 rounded-2xl border border-line bg-panel p-4">
          <Field label={`Nueva clave para ${resetFor.displayName}`}>
            <input className={fieldClass} type="password" minLength={8} value={nextPassword} onChange={(event) => setNextPassword(event.target.value)} required />
          </Field>
          <Button type="submit">Restablecer</Button>
          <Button variant="ghost" onClick={() => setResetFor(null)}>Cancelar</Button>
        </form>
      ) : null}
    </div>
  );
}
