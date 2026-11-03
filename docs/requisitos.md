# Requisitos

Revisa esta lista antes de instalar. El script de Ubuntu cubre Node, WireGuard y el portal. No instala Python de los programas ni abre el módem.

## En la Ubuntu que sirve el portal

- Ubuntu con acceso a internet el día de la instalación.
- Un usuario con `sudo`. El instalador usa ese usuario para el servicio. Si corres el script sin usuario de sudo, crea un usuario de sistema llamado `portal`.
- Git, para clonar el repositorio privado.
- Cuenta de GitHub con acceso a `Yabsdark/portal-apps-internas`. Sin eso el clon falla.
- Espacio para el portal y para las carpetas de Python (ver abajo).
- El instalador, si hace falta, pone Node.js 22. Hace falta Node 20 o mayor.
- Python 3, `python3-venv` y `python3-pip`. El instalador del portal no los pone. Van en [03. Entornos de Python](03-python.md).
- Puerto UDP `51820` libre para WireGuard.
- El portal escucha en `10.8.0.1:4000`, solo por la VPN. No lo publiques en la IP de internet.

## En el módem de esa oficina

Reenvía el UDP `51820` a la IP local de la Ubuntu. Sin ese reenvío, las computadoras de fuera no encuentran el servidor. El instalador no entra al módem.

## En cada computadora que va a entrar

- Ubuntu: el paquete `wireguard`.
- Windows: la aplicación oficial de WireGuard.
- El archivo `.conf` de esa persona, no el de otra.
- Navegador. La dirección es `http://10.8.0.1:4000` después de conectar la VPN.

## Carpetas de Python que viven fuera del repositorio

El portal las arranca en la misma ruta que en esta laptop. Cópialas a la Ubuntu **sin** `.venv` y **sin** `.env`. Esas dos cosas se crean otra vez allá.

| Carpeta en la laptop | Variable en `server/.env` | Qué pide Python |
| --- | --- | --- |
| `/home/ti/Documentos/90-2` | `NOVENTA_902_ROOT` apunta a `.../90-2/90-2-main` | No trae `requirements.txt`. Hacen falta `openpyxl` y `pymupdf`. |
| `/home/ti/Documentos/Unificador-PDF` | `UNIFICADOR_ROOT` | En el servidor solo hace falta `cryptography`, para firmar licencias. El `requirements.txt` completo es de la app de escritorio e incluye `pywin32`, que no instala en Ubuntu. |
| `/home/ti/Documentos/Consiliaciones` | `CONSILACIONES_ROOT` | `requirements.txt`: pandas, openpyxl, python-dotenv, openai, pypdf. La clave va en su propio `.env`. |
| `/home/ti/Documentos/Vaciado-Gastos` | `VACIADO_ROOT` | `requirements.txt`: lxml, openpyxl. |
| `/home/ti/Documentos/DICTAMENES-ANEXO-3` | `DICTAMENES_ROOT` | `requirements.txt`: openpyxl. |
| `/home/ti/Documentos/Recalculo-Nomina` | `NOMINA_ROOT` | `requirements.txt`: flet, pymupdf, pandas, openpyxl, xlsxwriter, numpy, google-genai, python-dotenv. La clave de Gemini va en su `.env`. |
| `/home/ti/Documentos/90-Etolsaat` | `ETOLSAAT_ROOT` | `requirements.txt`: openpyxl. La plantilla va en `plantilla/plantilla_90.xlsx`. |
| `/home/ti/Documentos/Respaldos-Tablero` | No es una variable. El tablero la usa al hacer o cargar un respaldo. | Ninguno. |

El nombre `CONSILACIONES_ROOT` va así, sin la segunda `i`. El código y el ejemplo usan esa misma grafía. No la corrijas solo en un lado.

Si en la Ubuntu el usuario no es `ti`, puedes crear igual la ruta `/home/ti/Documentos/...` o cambiar cada `*_ROOT` en `server/.env` a la ruta real. Las dos tienen que coincidir.

## Claves que no van a GitHub

| Dónde se escribe | Nombre | Para qué |
| --- | --- | --- |
| `server/.env` en la Ubuntu | `JWT_SECRET` | Firma la cookie de sesión. Una frase larga, distinta a la del ejemplo. |
| `server/.env` en la Ubuntu | `ADMIN_PASSWORD` | Clave del usuario `admin`. Mínimo 8 caracteres. Solo se aplica la primera vez que corre el seed. |
| `Recalculo-Nomina/.env` | `GEMINI_API_KEY` | El recálculo de nómina llama a Gemini. Sin esta clave el programa responde que falta. |
| `Consiliaciones/.env` | `OPENAI_API_KEY` | Las conciliaciones llaman a OpenAI. El modelo por defecto es `gpt-4.1-mini` (`OPENAI_MODEL`). |
| `Unificador-PDF/.secrets/license_ed25519_private.pem` | archivo, no variable | Firma las licencias del Unificador. Cópialo a mano. No lo subas. |

`COOKIE_SECURE` se queda en `false`: el portal va por HTTP dentro de la VPN.

## Lo que el repositorio ya trae

- Código del portal (`client/` y `server/`).
- Los siete archivos de WireGuard en `deploy/vpn/`.
- Los instaladores del Unificador en `server/downloads/UnificadorPDF-linux.tar.gz` y `UnificadorPDF-windows.zip`.

## Lo que una instalación nueva no trae sola

- El programa **Tablero**. El arranque crea 90-2, Unificador, Conciliaciones, Vaciado, Dictámenes y Recálculo de nómina. El Tablero hay que darlo de alta en el administrador con el slug `tablero`. El detalle está en [05. Primer uso](05-primer-uso.md).
- Los usuarios `ana`, `Pilar` y `Paulette`. El seed solo crea `admin`.
- El historial del tablero. Hace falta copiar `estado.json` y correr `npm run tablero:migrate`. El instalador solo crea la base vacía.
- Los entornos `.venv` de cada programa Python.
