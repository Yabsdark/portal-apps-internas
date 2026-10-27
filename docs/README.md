# Cómo dejar el portal en la otra Ubuntu

Esta carpeta es la guía para instalar el portal en la computadora Ubuntu que lo va a servir, y para entrar desde las demás por WireGuard.

Haz los archivos en este orden:

1. [Requisitos](requisitos.md). Qué hay que tener antes de tocar el instalador.
2. [01. Copiar el portal y los programas](01-copiar.md).
3. [02. Instalar el portal en Ubuntu](02-instalar-ubuntu.md).
4. [03. Entornos de Python](03-python.md).
5. [04. VPN en cada computadora](04-vpn.md).
6. [05. Primer uso](05-primer-uso.md).
7. [06. Comprobar y respaldar](06-comprobar.md).

Cuando una persona ya está conectada a la VPN, el portal se abre en:

```text
http://10.8.0.1:4000
```

## Qué no se hace en esta laptop

`deploy/ubuntu/instalar.sh` se corre solo en la Ubuntu nueva. Aquí no se enciende WireGuard ni el servicio `portal`.

## El repositorio se queda privado

Los archivos `deploy/vpn/*.conf` traen las claves privadas de WireGuard. Si el repositorio se hace público, hay que generar claves nuevas y sustituir los `.conf`. No subas `server/.env`, las bases SQLite ni las claves de Gemini u OpenAI.

## Otras piezas que ya están en el repositorio

| Dónde | Para qué |
| --- | --- |
| `deploy/vpn/` | Archivos de WireGuard, uno por persona. |
| `deploy/vpn/PASOS.md` | El mismo recorrido, más corto. Si algo no coincide, manda esta carpeta `docs/`. |
| `deploy/ubuntu/instalar.sh` | Instala Node, WireGuard, el muro de fuego y el servicio. |
| `deploy/ubuntu/env.portal.example` | Plantilla de `server/.env` para la Ubuntu. |
| `deploy/ubuntu/portal.service` | Servicio de systemd. El instalador lo copia y rellena las rutas. |
| `deploy/presentacion-portal.pptx` | Presentación del portal: para qué sirve y cómo se usa. |
| `server/downloads/` | Paquetes del Unificador para Linux y Windows. Ya van en el repositorio. |
