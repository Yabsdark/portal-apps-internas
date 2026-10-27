#!/usr/bin/env bash
# Corre esto en la Ubuntu que va a servir el portal. No lo corras en la laptop de preparación.
set -euo pipefail

if [[ "${EUID}" -ne 0 ]]; then
  echo "Ejecútalo con sudo en la Ubuntu destino."
  exit 1
fi

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
ENV_FILE="${ROOT}/server/.env"
SERVICE_USER="${SUDO_USER:-portal}"

if [[ ! -f "${ROOT}/deploy/vpn/servidor-ubuntu.conf" ]]; then
  echo "No está deploy/vpn/servidor-ubuntu.conf"
  exit 1
fi

if [[ ! -f "${ENV_FILE}" ]]; then
  cp "${ROOT}/deploy/ubuntu/env.portal.example" "${ENV_FILE}"
  chown "${SERVICE_USER}:${SERVICE_USER}" "${ENV_FILE}" 2>/dev/null || true
  chmod 600 "${ENV_FILE}"
  echo "Creé server/.env. Cambia JWT_SECRET y ADMIN_PASSWORD, y vuelve a correr este script."
  exit 2
fi

if grep -q "cambia-este-secreto" "${ENV_FILE}" || grep -q "cambia-esta-clave" "${ENV_FILE}"; then
  echo "server/.env todavía tiene la clave de ejemplo. Cámbiala y vuelve a correr el script."
  exit 2
fi

export DEBIAN_FRONTEND=noninteractive
apt-get update
apt-get install -y wireguard wireguard-tools ufw curl ca-certificates

if ! command -v node >/dev/null 2>&1 || ! node -e 'process.exit(Number(process.versions.node.split(".")[0]) >= 20 ? 0 : 1)'; then
  curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
  apt-get install -y nodejs
fi

install -m 600 "${ROOT}/deploy/vpn/servidor-ubuntu.conf" /etc/wireguard/wg0.conf
sysctl -w net.ipv4.ip_forward=1
grep -q '^net.ipv4.ip_forward=1' /etc/sysctl.conf || echo 'net.ipv4.ip_forward=1' >> /etc/sysctl.conf
systemctl enable --now wg-quick@wg0

ufw allow OpenSSH
ufw allow 51820/udp comment 'WireGuard'
ufw allow in on wg0 to any port 4000 proto tcp comment 'Portal'
ufw --force enable

if ! id "${SERVICE_USER}" >/dev/null 2>&1; then
  useradd --system --create-home --shell /usr/sbin/nologin portal
  SERVICE_USER=portal
fi

chown -R "${SERVICE_USER}:${SERVICE_USER}" "${ROOT}"
sudo -u "${SERVICE_USER}" npm install --prefix "${ROOT}/server"
sudo -u "${SERVICE_USER}" npm install --prefix "${ROOT}/client"
(cd "${ROOT}/server" && sudo -u "${SERVICE_USER}" npx prisma migrate deploy && sudo -u "${SERVICE_USER}" npm run seed)
(cd "${ROOT}/server" && sudo -u "${SERVICE_USER}" npx prisma db push --schema prisma/tablero/schema.prisma)
sudo -u "${SERVICE_USER}" npm run build --prefix "${ROOT}/client"

sed "s#WorkingDirectory=.*#WorkingDirectory=${ROOT}/server#; s#EnvironmentFile=.*#EnvironmentFile=${ENV_FILE}#; s#User=.*#User=${SERVICE_USER}#" \
  "${ROOT}/deploy/ubuntu/portal.service" > /etc/systemd/system/portal.service
systemctl daemon-reload
systemctl enable --now portal

echo "Listo. La IP pública es:"
curl -4 -fsS https://ifconfig.me || true
echo
echo "Pon esa IP en Endpoint de cada cliente, en el puerto 51820."
echo "Luego abre http://10.8.0.1:4000 desde una computadora conectada a la VPN."
