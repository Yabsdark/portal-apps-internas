import { useEffect, useState } from "react";
import { api } from "../../api/client.js";
import { Button, ErrorText, Field, PageHeader, fieldClass } from "../../components/ui.jsx";
import { slugify } from "../../lib/format.js";

const emptyForm = {
  name: "",
  slug: "",
  description: "",
  icon: "",
  launchType: "internal",
  externalUrl: "",
  isActive: true,
};

export function AppsPage() {
  const [apps, setApps] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [slugTouched, setSlugTouched] = useState(false);
  const [error, setError] = useState("");

  async function load() {
    const data = await api("/api/apps");
    setApps(data.apps);
  }

  useEffect(() => {
    load().catch((requestError) => setError(requestError.message));
  }, []);

  function updateName(name) {
    setForm((current) => ({
      ...current,
      name,
      slug: slugTouched ? current.slug : slugify(name),
    }));
  }

  function startEdit(app) {
    setEditingId(app.id);
    setSlugTouched(true);
    setForm({
      name: app.name,
      slug: app.slug,
      description: app.description || "",
      icon: app.icon || "",
      launchType: app.launchType,
      externalUrl: app.externalUrl || "",
      isActive: app.isActive,
    });
  }

  async function onSubmit(event) {
    event.preventDefault();
    setError("");
    const payload = {
      ...form,
      externalUrl: form.launchType === "external" ? form.externalUrl : "",
    };
    try {
      if (editingId) {
        await api(`/api/apps/${editingId}`, { method: "PATCH", body: JSON.stringify(payload) });
      } else {
        await api("/api/apps", { method: "POST", body: JSON.stringify(payload) });
      }
      setForm(emptyForm);
      setEditingId(null);
      setSlugTouched(false);
      await load();
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  async function onDelete(app) {
    if (!window.confirm(`¿Eliminar ${app.name}? También se borran sus permisos y sesiones.`)) return;
    setError("");
    try {
      await api(`/api/apps/${app.id}`, { method: "DELETE" });
      await load();
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  return (
    <div>
      <PageHeader
        title="Programas"
        text="Registra módulos internos del portal o la URL de un programa que vive en otro servidor de la red."
      />
      <ErrorText>{error}</ErrorText>
      <form onSubmit={onSubmit} className="mt-4 grid gap-3 rounded-2xl border border-line bg-panel p-4 md:grid-cols-2">
        <Field label="Nombre">
          <input id="programa-nombre" className={fieldClass} value={form.name} onChange={(event) => updateName(event.target.value)} required />
        </Field>
        <Field label="Slug">
          <input className={fieldClass} value={form.slug} onChange={(event) => { setSlugTouched(true); setForm({ ...form, slug: event.target.value }); }} required />
        </Field>
        <Field label="Descripción">
          <input className={fieldClass} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} />
        </Field>
        <Field label="Siglas">
          <input className={fieldClass} maxLength={4} value={form.icon} onChange={(event) => setForm({ ...form, icon: event.target.value })} />
        </Field>
        <Field label="Apertura">
          <select className={fieldClass} value={form.launchType} onChange={(event) => setForm({ ...form, launchType: event.target.value })}>
            <option value="internal">Módulo interno</option>
            <option value="external">URL externa</option>
          </select>
        </Field>
        {form.launchType === "external" ? (
          <Field label="URL">
            <input className={fieldClass} type="url" placeholder="http://192.168.1.20:8080" value={form.externalUrl} onChange={(event) => setForm({ ...form, externalUrl: event.target.value })} required />
          </Field>
        ) : <div />}
        <label className="flex items-center gap-2 text-sm text-mist">
          <input type="checkbox" checked={form.isActive} onChange={(event) => setForm({ ...form, isActive: event.target.checked })} />
          Activo
        </label>
        <div className="flex gap-2 md:col-span-2">
          <Button type="submit">{editingId ? "Guardar programa" : "Crear programa"}</Button>
          {editingId ? <Button variant="ghost" onClick={() => { setEditingId(null); setForm(emptyForm); setSlugTouched(false); }}>Cancelar</Button> : null}
        </div>
      </form>

      <ul className="mt-6 divide-y divide-line overflow-hidden rounded-2xl border border-line">
        {apps.map((app) => (
          <li key={app.id} className="flex flex-wrap items-center justify-between gap-3 bg-panel/40 px-4 py-3">
            <div>
              <p className="font-semibold">{app.name}</p>
              <p className="text-sm text-mist">
                {app.launchType === "internal" ? app.routePath : app.externalUrl}
                {app.isActive ? "" : " · inactivo"}
              </p>
            </div>
            <div className="flex gap-2">
              <Button variant="ghost" onClick={() => startEdit(app)}>Editar</Button>
              <Button variant="danger" onClick={() => onDelete(app)}>Eliminar</Button>
            </div>
          </li>
        ))}
        {apps.length === 0 ? (
          <li className="px-4 py-8">
            <button type="button" className="text-sm font-semibold text-amber" onClick={() => document.getElementById("programa-nombre")?.focus()}>
              Aún no hay programas. Crear el primero.
            </button>
          </li>
        ) : null}
      </ul>
    </div>
  );
}
