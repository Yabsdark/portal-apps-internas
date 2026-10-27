import { useEffect, useState } from "react";
import { api } from "../api/client.js";
import { Button, ErrorText, Field, fieldClass } from "../components/ui.jsx";

export function PantallaUnificador() {
  const [codigo, setCodigo] = useState("");
  const [paquetes, setPaquetes] = useState({ windows: false, linux: false });
  const [solicitudes, setSolicitudes] = useState([]);
  const [error, setError] = useState("");
  const [aviso, setAviso] = useState("");
  const [ocupado, setOcupado] = useState(false);

  async function cargar() {
    const data = await api("/api/unificador/mi-licencia");
    setPaquetes({ windows: Boolean(data.windows), linux: Boolean(data.linux) });
    setSolicitudes(data.solicitudes || []);
  }

  useEffect(() => {
    cargar().catch((requestError) => setError(requestError.message));
  }, []);

  async function pedir(event) {
    event.preventDefault();
    setError("");
    setAviso("");
    setOcupado(true);
    try {
      const data = await api("/api/unificador/solicitar", {
        method: "POST",
        body: JSON.stringify({ codigo }),
      });
      setAviso(data.solicitud?.status === "activa"
        ? "Esa licencia ya estaba activa. Cópiala en el programa."
        : "Código enviado. El administrador te activa la licencia y aparecerá aquí.");
      setCodigo("");
      await cargar();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setOcupado(false);
    }
  }

  async function copiar(token) {
    try {
      await navigator.clipboard.writeText(token);
      setAviso("Licencia copiada.");
    } catch {
      setError("No se pudo copiar. Selecciona el texto de la licencia.");
    }
  }

  return (
    <div className="mt-8 space-y-6">
      <p className="text-sm leading-6 text-mist">
        Elige el sistema de tu computadora. En Windows 11 descarga el instalador, descomprímelo y abre instalar.bat: ese paso baja Python y las librerías solo. En Ubuntu y Zorin es el paquete de Linux.
        Al abrirlo, copia el ID del equipo de la pantalla de activación y pégalo aquí para que el administrador genere la licencia.
      </p>
      <div className="grid gap-3 sm:grid-cols-2">
        <Paquete
          titulo="Windows 11"
          detalle="Instalador para Windows 11"
          listo={paquetes.windows}
          href="/api/unificador/descarga?sistema=windows"
        />
        <Paquete
          titulo="Linux"
          detalle="Ubuntu y Zorin"
          listo={paquetes.linux}
          href="/api/unificador/descarga?sistema=linux"
        />
      </div>
      <form onSubmit={pedir} className="space-y-4">
        <Field label="ID del equipo">
          <input
            className={fieldClass}
            value={codigo}
            disabled={ocupado}
            placeholder="AD71-F994-F6EB-8A1C-4751"
            onChange={(event) => setCodigo(event.target.value)}
          />
        </Field>
        <Button type="submit" disabled={ocupado || !codigo.trim()}>Enviar código</Button>
      </form>
      <ErrorText>{error}</ErrorText>
      {aviso ? <p className="text-sm text-mist">{aviso}</p> : null}
      <ul className="space-y-3">
        {solicitudes.map((fila) => (
          <li key={fila.id} className="rounded-2xl border border-line p-4 text-sm">
            <p className="font-medium">{fila.machineCode}</p>
            <p className="mt-1 text-mist">{estadoSolicitud(fila)}</p>
            {fila.token ? (
              <div className="mt-3 space-y-2">
                <textarea className={fieldClass} readOnly rows={4} value={fila.token} />
                <Button variant="ghost" onClick={() => copiar(fila.token)}>Copiar licencia</Button>
              </div>
            ) : null}
          </li>
        ))}
      </ul>
    </div>
  );
}

function estadoSolicitud(fila) {
  if (fila.status === "activa") return `Licencia de ${fila.licensee}, ${fila.days} días`;
  if (fila.status === "revocada") return "El administrador revocó esta solicitud";
  return "En espera del administrador";
}

function Paquete({ titulo, detalle, listo, href }) {
  return (
    <div className="rounded-2xl border border-line p-4">
      <p className="font-medium">{titulo}</p>
      <p className="mt-1 text-sm text-mist">{detalle}</p>
      {listo ? (
        <a className="mt-4 inline-flex" href={href}>
          <Button type="button">Descargar</Button>
        </a>
      ) : (
        <p className="mt-4 text-sm text-amber">Todavía no está publicado en el servidor.</p>
      )}
    </div>
  );
}
