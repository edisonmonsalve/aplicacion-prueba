# Flujo de pruebas

Objetivo: feedback rápido mientras se edita, validación completa una sola vez antes de push, y CI como red final. No es necesario ejecutar la suite completa por cada cambio.

## Niveles

### 1. Cada cambio: `verify:fast`

Rápido, sin levantar base de datos de pruebas ni E2E completo.

```powershell
npm run verify:fast
```

Equivale a:

- Servidor: `npm run lint && npm run typecheck`.
- Cliente: `npm run lint && npm run typecheck`.
- En cambios visuales, además un E2E/axe afectado, por ejemplo `npx playwright test e2e/notifications.spec.ts`.
- En cambios backend, además el test Vitest afectado, por ejemplo `npm test --prefix server -- tests/notifications.test.ts`.
- En cambios de contrato OpenAPI, `npm run openapi:export` una vez.

También se pueden ejecutar paquetes por separado:

```powershell
npm run verify:fast --prefix server
npm run verify:fast --prefix client
```

### 2. Tests afectados durante desarrollo

No repetir tests ajenos al cambio.

```powershell
# Servidor: tests relacionados con un archivo tocado
npm run test:related --prefix server -- src/modules/notifications/notifications.service.ts

# Servidor: test específico
npm test --prefix server -- tests/notifications.test.ts

# Cliente: E2E específico
npm run test:e2e --prefix client -- e2e/notifications.spec.ts

# Cliente: solo E2E afectados por el diff
npm run test:e2e:changed --prefix client
```

Notas:

- `npm run test:e2e:changed --prefix client` = `playwright test --only-changed`.
- `npm run test:watch --prefix server` para Vitest en modo watch.
- `npm run test:e2e:ui --prefix client` para Playwright UI.

### 3. Antes de push: `verify`

Una sola vez sobre el estado final, no por cada keystroke.

```powershell
npm run verify
```

Equivale a:

- Servidor: lint + typecheck + `test:db` + `npm test` + `npm run build`.
- Cliente: lint + typecheck + `npm run build` + `npm run test:e2e`.
- `npm run build` cliente ya incluye `tsc --noEmit`; no hace falta repetir `typecheck` manual.

Si tocas OpenAPI, ejecutar `npm run openapi:export` y validar `server/tests/openapi.test.ts`.

## Hook `pre-push`

Está disponible pero no se activa automáticamente.

```powershell
npm run hooks:install
```

Activa `.githooks/pre-push`. Antes de push ejecuta `npm run verify`. CI sigue ejecutando la suite completa como red final; el hook local no reemplaza CI.

Escape controlado:

```powershell
$env:SKIP_VERIFY=1; git push; Remove-Item Env:SKIP_VERIFY
```

Solo omite la validación local; CI sigue siendo obligatorio.

## CI

`.github/workflows/ci.yml` ya corre en `push` a `main` y PR:

- Servidor: `npm ci`, auditoría, typecheck, build, `test:db`, `test:coverage`, lint, concurrencia y cancelación de corridas anteriores.
- Cliente: `npm ci`, auditoría, `npm run build`.
- E2E: `npm ci` servidor+cliente, Chromium, `npm run test:e2e`, artefactos Playwright en fallo, caché npm y servicio MariaDB.
- Secretos y dependencias como jobs separados.

No repetir localmente lo que CI ya cubre si solo se necesita feedback rápido; usar `verify:fast` + afectados. Usar `verify` antes de push.

## Paralelismo y ahorro

- `npm run lint`, `npm run typecheck`, tests y build son independientes; CI los separa en jobs. En local, pueden abrirse terminales separadas; evitar ejecutar `tsc --noEmit` dos veces cuando `npm run build` ya lo incluye.
- `npm run verify:fast` ejecuta servidor y cliente secuencialmente por simplicidad; si se necesita, lanzar `verify:fast --prefix server` y `verify:fast --prefix client` en paralelo.
- No crear tests temporales (`_tmp-*.spec.ts`), no dejar logs ni capturas; `test-results`/`playwright-report` son artefactos.
- CI cachea `node_modules` vía `cache: npm`, browsers Playwright y `npm ci`.
