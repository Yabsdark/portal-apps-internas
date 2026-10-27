import { useState } from "react";
import { Button, ErrorText, Field, fieldClass } from "../components/ui.jsx";

export function PantallaVaciado() {
  const [xmls, setXmls] = useState([]);
  const [error, setError] = useState("");
  const [fase, setFase] = useState("");
  const [ocupado, setOcupado] = useState(false);

  function enviar(event) {
    event.preventDefault();
    setError("");
    if (!xmls.length) {
      setError("Sube al menos un XML");
      return;
    }

    const body = new FormData();
    for (const xml of xmls) body.append("xmls", xml);

    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/vaciado/vaciar");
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
        enlace.download = "vaciado_cfdi.xlsx";
        enlace.click();
        URL.revokeObjectURL(url);
        return;
      }
      try {
        const texto = await xhr.response.text();
        const data = JSON.parse(texto);
        setError(data.error || "No se pudo vaciar los XML");
      } catch {
        setError("No se pudo vaciar los XML");
      }
    };

    setOcupado(true);
    setFase("Vaciando XML…");
    xhr.send(body);
  }

  return (
    <form onSubmit={enviar} className="mt-8 space-y-5">
      <p className="text-sm leading-6 text-mist">
        Sube uno o varios XML de CFDI. El Excel trae resumen, conceptos, traslados, retenciones y una hoja por tipo: ingreso, egreso, traslado, nómina y pago.
      </p>
      <Field label="XML de CFDI">
        <input
          className={fieldClass}
          type="file"
          accept=".xml,text/xml,application/xml"
          multiple
          disabled={ocupado}
          onChange={(event) => setXmls(Array.from(event.target.files || []))}
        />
      </Field>
      <Button type="submit" disabled={ocupado}>Vaciar</Button>
      {fase ? <p className="text-sm text-mist">{fase}</p> : null}
      <ErrorText>{error}</ErrorText>
    </form>
  );
}
