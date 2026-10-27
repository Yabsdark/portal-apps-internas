import { useEffect, useState } from "react";
import { api } from "../api/client.js";
import { Button, ErrorText, Field, fieldClass } from "../components/ui.jsx";

export function Formulario902() {
  const [estados, setEstados] = useState([]);
  const [estado, setEstado] = useState("");
  const [tasa, setTasa] = useState("3");
  const [archivos, setArchivos] = useState([]);
  const [avance, setAvance] = useState(null);
  const [fase, setFase] = useState("");
  const [error, setError] = useState("");
  const [ocupado, setOcupado] = useState(false);

  useEffect(() => {
    api("/api/902/estados")
      .then((data) => {
        const lista = data.estados || [];
        setEstados(lista);
        setEstado(lista[0] || "");
      })
      .catch((requestError) => setError(requestError.message));
  }, []);

  function enviar(event) {
    event.preventDefault();
    setError("");
    if (!estado) {
      setError("Elige un estado");
      return;
    }
    if (!archivos.length) {
      setError("Sube al menos un PDF");
      return;
    }

    const body = new FormData();
    body.append("estado", estado);
    body.append("tasa", tasa);
    for (const archivo of archivos) body.append("pdfs", archivo);

    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/902/procesar");
    xhr.withCredentials = true;
    xhr.responseType = "blob";
    xhr.upload.onprogress = (progress) => {
      if (!progress.lengthComputable) return;
      setAvance(Math.round((progress.loaded / progress.total) * 100));
    };
    xhr.upload.onload = () => {
      setFase("Generando el Excel…");
      setAvance(100);
    };
    xhr.onerror = () => {
      setOcupado(false);
      setAvance(null);
      setFase("");
      setError("No se pudo enviar la solicitud");
    };
    xhr.onload = async () => {
      setOcupado(false);
      setAvance(null);
      setFase("");
      if (xhr.status >= 200 && xhr.status < 300) {
        const url = URL.createObjectURL(xhr.response);
        const enlace = document.createElement("a");
        enlace.href = url;
        enlace.download = "plantilla_90_2.xlsx";
        enlace.click();
        URL.revokeObjectURL(url);
        return;
      }
      try {
        const texto = await xhr.response.text();
        const data = JSON.parse(texto);
        setError(data.error || "No se pudo generar el Excel");
      } catch {
        setError("No se pudo generar el Excel");
      }
    };

    setOcupado(true);
    setFase("Subiendo PDF…");
    setAvance(0);
    xhr.send(body);
  }

  return (
    <form onSubmit={enviar} className="mt-8 space-y-5">
      <Field label="Estado">
        <select
          className={fieldClass}
          value={estado}
          disabled={ocupado || estados.length === 0}
          onChange={(event) => setEstado(event.target.value)}
        >
          {estados.map((nombre) => (
            <option key={nombre} value={nombre}>{nombre}</option>
          ))}
        </select>
      </Field>
      <Field label="PDF">
        <input
          className={fieldClass}
          type="file"
          accept="application/pdf,.pdf"
          multiple
          disabled={ocupado}
          onChange={(event) => setArchivos(Array.from(event.target.files || []))}
        />
      </Field>
      <Field label="Tasa %">
        <input
          className={fieldClass}
          inputMode="decimal"
          value={tasa}
          disabled={ocupado}
          onChange={(event) => setTasa(event.target.value)}
        />
      </Field>
      <ErrorText>{error}</ErrorText>
      {ocupado ? (
        <div className="space-y-2">
          <p className="text-sm text-mist">{fase}{avance === null ? "" : ` ${avance}%`}</p>
          <div className="h-2 overflow-hidden rounded-full bg-ink">
            <div className="h-full bg-amber transition-all" style={{ width: `${avance || 0}%` }} />
          </div>
        </div>
      ) : null}
      <Button type="submit" disabled={ocupado}>
        {ocupado ? "Procesando…" : "Generar Excel"}
      </Button>
    </form>
  );
}
