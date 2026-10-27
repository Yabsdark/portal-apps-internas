import { useState } from "react";
import { Button, ErrorText, Field, fieldClass } from "../components/ui.jsx";

export function PantallaConsiliaciones() {
  const [banco, setBanco] = useState(null);
  const [empresa, setEmpresa] = useState(null);
  const [pdfs, setPdfs] = useState([]);
  const [error, setError] = useState("");
  const [fase, setFase] = useState("");
  const [ocupado, setOcupado] = useState(false);

  function enviar(event) {
    event.preventDefault();
    setError("");
    if (!banco) {
      setError("Sube el estado de cuenta del banco");
      return;
    }
    if (!empresa && !pdfs.length) {
      setError("Sube las facturas en Excel o CSV, o los PDF");
      return;
    }

    const body = new FormData();
    body.append("banco", banco);
    if (empresa) body.append("empresa", empresa);
    for (const pdf of pdfs) body.append("pdfs", pdf);

    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/consiliaciones/conciliar");
    xhr.withCredentials = true;
    xhr.responseType = "blob";
    xhr.onerror = () => {
      setOcupado(false);
      setFase("");
      setError("No se pudo enviar la solicitud");
    };
    xhr.onload = async () => {
      setOcupado(false);
      setFase("");
      if (xhr.status >= 200 && xhr.status < 300) {
        const url = URL.createObjectURL(xhr.response);
        const enlace = document.createElement("a");
        enlace.href = url;
        enlace.download = "conciliacion.xlsx";
        enlace.click();
        URL.revokeObjectURL(url);
        return;
      }
      try {
        const texto = await xhr.response.text();
        const data = JSON.parse(texto);
        setError(data.error || "No se pudo conciliar");
      } catch {
        setError("No se pudo conciliar");
      }
    };

    setOcupado(true);
    setFase("Conciliando…");
    xhr.send(body);
  }

  return (
    <form onSubmit={enviar} className="mt-8 space-y-5">
      <p className="text-sm leading-6 text-mist">
        El banco necesita las columnas fecha, monto, descripcion y referencia.
        Las facturas en tabla necesitan fecha, monto, concepto, cliente_id y folio.
        Si subes PDF, se leen solos; con una clave de OpenAI en el servidor se usa la IA.
      </p>
      <Field label="Estado de cuenta del banco">
        <input
          className={fieldClass}
          type="file"
          accept=".csv,.xlsx,.xls,text/csv,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
          disabled={ocupado}
          onChange={(event) => setBanco(event.target.files?.[0] || null)}
        />
      </Field>
      <Field label="Facturas en Excel o CSV">
        <input
          className={fieldClass}
          type="file"
          accept=".csv,.xlsx,.xls,text/csv,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
          disabled={ocupado}
          onChange={(event) => setEmpresa(event.target.files?.[0] || null)}
        />
      </Field>
      <Field label="O facturas en PDF">
        <input
          className={fieldClass}
          type="file"
          accept="application/pdf,.pdf"
          multiple
          disabled={ocupado}
          onChange={(event) => setPdfs(Array.from(event.target.files || []))}
        />
      </Field>
      <Button type="submit" disabled={ocupado}>Conciliar</Button>
      {fase ? <p className="text-sm text-mist">{fase}</p> : null}
      <ErrorText>{error}</ErrorText>
    </form>
  );
}
