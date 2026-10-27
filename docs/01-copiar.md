# 01. Copiar el portal y los programas

Haz esto en la Ubuntu nueva. En esta laptop no corras el instalador.

## 1. Entra a GitHub

El repositorio es privado: https://github.com/Yabsdark/portal-apps-internas

En la Ubuntu, con la cuenta que ya tiene acceso:

```bash
gh auth login
```

Si no tienes `gh`, instala Git y clona por SSH con una llave añadida a esa cuenta.

## 2. Clona el portal

```bash
sudo mkdir -p /opt/portal-apps-internas
sudo chown "$USER:$USER" /opt/portal-apps-internas
git clone https://github.com/Yabsdark/portal-apps-internas.git /opt/portal-apps-internas
```

Otra carpeta sirve. Anótala: el instalador usa la ruta desde la que lo corres.

## 3. Copia los programas Python

Desde la laptop, copia estas carpetas a **la misma ruta** en la Ubuntu. No copies `.venv` ni `.env`: se arman en el paso [03](03-python.md).

- `/home/ti/Documentos/90-2`
- `/home/ti/Documentos/Unificador-PDF`
- `/home/ti/Documentos/Consiliaciones`
- `/home/ti/Documentos/Vaciado-Gastos`
- `/home/ti/Documentos/DICTAMENES-ANEXO-3`
- `/home/ti/Documentos/Recalculo-Nomina`
- `/home/ti/Documentos/Respaldos-Tablero`

Sí copia, aparte, la llave de licencias del Unificador:

```text
/home/ti/Documentos/Unificador-PDF/.secrets/license_ed25519_private.pem
```

Sin ese archivo el portal no puede firmar licencias. No lo subas a GitHub ni lo pegues en un chat.

Si más adelante quieres el tablero con los datos de ahora, copia también:

```text
/home/ti/Documentos/Respaldos-Tablero/estado.json
```

Ese archivo se importa en el [primer uso](05-primer-uso.md). No es obligatorio para que el portal encienda.

## 4. Qué no se copia

- `server/.env` de esta laptop. En la Ubuntu se crea uno nuevo.
- `server/data/portal.db` y `server/data/tablero.db`. Son de esta máquina y están fuera de Git. Una instalación nueva empieza vacía, con el usuario `admin`.
- Cualquier `.env` con `GEMINI_API_KEY` u `OPENAI_API_KEY`. Esas claves se escriben a mano en la Ubuntu.
