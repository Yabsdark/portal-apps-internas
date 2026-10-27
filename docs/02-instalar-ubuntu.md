# 02. Instalar el portal en Ubuntu

Sigue después de [copiar las carpetas](01-copiar.md). Todo este archivo es en la Ubuntu nueva.

## 1. Crea `server/.env` y cambia las claves

```bash
cd /opt/portal-apps-internas
cp deploy/ubuntu/env.portal.example server/.env
chmod 600 server/.env
```

Abre `server/.env` y cambia estas dos antes de seguir:

- `JWT_SECRET`: una frase larga, distinta de `cambia-este-secreto-por-uno-largo`.
- `ADMIN_PASSWORD`: la clave del usuario `admin`. Mínimo 8 caracteres, distinta de `cambia-esta-clave`.

Esa clave de admin solo se guarda la primera vez. Si el usuario `admin` ya existe, cambiar `ADMIN_PASSWORD` y volver a correr el seed no la actualiza. Para cambiarla después se hace desde la pantalla de usuarios, o se borra el usuario y se vuelve a sembrar.

Deja estos valores como vienen en el ejemplo de Ubuntu:

| Variable | Valor | Por qué |
| --- | --- | --- |
| `BIND_HOST` | `10.8.0.1` | El portal no se publica en internet. Solo responde por la VPN. |
| `PORT` | `4000` | Puerto del portal. |
| `CLIENT_ORIGIN` | `http://10.8.0.1:4000` | Origen permitido de la cookie. |
| `COOKIE_SECURE` | `false` | La VPN va por HTTP. |
| `DATABASE_URL` | `file:../data/portal.db` | Relativo a `server/prisma`. |
| `TABLERO_DATABASE_URL` | `file:../../data/tablero.db` | Relativo al esquema del tablero. |

Si las carpetas Python no quedaron bajo `/home/ti/Documentos`, cambia aquí cada `*_ROOT`. El detalle de Python está en el [siguiente paso](03-python.md). Puedes dejar `python3` por ahora y apuntar al `.venv` cuando exista.

## 2. Corre el instalador

```bash
cd /opt/portal-apps-internas
sudo bash deploy/ubuntu/instalar.sh
```

No lo corras en la laptop donde se preparó el repositorio.

Si `server/.env` no existe, el script copia el ejemplo y sale. Si todavía dice `cambia-este-secreto` o `cambia-esta-clave`, también sale. En los dos casos edita el archivo y vuelve a correr el mismo comando.

El script hace esto:

1. Instala WireGuard, UFW y curl.
2. Instala Node.js 22 si la Ubuntu tiene Node menor a 20, o no tiene Node.
3. Copia `deploy/vpn/servidor-ubuntu.conf` a `/etc/wireguard/wg0.conf` y enciende `wg-quick@wg0`.
4. Activa el reenvío IPv4.
5. En el muro de fuego permite OpenSSH, el UDP `51820` y el TCP `4000` solo por la interfaz `wg0`.
6. Instala las dependencias de `server/` y de `client/`.
7. Aplica las migraciones de Prisma, crea el usuario `admin` y crea la base vacía del tablero.
8. Construye el cliente.
9. Deja el servicio `portal` encendido y habilitado al arranque.

Al terminar imprime la IP pública. Anótala. Cada cliente de WireGuard la necesita en la línea `Endpoint`.

```bash
curl -4 -fsS https://ifconfig.me
```

## 3. Lo que este script no hace

- No instala los `requirements.txt` de Python.
- No copia la clave de Gemini ni la de OpenAI.
- No importa `estado.json` del tablero.
- No crea el programa Tablero en el menú.
- No abre el puerto en el módem.
- No cambia `Endpoint` en las computadoras de la oficina.

Eso sigue en [03](03-python.md), [04](04-vpn.md) y [05](05-primer-uso.md).
