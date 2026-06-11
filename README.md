# Monitor ONPE Segunda Vuelta

Dashboard responsive para consultar mas rapido los resultados oficiales de la segunda vuelta ONPE.

## Que muestra

- Porcentaje, votos, foto y partido de cada candidato.
- Diferencia actual de votos y puntos porcentuales.
- Mapa real del Peru por region, pintado por ganador: naranja Keiko, verde JP.
- Actas contabilizadas, para envio al JEE y pendientes.
- Voto exterior con avance de actas, ganador, diferencia y barras por candidato.
- Votos nulos/blancos y regiones mas ajustadas.
- Tema claro/oscuro.
- Boton de actualizar sin recargar la pagina, con skeleton durante el refresh.

## Capturas de referencia

Capturas tomadas el 10/06/2026 por la noche (America/Bogota), con datos ONPE actualizados alrededor de las 8:00 p. m. Quedan versionadas para documentar como se veia la app mientras el sitio oficial seguia disponible.

### Escritorio oscuro - resumen y candidatos

![Vista escritorio del monitor ONPE con resumen y candidatos](docs/screenshots/onpe-desktop-01-overview.png)

### Escritorio oscuro - mapa y voto exterior

![Vista escritorio del monitor ONPE con mapa del Peru y voto exterior](docs/screenshots/onpe-desktop-02-map.png)

### Escritorio oscuro - regiones y votos especiales

![Vista escritorio del monitor ONPE con regiones ajustadas y votos especiales](docs/screenshots/onpe-desktop-03-details.png)

### Escritorio claro - resumen y candidatos

![Vista escritorio clara del monitor ONPE con resumen y candidatos](docs/screenshots/onpe-light-01-overview.png)

### Escritorio claro - mapa y voto exterior

![Vista escritorio clara del monitor ONPE con mapa del Peru y voto exterior](docs/screenshots/onpe-light-02-map.png)

### Movil

![Vista movil del monitor ONPE](docs/screenshots/onpe-mobile.png)

## Stack

- Frontend: React + Vite.
- Backend: Node.js + Express.
- Datos: endpoints publicos de lectura de ONPE.
- Mapa: GeoJSON oficial de ONPE guardado en `public/data/peruLow.json`.
- Deploy: Render Web Service con `render.yaml`.

## Desarrollo local

Instala dependencias:

```powershell
npm install
```

Levanta frontend y backend juntos:

```powershell
npm run dev
```

Esto inicia:

- API: `http://127.0.0.1:3001`
- Vite: normalmente `http://127.0.0.1:5173`

Si `5173` esta ocupado, Vite puede abrir `5174` u otro puerto. Es normal.

## Tunneling / Forward antes de desplegar

El backend acepta CORS para origenes de desarrollo:

- `localhost`
- `127.0.0.1`
- `*.devtunnels.ms`
- `*.ngrok-free.app`
- `*.ngrok.app`
- `*.trycloudflare.com`

Si solo tunelas Vite, abre el URL del tunel que apunte al puerto Vite.

Si tambien tunelas la API, apunta Vite a esa URL:

```powershell
$env:VITE_API_URL="https://tu-api.devtunnels.ms"
npm run dev
```

Para permitir dominios temporales adicionales:

```powershell
$env:CORS_ORIGINS="https://mi-tunel.example.com"
npm run dev
```

Puedes pasar varios separados por coma:

```powershell
$env:CORS_ORIGINS="https://a.example.com,https://b.example.com"
npm run dev
```

## Produccion local

```powershell
npm run build
npm start
```

En produccion Express sirve `dist/` y expone `/api/results` en el mismo origen.

## Render

El proyecto incluye `render.yaml`.

Render usara:

- Build command: `npm ci && npm run build`
- Start command: `npm start`
- Plan: free
- Runtime: node

## Endpoints locales

- `GET /api/results`: devuelve el resumen normalizado para el dashboard.

El backend usa cache corto (`CACHE_TTL_MS`, default `15000`) para no golpear ONPE en exceso.

## Notas

- Si aparece un error CORS despues de cambiar puertos o tuneles, reinicia `npm run dev`.
- Si un proceso viejo queda usando `3001`, cierralo antes de volver a correr `npm run dev`.
- Los datos cambian en vivo segun ONPE; los numeros de capturas antiguas pueden variar.
