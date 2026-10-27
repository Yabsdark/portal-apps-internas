# 04. VPN en cada computadora

El servidor ya quedó con WireGuard si corriste el instalador. Falta el módem y el archivo de cada persona.

La VPN solo lleva el tráfico hacia `10.8.0.0/24`. El internet de cada computadora sigue por su red de siempre.

## Archivos

Están en `deploy/vpn/`. Cada persona usa solo el suyo.

| Archivo | Quién | Dirección |
| --- | --- | --- |
| `servidor-ubuntu.conf` | La Ubuntu del portal. El instalador ya lo copió a `/etc/wireguard/wg0.conf`. | `10.8.0.1` |
| `cliente-admin.conf` | Computadora del administrador | `10.8.0.2` |
| `cliente-ana.conf` | Computadora de Ana | `10.8.0.3` |
| `cliente-pilar.conf` | Computadora de Pilar | `10.8.0.4` |
| `cliente-paulette.conf` | Computadora de Paulette | `10.8.0.5` |

## 1. En el módem

Reenvía el UDP `51820` a la IP local de la Ubuntu (la de la red de la casa o de la oficina, no la `10.8.0.1`).

## 2. Pon la IP pública en cada cliente

En el `.conf` de esa persona cambia la línea de ejemplo:

```text
Endpoint = cambia-ip.invalid:51820
```

por la IP que imprimió el instalador, por ejemplo:

```text
Endpoint = 201.150.10.20:51820
```

El puerto sigue siendo `51820`. No cambies las claves ni la dirección `10.8.0.x` de ese archivo.

## 3. Ubuntu

```bash
sudo apt install wireguard
sudo cp cliente-ana.conf /etc/wireguard/wg0.conf
sudo chmod 600 /etc/wireguard/wg0.conf
sudo systemctl enable --now wg-quick@wg0
```

Usa el archivo de esa persona. El ejemplo de arriba es el de Ana.

## 4. Windows

1. Instala la aplicación oficial de WireGuard.
2. Importa el `.conf` de esa persona, ya con el `Endpoint` corregido.
3. Pulsa Activar.

## 5. Abre el portal

Con el túnel activo:

```text
http://10.8.0.1:4000
```

Entra con el usuario `admin` y la clave que escribiste en `ADMIN_PASSWORD`.

Si más adelante agregas otra computadora, hay que crear otro par de claves, otra dirección libre (`10.8.0.6` en adelante) y un bloque `[Peer]` nuevo en el servidor. No reutilices el `.conf` de alguien más: dos equipos con la misma dirección se pisan.
