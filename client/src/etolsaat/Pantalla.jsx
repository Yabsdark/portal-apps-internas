import { useState } from "react";
import { Button, ErrorText, Field, fieldClass } from "../components/ui.jsx";

function nombreDe(disposition) {
  const marca = /filename="([^"]+)"/.exec(disposition || "");
  return marca?.[1] || "90-1.xlsx";
}

export function PantallaEtolsaat() {
  const [excel, setExcel] = useState(null);
  const [hoja, setHoja] = useState("Detalle Declaraciones");
  const [error, setError] = useState("");
  const [fase, setFase] = useState("");
  const [ocupado, setOcupado] = useState(false);

  function enviar(event) {
    event.preventDefault();
    setError("");
    if (!excel) {
      setError("Sube el Excel de eTool SAT");
      return;
    }

    const body = new FormData();
    body.append("excel", excel);
    body.append("hoja", hoja.trim() || "Detalle Declaraciones");

    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/etolsaat/procesar");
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
        enlace.download = nombreDe(xhr.getResponseHeader("Content-Disposition"));
        enlace.click();
        URL.revokeObjectURL(url);
        return;
      }
      try {
        const texto = await xhr.response.text();
        const data = JSON.parse(texto);
        setError(data.error || "No se pudo generar el papel 90-1");
      } catch {
        setError("No se pudo generar el papel 90-1");
      }
    };

    setOcupado(true);
    setFase("Armando el papel de trabajo…");
    xhr.send(body);
  }

  return (
    <form onSubmit={enviar} className="mt-8 space-y-5">
      <p className="text-sm leading-6 text-mist">
        Sube el Excel de eTool SAT. El archivo que se descarga trae las hojas 90-1, 90-1_2 ISR DyP y 90-1_3 IVA DyP.
      </p>
      <Field label="Excel de eTool SAT">
        <input
          className={fieldClass}
          type="file"
          accept=".xlsx,.xlsm,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
          disabled={ocupado}
          onChange={(event) => setExcel(event.target.files?.[0] || null)}
        />
      </Field>
      <Field label="Hoja">
        <input
          className={fieldClass}
          value={hoja}
          disabled={ocupado}
          onChange={(event) => setHoja(event.target.value)}
        />
      </Field>
      <Button type="submit" disabled={ocupado}>Generar 90-1</Button>
      {fase ? <p className="text-sm text-mist">{fase}</p> : null}
      <ErrorText>{error}</ErrorText>
    </form>
  );
}
