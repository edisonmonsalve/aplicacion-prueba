# Pruebas de carga con k6 (MEJ-010)

k6 se usa como **herramienta externa**: no es dependencia npm del proyecto. Se ejecuta en local contra una base de desarrollo desechable, con datos sintéticos y sin staging.

## Preparación

1. Instalar k6 según el sistema operativo: <https://k6.io/docs/get-started/installation/>.
2. Preparar la base de desarrollo (nunca una base `_test` ni la base real):

   ```powershell
   cd server
   npm run migrate
   npm run reset:dev      # pide RESET_DEV_DB=si
   npm run seed:admin -- demo@demo.com "Demo12345!"
   npm run seed:demo
   npm run dev            # o el comando habitual de arranque
   ```

3. Para carga, desactivar el limitador en memoria del servidor local:

   ```powershell
   $env:RATE_LIMIT_DISABLED = "1"
   $env:LOG_LEVEL = "silent"
   npm run dev
   ```

## Variables

| Variable | Valor por defecto | Uso |
| --- | --- | --- |
| `K6_BASE_URL` | `http://127.0.0.1:3000/api` | URL base de la API |
| `K6_EMAIL` | — | Correo del usuario de prueba |
| `K6_PASSWORD` | — | Clave del usuario de prueba |
| `K6_VUS` | `1` / `5` | Usuarios virtuales |
| `K6_DURATION` | `30s` / `1m` | Duración de la prueba |

## Ejecución

```powershell
# Comprobación rápida de disponibilidad
k6 run scripts/k6/health.js

# Flujo sintético de facturación (crea borradores; no confirma)
$env:K6_EMAIL = "demo@demo.com"
$env:K6_PASSWORD = "Demo12345!"
$env:K6_VUS = "5"
$env:K6_DURATION = "1m"
k6 run scripts/k6/facturacion.js
```

La prueba de facturación genera números de factura únicos con `__VU`, `__ITER` y la fecha, para no chocar con el índice de duplicados. Los datos de `data/productos-sinteticos.json` son inventados; no se usa información real de clientes ni proveedores.

Umbrales iniciales: menos del 1 % de peticiones fallidas y p(95) por debajo de 500 ms en local. Son una referencia para comparar cambios, no un acuerdo de nivel de servicio.

## Alcance

- No hay job de k6 en CI: la decisión fue ejecutar en local con datos sintéticos.
- No se versionan resultados de ejecución (`summary.json`, logs).
- La UI validada no se modifica.
