import { useState } from "react";
import { Button, ErrorText, Field, fieldClass } from "../components/ui.jsx";

function nombreDe(disposition) {
  const marca = /filename="([^"]+)"/.exec(disposition || "");
  return marca?.[1] || "30_Came_cruce.xlsx";
}

export function PantallaPrograma30() {
  const [sumarias, setSumarias] = useState(null);
  const [septiembre, setSeptiembre] = useState(null);
  const [empresa, setEmpresa] = useState(null);
  const [error, setError] = useState("");
  const [fase, setFase] = useState("");
  const [ocupado, setOcupado] = useState(false);

  function enviar(event) {
    event.preventDefault();
    setError("");
    if (!sumarias || !septiembre || !empresa) {
      setError("Sube las tres balanzas");
      return;
    }

    const body = new FormData();
    body.append("sumarias", sumarias);
    body.append("septiembre", septiembre);
    body.append("empresa", empresa);

    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/programa30/cruzar");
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
        setError(data.error || "No se pudo cruzar las balanzas");
      } catch {
        setError("No se pudo cruzar las balanzas");
      }
    };

    setOcupado(true);
    setFase("Cruzando las tres balanzas…");
    xhr.send(body);
  }

  return (
    <form onSubmit={enviar} className="mt-8 space-y-5">
      <p className="text-sm leading-6 text-mist">
        Cruza las sumarias CAME, la balanza al 30 de septiembre y la balanza final de la empresa. El Excel deja las cuentas ordenadas y marca en rojo las que no están en las tres.
      </p>
      <Field label="1. Sumarias CAME">
        <input className={fieldClass} type="file" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" disabled={ocupado} onChange={(event) => setSumarias(event.target.files?.[0] || null)} />
      </Field>
      <Field label="2. Balanza al 30 de septiembre">
        <input className={fieldClass} type="file" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" disabled={ocupado} onChange={(event) => setSeptiembre(event.target.files?.[0] || null)} />
      </Field>
      <Field label="3. Balanza final de la empresa">
        <input className={fieldClass} type="file" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" disabled={ocupado} onChange={(event) => setEmpresa(event.target.files?.[0] || null)} />
      </Field>
      <p className="text-sm text-mist">
        Si las tres partes vienen en el mismo libro, sube ese archivo en las tres casillas. Se leen las hojas 1 Parte, 2 Parte y 3 Parte.
      </p>
      <Button type="submit" disabled={ocupado}>Generar Excel</Button>
      {fase ? <p className="text-sm text-mist">{fase}</p> : null}
      <ErrorText>{error}</ErrorText>
    </form>
  );
}
