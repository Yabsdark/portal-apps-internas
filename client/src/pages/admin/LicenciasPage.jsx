import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../../api/client.js";
import { Button, ErrorText, PageHeader, fieldClass } from "../../components/ui.jsx";
import { formatDateTime } from "../../lib/format.js";

const estados = {
  pendiente: "En espera",
  activa: "Activa",
  revocada: "Revocada",
};

export function LicenciasPage() {
  const [solicitudes, setSolicitudes] = useState([]);
  const [dias, setDias] = useState({});
  const [error, setError] = useState("");
  const [aviso, setAviso] = useState("");
  const [ocupado, setOcupado] = useState("");

  async function cargar() {
    const data = await api("/api/unificador/admin/solicitudes");
    setSolicitudes(data.solicitudes || []);
  }

  useEffect(() => {
    cargar().catch((requestError) => setError(requestError.message));
  }, []);

  function diasDe(fila) {
    const valor = dias[fila.id];
    return valor === undefined || valor === "" ? 30 : Number(valor);
  }

  async function habilitar(fila) {
    setError("");
    setAviso("");
    setOcupado(fila.id);
    try {
      const data = await api("/api/unificador/admin/activar", {
        method: "POST",
        body: JSON.stringify({
          id: fila.id,
          codigo: fila.machineCode,
          nombre: fila.usuario?.displayName || fila.licensee || "Usuario",
          dias: diasDe(fila),
        }),
      });
      setAviso(`Licencia lista para ${data.solicitud.licensee}. Cópiala y pásala a esa persona.`);
      await cargar();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setOcupado("");
    }
  }

  async function revocar(fila) {
    const quien = fila.usuario?.displayName || fila.machineCode;
    if (!window.confirm(`¿Revocar la solicitud de ${quien}?`)) return;
    setError("");
    setAviso("");
    setOcupado(fila.id);
    try {
      await api("/api/unificador/admin/revocar", {
        method: "POST",
        body: JSON.stringify({ id: fila.id }),
      });
      setAviso("Solicitud revocada. Ya no se muestra el código.");
      await cargar();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setOcupado("");
    }
  }

  async function copiar(token) {
    try {
      await navigator.clipboard.writeText(token);
      setError("");
      setAviso("Código copiado. Pásalo a la persona para que lo pegue en el programa.");
    } catch {
      setAviso("");
      setError("No se pudo copiar. Selecciona el código en la tabla.");
    }
  }

  return (
    <div>
      <PageHeader
        title="Licencias"
        text="Quién pidió el Unificador, el ID de su equipo y el código que le pasas cuando lo habilitas."
      />
      <ErrorText>{error}</ErrorText>
      {aviso ? <p className="mb-4 text-sm text-mist">{aviso}</p> : null}

      <div className="overflow-auto rounded-2xl border border-line">
        <table className="w-full min-w-[980px] text-left text-sm">
          <thead className="bg-panel text-mist">
            <tr>
              <th className="px-4 py-3 font-medium">Persona</th>
              <th className="px-4 py-3 font-medium">ID del equipo</th>
              <th className="px-4 py-3 font-medium">Pedido</th>
              <th className="px-4 py-3 font-medium">Estado</th>
              <th className="px-4 py-3 font-medium">Días</th>
              <th className="px-4 py-3 font-medium">Código</th>
            </tr>
          </thead>
          <tbody>
            {solicitudes.length === 0 ? (
              <tr>
                <td className="px-4 py-6 text-mist" colSpan={6}>
                  <p>Nadie ha pedido el programa todavía.</p>
                  <Link to="/apps/unificador" className="mt-3 inline-flex items-center justify-center rounded-lg bg-amber px-4 py-2 text-sm font-semibold text-ink">
                    Abrir Unificador
                  </Link>
                </td>
              </tr>
            ) : solicitudes.map((fila) => (
              <tr key={fila.id} className="border-t border-line align-top">
                <td className="px-4 py-3">
                  <p className="font-medium">{fila.usuario?.displayName || fila.licensee || "Sin usuario"}</p>
                  <p className="text-mist">{fila.usuario?.username || "—"}</p>
                </td>
                <td className="px-4 py-3 font-mono text-xs">{fila.machineCode}</td>
                <td className="px-4 py-3 whitespace-nowrap">
                  <p>{formatDateTime(fila.createdAt)}</p>
                  {fila.issuedAt ? <p className="text-mist">Habilitada {formatDateTime(fila.issuedAt)}</p> : null}
                </td>
                <td className="px-4 py-3">{estados[fila.status] || fila.status}</td>
                <td className="px-4 py-3">
                  <input
                    className={`${fieldClass} w-24`}
                    type="number"
                    min={1}
                    max={3650}
                    value={dias[fila.id] ?? fila.days ?? 30}
                    disabled={ocupado === fila.id || fila.status === "revocada"}
                    onChange={(event) => setDias({ ...dias, [fila.id]: event.target.value })}
                  />
                </td>
                <td className="px-4 py-3">
                  {fila.token ? (
                    <textarea className={`${fieldClass} mb-2 font-mono text-xs`} readOnly rows={3} value={fila.token} />
                  ) : (
                    <p className="mb-2 text-mist">{fila.status === "revocada" ? "Código retirado" : "Todavía sin código"}</p>
                  )}
                  <div className="flex flex-wrap gap-2">
                    {fila.status !== "revocada" ? (
                      <Button disabled={ocupado === fila.id} onClick={() => habilitar(fila)}>
                        {fila.status === "activa" ? "Generar otra vez" : "Habilitar"}
                      </Button>
                    ) : null}
                    {fila.token ? <Button variant="ghost" onClick={() => copiar(fila.token)}>Copiar código</Button> : null}
                    {fila.status !== "revocada" ? (
                      <Button variant="danger" disabled={ocupado === fila.id} onClick={() => revocar(fila)}>Revocar</Button>
                    ) : null}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
