# 06. Comprobar y respaldar

## En la Ubuntu

```bash
sudo wg show
systemctl status portal --no-pager
```

`wg show` debe listar la interfaz `wg0` y, cuando alguien está conectado, a ese par. `portal` debe estar activo.

Los logs del servicio:

```bash
journalctl -u portal -n 80 --no-pager
```

## En una computadora ya conectada

```bash
ping -c 3 10.8.0.1
```

Luego abre `http://10.8.0.1:4000` e inicia sesión.

Si el ping no responde:

1. El módem reenvía el UDP `51820` a la IP local de la Ubuntu.
2. `Endpoint` del cliente es la IP pública actual, puerto `51820`.
3. En el cliente está activo el túnel de esa persona.
4. El muro de la Ubuntu permite el UDP `51820`. El instalador ya agrega esa regla.

Si el ping responde y el navegador no abre el portal:

```bash
systemctl status portal --no-pager
ss -ltnp | grep 4000
```

El proceso tiene que escuchar en `10.8.0.1:4000`. Si `BIND_HOST` volvió a `0.0.0.0`, el portal también quedaría en la red local de la Ubuntu. Déjalo en `10.8.0.1` para que solo entre quien está en la VPN. Después de editar `server/.env`:

```bash
sudo systemctl restart portal
```

## Un solo proceso

SQLite con WAL aguanta un proceso de Node. No arranques a mano otro `npm start` al lado del servicio `portal`.

## Respaldo

Copia estos dos archivos con el servicio detenido, o en un momento en que nadie esté escribiendo:

- `server/data/portal.db` (usuarios, permisos, sesiones)
- `server/data/tablero.db` (el tablero)

No los subas a GitHub. Están ignorados. Los archivos de texto en `/home/ti/Documentos/Respaldos-Tablero` son el respaldo secundario del tablero, el del menú **Hacer respaldo** y **Cargar respaldo**.

Para apagar y copiar:

```bash
sudo systemctl stop portal
cp /opt/portal-apps-internas/server/data/portal.db /ruta/de/respaldo/
cp /opt/portal-apps-internas/server/data/tablero.db /ruta/de/respaldo/
sudo systemctl start portal
```

Ajusta la ruta si no clonaste en `/opt/portal-apps-internas`. Con WAL también pueden aparecer `*.db-wal` y `*.db-shm`. Parar el servicio antes de copiar los deja integrados en el `.db`.

## Actualizar el código después

En la Ubuntu:

```bash
cd /opt/portal-apps-internas
git pull
sudo bash deploy/ubuntu/instalar.sh
```

Volver a correr el instalador reinstala dependencias, aplica migraciones y reconstruye el cliente. No pisa `server/.env` si ya existe y ya no trae las frases de ejemplo. No vuelve a instalar los entornos Python: si un programa Python cambió de librerías, repite el `pip install -r requirements.txt` de [03](03-python.md) y reinicia `portal`.

## Desarrollo en esta laptop

Eso es aparte de la Ubuntu. Dos terminales, sin VPN:

```bash
cd server
cp .env.example .env
npm install
npx prisma migrate deploy
npm run seed
npm run dev
```

```bash
cd client
npm install
npm run dev
```

El API queda en el puerto `4000` y Vite en el `5173`. En desarrollo, `client/.env.development` baja la pausa por inactividad a 15 segundos para poder probarla. En la Ubuntu esa pausa es de 5 minutos, porque ahí no se usa esa variable de Vite: el cliente ya va construido.
