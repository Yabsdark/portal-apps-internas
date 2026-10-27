import { useState } from "react";
import { Button, ErrorText, Field, fieldClass } from "../components/ui.jsx";

function dinero(valor) {
  return Number(valor || 0).toLocaleString("es-MX", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function descargar(blob, nombre) {
  const url = URL.createObjectURL(blob);
  const enlace = document.createElement("a");
  enlace.href = url;
  enlace.download = nombre || "anexo3.xlsx";
  enlace.click();
  URL.revokeObjectURL(url);
}

function nombreDe(disposition, fallback) {
  const marca = /filename="([^"]+)"/.exec(disposition || "");
  return marca?.[1] || fallback;
}

async function leerError(blob) {
  try {
    const data = JSON.parse(await blob.text());
    return data.error || "No se pudo procesar el Excel";
  } catch {
    return "No se pudo procesar el Excel";
  }
}

export function PantallaDictamenes() {
  const [excel, setExcel] = useState(null);
  const [hojas, setHojas] = useState([]);
  const [hoja, setHoja] = useState("Hoja1");
  const [hojaSalida, setHojaSalida] = useState("Hoja3");
  const [columnaConcepto, setColumnaConcepto] = useState("F");
  const [columnaNumero, setColumnaNumero] = useState("B");
  const [columnaSalida, setColumnaSalida] = useState("C");
  const [filaInicio, setFilaInicio] = useState("1");
  const [filaFin, setFilaFin] = useState("200");
  const [trabajo, setTrabajo] = useState("");
  const [pendientes, setPendientes] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [eleccion, setEleccion] = useState({});
  const [error, setError] = useState("");
  const [aviso, setAviso] = useState("");
  const [fase, setFase] = useState("");
  const [ocupado, setOcupado] = useState(false);

  function limpiarClasificacion() {
    setTrabajo("");
    setPendientes([]);
    setCategorias([]);
    setEleccion({});
  }

  async function alElegir(event) {
    const archivo = event.target.files?.[0] || null;
    setExcel(archivo);
    setHojas([]);
    setError("");
    setAviso("");
    limpiarClasificacion();
    if (!archivo) return;

    const body = new FormData();
    body.append("excel", archivo);
    setOcupado(true);
    setFase("Leyendo hojas…");
    try {
      const response = await fetch("/api/dictamenes/hojas", {
        method: "POST",
        body,
        credentials: "include",
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "No se pudieron leer las hojas");
      const lista = data.hojas || [];
      setHojas(lista);
      const entrada = lista.includes("Hoja1") ? "Hoja1" : (lista[0] || "");
      setHoja(entrada);
      setHojaSalida(lista.includes("Hoja3") ? "Hoja3" : entrada);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setOcupado(false);
      setFase("");
    }
  }

  function procesar(event) {
    event.preventDefault();
    setError("");
    setAviso("");
    limpiarClasificacion();
    if (!excel) {
      setError("Sube un Excel");
      return;
    }
    if (!hoja || !hojaSalida) {
      setError("Elige la hoja de entrada y la de salida");
      return;
    }

    const body = new FormData();
    body.append("excel", excel);
    body.append("hoja", hoja);
    body.append("hojaSalida", hojaSalida);
    body.append("columnaConcepto", columnaConcepto);
    body.append("columnaNumero", columnaNumero);
    body.append("columnaSalida", columnaSalida);
    body.append("filaInicio", filaInicio);
    body.append("filaFin", filaFin);

    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/dictamenes/procesar");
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
      const tipo = xhr.getResponseHeader("Content-Type") || "";
      if (xhr.status < 200 || xhr.status >= 300) {
        setError(await leerError(xhr.response));
        return;
      }
      if (tipo.includes("application/json")) {
        const data = JSON.parse(await xhr.response.text());
        const inicial = {};
        for (const item of data.noMatch || []) inicial[item.texto] = data.categorias?.[0] || "";
        setTrabajo(data.trabajo || "");
        setPendientes(data.noMatch || []);
        setCategorias(data.categorias || []);
        setEleccion(inicial);
        return;
      }
      const avisoHeader = xhr.getResponseHeader("X-Dictamenes-Aviso");
      if (avisoHeader) setAviso(decodeURIComponent(avisoHeader));
      descargar(xhr.response, nombreDe(xhr.getResponseHeader("Content-Disposition"), "anexo3.xlsx"));
    };

    setOcupado(true);
    setFase("Sumando conceptos…");
    xhr.send(body);
  }

  async function aplicar(event) {
    event.preventDefault();
    setError("");
    const clasificados = pendientes.map((item) => ({
      concepto: item.texto,
      categoria: eleccion[item.texto] || "",
    }));
    if (clasificados.some((item) => !item.categoria)) {
      setError("Elige una categoría para cada concepto");
      return;
    }

    setOcupado(true);
    setFase("Clasificando…");
    try {
      const response = await fetch("/api/dictamenes/clasificar", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ trabajo, clasificados }),
      });
      const blob = await response.blob();
      if (!response.ok) {
        setError(await leerError(blob));
        return;
      }
      descargar(blob, nombreDe(response.headers.get("Content-Disposition"), "anexo3.xlsx"));
      limpiarClasificacion();
    } catch {
      setError("No se pudo clasificar");
    } finally {
      setOcupado(false);
      setFase("");
    }
  }

  if (trabajo) {
    return (
      <form onSubmit={aplicar} className="mt-8 space-y-5">
        <p className="text-sm leading-6 text-mist">
          Estos conceptos no están en el catálogo del Anexo 3. Elige en qué categoría OTROS se anotan.
        </p>
        <div className="overflow-x-auto rounded-2xl border border-line">
          <table className="w-full min-w-[36rem] text-left text-sm">
            <thead className="bg-ink/60 text-mist">
              <tr>
                <th className="px-4 py-3 font-medium">Concepto</th>
                <th className="px-4 py-3 font-medium">Total</th>
                <th className="px-4 py-3 font-medium">Clasificar como</th>
              </tr>
            </thead>
            <tbody>
              {pendientes.map((item) => (
                <tr key={item.texto} className="border-t border-line">
                  <td className="px-4 py-3 text-foam">{item.texto}</td>
                  <td className="px-4 py-3 whitespace-nowrap text-foam">{dinero(item.total)}</td>
                  <td className="px-4 py-3">
                    <select
                      className={fieldClass}
                      value={eleccion[item.texto] || ""}
                      disabled={ocupado}
                      onChange={(event) => setEleccion((actual) => ({ ...actual, [item.texto]: event.target.value }))}
                    >
                      {categorias.map((categoria) => (
                        <option key={categoria} value={categoria}>{categoria}</option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="submit" disabled={ocupado}>Aplicar y descargar</Button>
          <Button type="button" variant="ghost" disabled={ocupado} onClick={limpiarClasificacion}>Volver</Button>
        </div>
        {fase ? <p className="text-sm text-mist">{fase}</p> : null}
        <ErrorText>{error}</ErrorText>
      </form>
    );
  }

  return (
    <form onSubmit={procesar} className="mt-8 space-y-5">
      <p className="text-sm leading-6 text-mist">
        Sube el Excel del Anexo 3. El programa suma el importe de cada concepto que coincide con el catálogo del SAT y lo escribe en la hoja de salida. Si algo no coincide, podrás clasificarlo antes de descargar.
      </p>
      <Field label="Excel">
        <input
          className={fieldClass}
          type="file"
          accept=".xlsx,.xlsm,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
          disabled={ocupado}
          onChange={alElegir}
        />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Hoja de entrada">
          <select className={fieldClass} value={hoja} disabled={ocupado || !hojas.length} onChange={(event) => setHoja(event.target.value)}>
            {hojas.map((nombre) => <option key={nombre} value={nombre}>{nombre}</option>)}
          </select>
        </Field>
        <Field label="Hoja de salida">
          <select className={fieldClass} value={hojaSalida} disabled={ocupado || !hojas.length} onChange={(event) => setHojaSalida(event.target.value)}>
            {hojas.map((nombre) => <option key={`salida-${nombre}`} value={nombre}>{nombre}</option>)}
          </select>
        </Field>
        <Field label="Columna de concepto">
          <input className={fieldClass} value={columnaConcepto} disabled={ocupado} onChange={(event) => setColumnaConcepto(event.target.value.toUpperCase())} />
        </Field>
        <Field label="Columna de importe">
          <input className={fieldClass} value={columnaNumero} disabled={ocupado} onChange={(event) => setColumnaNumero(event.target.value.toUpperCase())} />
        </Field>
        <Field label="Columna de salida">
          <input className={fieldClass} value={columnaSalida} disabled={ocupado} onChange={(event) => setColumnaSalida(event.target.value.toUpperCase())} />
        </Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Fila inicial">
            <input className={fieldClass} inputMode="numeric" value={filaInicio} disabled={ocupado} onChange={(event) => setFilaInicio(event.target.value)} />
          </Field>
          <Field label="Fila final">
            <input className={fieldClass} inputMode="numeric" value={filaFin} disabled={ocupado} onChange={(event) => setFilaFin(event.target.value)} />
          </Field>
        </div>
      </div>
      <Button type="submit" disabled={ocupado || !excel}>Procesar</Button>
      {fase ? <p className="text-sm text-mist">{fase}</p> : null}
      {aviso ? <p className="text-sm text-amber">{aviso}</p> : null}
      <ErrorText>{error}</ErrorText>
    </form>
  );
}
