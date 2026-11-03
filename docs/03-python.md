# 03. Entornos de Python

El portal en Node ya puede estar encendido. Cada programa de oficina sigue siendo un proyecto Python aparte. En la Ubuntu instala las herramientas y un entorno por carpeta.

```bash
sudo apt install -y python3 python3-venv python3-pip
```

Cuando termines los entornos, apunta `server/.env` al Python de cada uno y reinicia:

```bash
sudo systemctl restart portal
```

Sustituye `python3` por la ruta `.venv/bin/python` de esa carpeta. Si dejas la palabra `python3`, el servicio usa el Python del sistema y no verá las librerías del entorno.

Nómina es la excepción del código: si `PYTHON_NOMINA` no está definida, busca sola `Recalculo-Nomina/.venv/bin/python`. En el ejemplo de Ubuntu la variable sí está definida como `python3`, así que hay que cambiarla igual que las demás.

## 90-2

No tiene `requirements.txt`. El servicio importa `openpyxl` y PyMuPDF (`fitz` / `pymupdf`).

```bash
cd /home/ti/Documentos/90-2/90-2-main
python3 -m venv .venv
.venv/bin/pip install -U pip
.venv/bin/pip install openpyxl pymupdf
```

En `server/.env`:

```text
PYTHON_902=/home/ti/Documentos/90-2/90-2-main/.venv/bin/python
NOVENTA_902_ROOT=/home/ti/Documentos/90-2/90-2-main
```

## Unificador

La pantalla del portal descarga el paquete de `server/downloads/` y pide licencias. Firmar una licencia usa `generate_license.py` y la librería `cryptography`. El `requirements.txt` del proyecto es para la aplicación de escritorio: incluye `pywin32` y no hace falta instalarlo entero en esta Ubuntu.

```bash
cd /home/ti/Documentos/Unificador-PDF
python3 -m venv .venv
.venv/bin/pip install -U pip
.venv/bin/pip install cryptography
```

Comprueba que exista `.secrets/license_ed25519_private.pem`.

```text
PYTHON_UNIFICADOR=/home/ti/Documentos/Unificador-PDF/.venv/bin/python
UNIFICADOR_ROOT=/home/ti/Documentos/Unificador-PDF
```

Los paquetes que la gente descarga ya están en el repositorio:

- `server/downloads/UnificadorPDF-linux.tar.gz`
- `server/downloads/UnificadorPDF-windows.zip`

La pantalla web no une PDF. Unir, carpetas y anexos se hacen en el programa de escritorio. El portal entrega el instalador y la licencia.

## Conciliaciones

```bash
cd /home/ti/Documentos/Consiliaciones
python3 -m venv .venv
.venv/bin/pip install -U pip
.venv/bin/pip install -r requirements.txt
```

Crea `.env` en esa carpeta, no en el portal:

```text
OPENAI_API_KEY=la-clave-de-esa-cuenta
OPENAI_MODEL=gpt-4.1-mini
```

```text
PYTHON_CONSILIACIONES=/home/ti/Documentos/Consiliaciones/.venv/bin/python
CONSILACIONES_ROOT=/home/ti/Documentos/Consiliaciones
```

`CONSILACIONES_ROOT` se escribe así, sin la segunda `i`.

## Vaciado de gastos

```bash
cd /home/ti/Documentos/Vaciado-Gastos
python3 -m venv .venv
.venv/bin/pip install -U pip
.venv/bin/pip install -r requirements.txt
```

```text
PYTHON_VACIADO=/home/ti/Documentos/Vaciado-Gastos/.venv/bin/python
VACIADO_ROOT=/home/ti/Documentos/Vaciado-Gastos
```

## Dictámenes anexo 3

```bash
cd /home/ti/Documentos/DICTAMENES-ANEXO-3
python3 -m venv .venv
.venv/bin/pip install -U pip
.venv/bin/pip install -r requirements.txt
```

```text
PYTHON_DICTAMENES=/home/ti/Documentos/DICTAMENES-ANEXO-3/.venv/bin/python
DICTAMENES_ROOT=/home/ti/Documentos/DICTAMENES-ANEXO-3
```

## Recálculo de nómina

```bash
cd /home/ti/Documentos/Recalculo-Nomina
python3 -m venv .venv
.venv/bin/pip install -U pip
.venv/bin/pip install -r requirements.txt
```

Copia `.env.example` a `.env` en esa carpeta y escribe la clave:

```text
GEMINI_API_KEY=la-clave-de-gemini
```

Esa clave no va en `server/.env` ni en GitHub. El modo por defecto del formulario es 4 y la UMA por defecto es `108.57`. El resultado se descarga como zip. Cada PDF puede pesar hasta 25 MB, con un tope de 40 PDF.

```text
PYTHON_NOMINA=/home/ti/Documentos/Recalculo-Nomina/.venv/bin/python
NOMINA_ROOT=/home/ti/Documentos/Recalculo-Nomina
```

## 90-1 eTool SAT

```bash
cd /home/ti/Documentos/90-Etolsaat
python3 -m venv .venv
.venv/bin/pip install -U pip
.venv/bin/pip install -r requirements.txt
```

La carpeta tiene que traer `main.py`, `src/` y `plantilla/plantilla_90.xlsx`. El portal sube el Excel de eTool SAT y descarga el papel 90-1. La hoja por defecto es `Detalle Declaraciones`. Cada Excel puede pesar hasta 40 MB.

```text
PYTHON_ETOLSAAT=/home/ti/Documentos/90-Etolsaat/.venv/bin/python
ETOLSAAT_ROOT=/home/ti/Documentos/90-Etolsaat
```

Reinicia el servicio después de guardar `server/.env`:

```bash
sudo systemctl restart portal
```
