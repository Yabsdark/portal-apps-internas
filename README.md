# Portal de aplicaciones internas

Portal para una red local. Un administrador registra programas, crea usuarios y decide quién entra a cada uno. Cada persona, al iniciar sesión, ve solo sus programas. El servidor guarda la hora de inicio, la hora de fin, el tiempo en uso y las pausas por inactividad.

Hay dos formas de abrir un programa:

- **Interno:** pantalla dentro del portal (`/apps/slug`). El contador ve teclado, mouse y scroll.
- **Externo:** URL en otra pestaña. El portal muestra un dock y mantiene la sesión mientras esa vista sigue abierta.

## Carpetas

```text
client/     React, Vite, Tailwind CSS y Framer Motion
server/     Express, Prisma y SQLite
```

Cada lado tiene su propio `package.json`.

## Base de datos

SQLite en `server/data/portal.db`, con WAL. Un solo proceso de Node en la LAN no necesita otro servicio de base de datos, y el archivo se respalda copiándolo.

El esquema (usuarios, programas, permisos, sesiones, pausas y auditoría) es el mismo que usaría PostgreSQL. Para pasar a PostgreSQL más adelante: cambia el `provider` en `server/prisma/schema.prisma`, apunta `DATABASE_URL` al servidor nuevo y crea una migración. La API no cambia.

## Variables

Copia el ejemplo y edítalo:

```bash
cp server/.env.example server/.env
```

| Variable | Uso |
| --- | --- |
| `PORT` | Puerto de la API. Por defecto `4000`. |
| `DATABASE_URL` | Archivo SQLite, relativo a `server/prisma`. |
| `JWT_SECRET` | Firma de la cookie de sesión. Cámbialo. |
| `ADMIN_PASSWORD` | Clave inicial del usuario `admin`. Mínimo 8 caracteres. |
| `CLIENT_ORIGIN` | Origen del frontend, por ejemplo `http://192.168.1.10:5173`. |
| `HEARTBEAT_TIMEOUT_MS` | Si una sesión no late en este plazo, se cierra. Por defecto 2 minutos. |
| `COOKIE_SECURE` | `true` solo si el portal se sirve por HTTPS. |

En desarrollo el cliente usa `client/.env.development`:

- `VITE_IDLE_MS=15000` pausa el contador tras 15 segundos sin actividad, para poder probarlo. Sin esa variable el umbral es 5 minutos.
- `VITE_IDLE_CLOSE_MS` cierra la sesión si la pausa sigue (por defecto 30 minutos).

La cookie es `httpOnly` y `SameSite=Lax`. No se guarda el token en `localStorage`.

## Arranque en desarrollo

En una terminal:

```bash
cd server
npm install
npx prisma migrate deploy
npm run seed
npm run dev
```

En otra:

```bash
cd client
npm install
npm run dev
```

El API escucha en `0.0.0.0:4000`. Vite escucha en `0.0.0.0:5173` y reenvía `/api` al API.

Desde otra máquina de la red abre `http://IP-DE-ESTE-EQUIPO:5173`. Ajusta `CLIENT_ORIGIN` a esa misma URL.

Entra con el usuario `admin` y la clave de `ADMIN_PASSWORD`.

## Arranque en la LAN con un solo puerto

```bash
cd client && npm install && npm run build
cd ../server && npm install && npx prisma migrate deploy && npm run seed && npm start
```

Express sirve `client/dist` y la API. Abre `http://IP-DE-ESTE-EQUIPO:4000`.

## Qué hace cada rol

El administrador entra a `/admin`:

- **Programas:** alta, edición y baja. Cada programa es interno o externo.
- **Usuarios:** alta, edición, baja y restablecimiento de contraseña. La clave nueva obliga a cambiarla en el siguiente ingreso.
- **Permisos:** marcas los programas de una persona. También puedes asignártelos a ti si vas a usarlos.
- **Reportes:** usuario, programa, inicio, fin, tiempo de uso, tiempo en pausa y motivo de cierre.

Un usuario regular entra a `/` y solo ve las tarjetas permitidas.

## Tiempo de uso e inactividad

Al abrir un programa se crea una sesión. Cada 15 segundos el cliente envía un heartbeat.

- En un módulo interno, 5 minutos sin teclado, mouse ni scroll (15 segundos en desarrollo) pasan la sesión a pausa, dejan de sumar tiempo de uso y crean un registro en `idle_events`. Al volver la actividad, el contador sigue.
- Si la pausa se alarga (30 minutos por defecto), la sesión se cierra con motivo `idle_timeout`.
- Al salir de la pantalla, cerrar el dock o cerrar sesión, se guarda la hora de fin.
- Si el navegador desaparece sin avisar, el servidor cierra la sesión a los 2 minutos sin heartbeat (`heartbeat_timeout`).

## Programas externos y `tracker.js`

El portal no puede ver el mouse ni el teclado dentro de una pestaña de otro origen. El dock cuenta el tiempo como uso mientras sigue abierto. La pausa real solo se conoce si el programa externo incluye el script del portal.

La cookie de login no viaja en esas peticiones: en HTTP de una LAN, `SameSite=Lax` no se adjunta a un `fetch` desde otro origen. Por eso, al abrir la URL, el portal agrega `portalSession` y `portalToken`. Ese token solo autoriza el heartbeat y el cierre de esa sesión de uso.

En el HTML del programa externo:

```html
<script
  src="http://IP-DEL-PORTAL:5173/tracker.js"
  data-api="http://IP-DEL-PORTAL:4000"
  data-idle-ms="300000"
></script>
```

En el arranque de un solo puerto, `src` y `data-api` apuntan al mismo host, por ejemplo `http://IP:4000/tracker.js` y `data-api="http://IP:4000"`.

El script lee `portalSession` y `portalToken` de la URL, detecta inactividad y llama a los mismos endpoints.

## Logs

Morgan escribe cada petición en la consola del API:

```text
GET /api/apps/mine 200 4.132 ms - 192.168.1.20
```

Método, ruta, código de estado, tiempo de respuesta y dirección del cliente.

## Tablero

Tablero es un módulo interno: Kanban, Gantt, tareas, subtareas, etiquetas y cronómetro. Se abre en `/apps/tablero` si el usuario tiene permiso sobre la app con slug `tablero`.

Su base es otra SQLite, `server/data/tablero.db`, separada de `portal.db`. La fuente de verdad son esas tablas. Los archivos de `/home/ti/Documentos/Respaldos-Tablero` siguen existiendo como respaldo secundario (hacer o cargar respaldo desde el menú del tablero).

La primera carga copia `estado.json`:

```bash
cd server
npx prisma generate --schema prisma/tablero/schema.prisma
npx prisma db push --schema prisma/tablero/schema.prisma
npm run tablero:migrate
```

`TABLERO_DATABASE_URL` en `server/.env` apunta a ese archivo. Quien no tenga el permiso recibe 403 en `/api/tablero`. Varios navegadores de la red ven el mismo tablero: el cliente guarda los cambios y consulta el estado cada segundo y medio.

## Otra computadora, por WireGuard

El portal puede correr en una Ubuntu distinta y abrirse solo por VPN. La guía ordenada está en [`docs/README.md`](docs/README.md): requisitos, copia, instalación, Python, clientes y el primer uso. La dirección, ya conectados, es `http://10.8.0.1:4000`.

`deploy/vpn/PASOS.md` es el resumen corto de la misma VPN. Si algo no coincide, manda la carpeta `docs/`.

Ese repositorio es privado: los `.conf` traen las claves privadas de WireGuard. No lo hagas público.
