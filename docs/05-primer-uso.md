# 05. Primer uso

Entra en `http://10.8.0.1:4000` con `admin` y la clave de `ADMIN_PASSWORD`.

El administrador cae en `/admin`, no en el tablero de tarjetas. **Mis apps** vuelve a las tarjetas. Un usuario normal entra directo a `/` y solo ve los programas que le marcaste.

## 1. Crea a las personas

En **Usuarios** da de alta a quien vaya a entrar. La clave nueva obliga a cambiarla en el siguiente ingreso. Los nombres de la VPN (`ana`, `Pilar`, `Paulette`) son los de sus archivos WireGuard. El usuario del portal lo escribes tú: el seed no los crea.

## 2. Da de alta el Tablero

El arranque crea estos programas y se los asigna a los administradores:

| Nombre | Slug | Ruta |
| --- | --- | --- |
| 90-2 | `902` | interna |
| Unificador | `unificador` | interna |
| Conciliaciones | `consiliaciones` | interna |
| Vaciado de gastos | `vaciado-gastos` | interna |
| Dictámenes anexo 3 | `dictamenes-anexo-3` | interna |
| Recálculo de nómina | `recalculo-nomina` | interna |

El Tablero no se crea solo. En **Programas** agrégalo así, o no aparece:

| Campo | Valor |
| --- | --- |
| Nombre | Tablero |
| Slug | `tablero` |
| Tipo | Interno |
| Ruta | `/apps/tablero` |

El slug tiene que ser exactamente `tablero`.

En **Permisos** marca los programas de cada persona. También puedes marcártelos a ti si vas a usarlos. Quien no tenga el permiso recibe un rechazo al abrir la ruta.

## 3. Si quieres el tablero con los datos de la laptop

En la Ubuntu, con `estado.json` ya copiado en `/home/ti/Documentos/Respaldos-Tablero/`:

```bash
cd /opt/portal-apps-internas/server
npm run tablero:migrate
sudo systemctl restart portal
```

El instalador solo hace `prisma db push` de esa base. No corre `tablero:migrate`. Sin este paso el tablero abre vacío y se llena desde la pantalla.

Al salir de la página del tablero, el navegador pide un respaldo de texto en `/home/ti/Documentos/Respaldos-Tablero`. La base que manda es `server/data/tablero.db`.

## 4. Cómo se usa cada programa

- **Interno.** Se abre dentro del portal. El contador ve teclado, mouse y scroll. A los 5 minutos sin actividad la sesión pasa a pausa. A los 30 minutos de pausa se cierra. Cada 15 segundos el navegador avisa que sigue ahí. Si el navegador desaparece, a los 2 minutos el servidor cierra la sesión.
- **90-2, conciliaciones, vaciado, dictámenes y nómina.** Subes los archivos en la pantalla y el servidor llama al Python de esa carpeta.
- **Nómina.** PDF, modo 1 a 4 y UMA. Sin `GEMINI_API_KEY` en `Recalculo-Nomina/.env` el proceso falla. La descarga es un zip.
- **Unificador.** En el portal se descarga el paquete de Linux o de Windows y se pide la licencia. Unir los PDF se hace en ese programa, ya instalado en la computadora de la persona.
- **Externo.** Si más adelante registras una URL de otro sitio, se abre en otra pestaña con un dock. La pausa real solo se conoce si esa página incluye `tracker.js`. En la Ubuntu de un solo puerto el script y la API viven en el mismo origen, por ejemplo `http://10.8.0.1:4000/tracker.js` y `data-api="http://10.8.0.1:4000"`.

## 5. Presentación

`deploy/presentacion-portal.pptx` resume para qué sirve el portal y el recorrido de una persona. Sirve para enseñarlo. No hace falta para que el servicio arranque.
