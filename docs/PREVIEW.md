# Preview público por PR (MEJ-022)

> Estado: proveedor decidido (Vercel). Falta crear el proyecto y definir la URL de la API de staging.

El preview permite abrir el cliente web de una rama o Pull Request en una URL pública antes de
fusionar. No reemplaza la pila de producción: es una vista de revisión con datos demo.

## Decisión: Vercel para el cliente

Se usará **Vercel** con un proyecto independiente cuyo directorio raíz sea `client/`.

### Por qué Vercel

- El repositorio ya incluye `vercel.json` para la landing, así que el proveedor y su configuración
  son conocidos.
- Integración nativa con GitHub: cada Pull Request crea un **Preview Deployment** con URL propia,
  sin un workflow adicional.
- Detecta Vite, ejecuta `npm run build` y publica `dist/`.
- Las reescrituras permiten enviar `/api/*` a la API de staging sin CORS y manteniendo las cookies
  de sesión en el mismo origen del preview.
- Variables de entorno separadas para Preview y Production.

### Por qué se descartó Cloudflare Pages (para este caso)

Cloudflare Pages también puede publicar el cliente y sus previews por rama, pero:

- Añade un proveedor nuevo sin una ventaja funcional frente a Vercel para este repositorio.
- La API se conectaría con `_redirects` o Pages Functions, con las mismas limitaciones de abajo.
- Los términos de uso y los límites de cada plan deben revisarse antes de decidir; Vercel ya está
  integrado y es el camino con menos configuración.

Si más adelante se prefiere Cloudflare por costo o por estar ya en su ecosistema, el cambio solo
afecta al hosting del cliente: la API y el modelo de datos no cambian. Hoy se descarta para no
sumar un proveedor nuevo.

## Lo que ningún hosting estático puede hacer

Vercel y Cloudflare Pages publican archivos estáticos y funciones edge. **No ejecutan Express ni
MariaDB**. Por eso el preview necesita una API de staging separada:

```text
Pull Request
   │
   ▼
Vercel Preview (client/dist)
   │  /api/*  (rewrite same-origin)
   ▼
API de staging (Express + MariaDB, Docker)
```

La API de staging debe ser una instancia propia, con datos demo y secretos distintos a producción.
**Nunca** se apunta un preview a la base de producción.

## Requisitos de la API de staging

- URL pública con HTTPS, por ejemplo `https://staging-api.example.com`.
- `docker-compose.prod.yml` o un servicio equivalente con MariaDB y migraciones al día.
- Datos demo (`npm run seed:demo`) y un usuario administrador de prueba.
- `API_DOCS_ENABLED=0` y `NODE_ENV=production`.
- `CORS_ORIGINS` vacío si el preview usa rewrite same-origin.
- Secretos propios: `JWT_SECRET`, contraseñas de base y `METRICS_TOKEN` no se comparten con
  producción.
- La cookie de refresco no define `Domain`, así que el rewrite la mantiene en el dominio del
  preview. No se necesita cambiar el código del cliente.

## Configuración de Vercel

1. Crear un proyecto con **Root Directory** `client`. Es un proyecto distinto del que publica la
   landing: el `vercel.json` de la raíz no se aplica aquí.
2. Framework preset: **Vite**. Build: `npm run build`. Output: `dist`.
3. Añadir `client/vercel.json` cuando exista la URL de staging:

```json
{
  "$schema": "https://openapi.vercel.sh/vercel.json",
  "rewrites": [
    {
      "source": "/api/(.*)",
      "destination": "https://staging-api.example.com/api/$1"
    },
    {
      "source": "/(.*)",
      "destination": "/index.html"
    }
  ],
  "headers": [
    {
      "source": "/(.*)",
      "headers": [{ "key": "X-Robots-Tag", "value": "noindex, nofollow" }]
    }
  ]
}
```

La primera regla conserva el mismo origen para las cookies y evita configurar CORS. La segunda
sirve `index.html` en las rutas del cliente (React Router). Vercel evalúa las reescrituras en
orden y aplica la primera que coincide, por eso `/api/*` va antes del catch-all.

4. Definir las variables de Preview que necesite el cliente. Hoy el cliente usa `/api` relativo, así
   que no requiere una variable de API; el rewrite hace el trabajo.
5. Abrir un Pull Request y comprobar la URL de preview: login, listado de productos, un movimiento y
   la renovación de sesión.

### Protección del preview

Los previews pueden contener datos demo, pero siguen siendo una aplicación accesible. Antes de
publicar la URL:

- Activar **Deployment Protection** de Vercel si el plan lo permite, o una contraseña de acceso.
- Mantener `X-Robots-Tag: noindex` en el proyecto de preview para que no se indexen. Si el mismo
  proyecto también publicara producción, la cabecera se limitaría a los dominios de preview.
- Usar solo datos ficticios y un usuario demo.
- No cargar secretos de producción en el entorno Preview.

## Alternativa con Cloudflare Pages

Si se elige Cloudflare Pages:

1. Proyecto con directorio raíz `client`, build `npm run build` y salida `dist`.
2. Crear `client/public/_redirects`:

```text
/api/*  https://staging-api.example.com/api/:splat  200
/*      /index.html                                 200
```

3. Verificar en el plan contratado que las reescrituras externas y las cookies funcionan como se
   espera. Si no, usar una Function que haga de proxy.

## Decisión

| Punto | Valor |
| --- | --- |
| Proveedor | Vercel (decidido el 2026-11-30) |
| Alternativa descartada | Cloudflare Pages |
| Falta | Crear el proyecto y definir la URL de la API de staging |
| Costo | Revisar el plan según uso comercial; el preview no necesita la base de producción |

Cuando estén el proyecto y la URL de staging, MEJ-022 se cierra añadiendo `client/vercel.json`,
configurando el proyecto y verificando un preview real en un Pull Request.
