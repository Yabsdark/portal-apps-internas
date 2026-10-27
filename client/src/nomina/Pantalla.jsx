import { useState } from "react";
import { Button, ErrorText, Field, fieldClass } from "../components/ui.jsx";

const modos = [
  { value: "4", label: "Modo 4: las tres salidas" },
  { value: "1", label: "Modo 1: 70-2/4, percepciones e ISR" },
  { value: "2", label: "Modo 2: 70-2/7, SBC e IMSS" },
  { value: "3", label: "Modo 3: 70-2/8, percepciones e ISR" },
];

export function PantallaNomina() {
  const [pdfs, setPdfs] = useState([]);
  const [opcion, setOpcion] = useState("4");
  const [uma, setUma] = useState("108.57");
  const [error, setError] = useState("");
  const [fase, setFase] = useState("");
  const [ocupado, setOcupado] = useState(false);

  function enviar(event) {
    event.preventDefault();
    setError("");
    if (!pdfs.length) {
      setError("Sube al menos un PDF");
      return;
    }

    const body = new FormData();
    body.append("opcion", opcion);
    body.append("uma", uma);
    for (const pdf of pdfs) body.append("pdfs", pdf);

    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/nomina/procesar");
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
        enlace.download = "nomina.zip";
        enlace.click();
        URL.revokeObjectURL(url);
        return;
      }
      try {
        const texto = await xhr.response.text();
        const data = JSON.parse(texto);
        setError(data.error || "No se pudo recalcular la nómina");
      } catch {
        setError("No se pudo recalcular la nómina");
      }
    };

    setOcupado(true);
    setFase("Marcando los PDF y armando el Excel…");
    xhr.send(body);
  }

  return (
    <form onSubmit={enviar} className="mt-8 space-y-5">
      <p className="text-sm leading-6 text-mist">
        Sube los PDF de nómina. El portal los marca, arma el Excel del modo que elijas y descarga un zip con todo.
      </p>
      <Field label="PDF de nómina">
        <input
          className={fieldClass}
          type="file"
          accept="application/pdf,.pdf"
          multiple
          disabled={ocupado}
          onChange={(event) => setPdfs(Array.from(event.target.files || []))}
        />
      </Field>
      <Field label="Modo">
        <select className={fieldClass} value={opcion} disabled={ocupado} onChange={(event) => setOpcion(event.target.value)}>
          {modos.map((modo) => <option key={modo.value} value={modo.value}>{modo.label}</option>)}
        </select>
      </Field>
      <Field label="UMA">
        <input className={fieldClass} inputMode="decimal" value={uma} disabled={ocupado} onChange={(event) => setUma(event.target.value)} />
      </Field>
      <Button type="submit" disabled={ocupado}>Recalcular</Button>
      {fase ? <p className="text-sm text-mist">{fase}</p> : null}
      <ErrorText>{error}</ErrorText>
    </form>
  );
}
