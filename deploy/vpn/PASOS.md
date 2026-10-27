# Portal en otra Ubuntu, por WireGuard

La guía completa, en orden, está en [`docs/README.md`](../../docs/README.md). Este archivo es el resumen de la VPN. Si un paso de aquí no alcanza (Python, Tablero, claves), sigue esa carpeta.

Esta laptop solo dejó los archivos listos. La VPN y el portal se encienden en la Ubuntu nueva. Desde las otras computadoras se entra a `http://10.8.0.1:4000` después de conectar su archivo.

El repositorio es privado. Estos `.conf` traen claves privadas. Si el repositorio se hace público, hay que generar claves nuevas.

## Nombres

| Archivo | Quién lo usa | Dirección en la VPN |
| --- | --- | --- |
| `servidor-ubuntu.conf` | La Ubuntu que corre el portal | `10.8.0.1` |
| `cliente-admin.conf` | Computadora del administrador | `10.8.0.2` |
| `cliente-ana.conf` | Computadora de Ana | `10.8.0.3` |
| `cliente-pilar.conf` | Computadora de Pilar | `10.8.0.4` |
| `cliente-paulette.conf` | Computadora de Paulette | `10.8.0.5` |

Cada cliente solo manda por la VPN el tráfico hacia `10.8.0.0/24`. El internet de esa computadora sigue por su red normal.

## 1. En el módem

Abre el puerto UDP `51820` y mándalo a la IP local de la Ubuntu. Sin eso, las computadoras de afuera no encuentran el servidor.

## 2. En la Ubuntu

Copia el repositorio, por ejemplo a `/opt/portal-apps-internas`. Entra a GitHub con la cuenta que ya tiene acceso al repositorio privado.

Copia también estas carpetas de la laptop, a la misma ruta, sin sus `.venv` ni sus `.env`:

- `/home/ti/Documentos/90-2`
- `/home/ti/Documentos/Unificador-PDF`
- `/home/ti/Documentos/Consiliaciones`
- `/home/ti/Documentos/Vaciado-Gastos`
- `/home/ti/Documentos/DICTAMENES-ANEXO-3`
- `/home/ti/Documentos/Recalculo-Nomina`
- `/home/ti/Documentos/Respaldos-Tablero`

En la Ubuntu crea `server/.env` a partir de `deploy/ubuntu/env.portal.example`. Cambia `JWT_SECRET` y `ADMIN_PASSWORD`. La clave de Gemini de nómina se queda en el `.env` de Recalculo-Nomina, en esa máquina, y no se sube a GitHub.

Instala y arranca:

```bash
cd /opt/portal-apps-internas
sudo bash deploy/ubuntu/instalar.sh
```

El script instala WireGuard y Node, copia `servidor-ubuntu.conf` a `/etc/wireguard/wg0.conf`, abre SSH y el UDP `51820`, deja el puerto `4000` solo por la VPN, construye el portal y lo deja como servicio `portal`.

Mira la IP pública y anótala:

```bash
curl -4 -fsS https://ifconfig.me
```

## 3. En cada computadora de la oficina

En Ubuntu:

```bash
sudo apt install wireguard
```

Abre el `.conf` de esa persona y cambia esta línea por la IP pública de la Ubuntu:

```text
Endpoint = cambia-ip.invalid:51820
```

Queda, por ejemplo, `Endpoint = 201.150.10.20:51820`.

Conéctalo:

```bash
sudo cp cliente-ana.conf /etc/wireguard/wg0.conf
sudo systemctl enable --now wg-quick@wg0
```

Usa el archivo de esa persona, no el de otra. En Windows se importa el mismo `.conf` en la app oficial de WireGuard y se pulsa Activar.

Abre el navegador en `http://10.8.0.1:4000`. Entra con `admin` y la clave que pusiste en `ADMIN_PASSWORD`.

## 4. Comprobar

En la Ubuntu:

```bash
sudo wg show
systemctl status portal
```

En un cliente conectado, `ping 10.8.0.1` debe responder y el navegador debe abrir el portal. Si el ping falla, revisa el reenvío UDP `51820` y que `Endpoint` tenga la IP pública correcta.
