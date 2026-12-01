# Laboratorio de landing

Prototipos aislados para probar direcciones visuales sin tocar la landing
publicada. Todos llevan `noindex` y no se enlazan desde la portada.

## Cuarto oscuro

`cuarto-oscuro.html` — variante cinematográfica basada en la dirección
**Fotografía** de `docs/experimentos/DIRECCIONES-CREATIVAS.md`.

- Las capturas reales del producto son la única luz.
- Tira de contactos con revelado al pasar el cursor.
- Comparador antes/después con manija arrastrable y teclado.
- Cursor de diafragma, grano y barra de progreso.
- Respeta `prefers-reduced-motion`; sin JS el contenido sigue visible.

## Paddock

`paddock.html` — variante editorial inspirada en la puesta en escena de
ferrari.com, aplicada a las finanzas de Signal.

- Carbón, rojo de competición y tipografía condensada en mayúsculas.
- Cifras reales de demostración: caja, cartera, utilidad e IVA.
- **Indicador de runway de caja**: aguja tipo tacómetro sobre el flujo de caja.
- Módulos presentados como fichas técnicas de una gama.
- Configurador de roles con pestañas y matriz de permisos navegable por teclado.
- Contadores, reveals, botones magnéticos y parallax bajo `prefers-reduced-motion`.

### Abrir en local

```bash
cd landing
python -m http.server 8770
# http://localhost:8770/lab/cuarto-oscuro.html
# http://localhost:8770/lab/paddock.html
```

### Verificado

- `axe-core`: 0 violaciones en ambos prototipos.
- Sin errores de consola ni desbordamiento horizontal a 1440 y 390 px.
- Lightbox abre/cierra con `Escape` y devuelve el foco.
- La manija del comparador responde a las flechas del teclado.
- El configurador cambia de rol con clic y con flechas, `Home` y `End`.
- El indicador de caja y el gráfico de flujo se activan al entrar en pantalla.
