# Direcciones creativas · seis productos, seis lenguajes

> Documento de exploración visual. No es una especificación cerrada: cada dirección
> se puede prototipar por separado y luego decidir qué se importa a Signal.
>
> Regla de trabajo: **una firma por producto**. Un solo gesto memorable —scroll,
> cursor, transición o sonido— sostiene toda la identidad. Lo demás se mantiene
> sobrio para que la firma se lea.

## 0. Gramática común

Para que seis lenguajes distintos no parezcan seis webs ajenas, comparten una base:

| Token | Valor | Motivo |
|---|---|---|
| Duración corta | 160–220 ms | Feedback inmediato |
| Duración media | 420–620 ms | Entradas y reveals |
| Duración larga | 900–1400 ms | Solo transiciones de escena |
| Curva de entrada | `cubic-bezier(.2,.8,.2,1)` | Arranque rápido, frenada suave |
| Curva de salida | `cubic-bezier(.4,0,1,1)` | Salir antes de que el usuario espere |
| Rejilla | 8 px | Ritmo compartido |
| Foco | anillo de 2 px + offset 2 px | Nunca se elimina |
| Movimiento reducido | corta toda animación no esencial | Requisito, no extra |

Cada prototipo se entrega con: estado de reposo, hover, foco, activo, vacío,
carga, error y `prefers-reduced-motion`. Sin esos ocho estados, el efecto es un
adorno, no una interfaz.

---

## 1. Portafolio — «Archivo vivo»

**Lema:** el trabajo no se muestra, se **consulta** como un archivo.

**Emoción:** curiosidad tranquila, de museo. Nada grita; todo invita a mirar de cerca.

| Rol | Color |
|---|---|
| Papel | `#F4F1EA` |
| Tinta | `#14110F` |
| Acento | `#E4572E` (cinabrio) |
| Secundario | `#6B7A5A` (musgo) |

**Tipografía:** `Instrument Serif` para títulos de obra (display, itálica en los
nombres propios) + `IBM Plex Mono` para fichas técnicas y numeración.
La base verificada propone `Archivo` + `Space Grotesk`; la variante serif es una
desviación deliberada para el tono de archivo, no un descuido.

**Layout firma:** una sola columna editorial que, al llegar a la galería, se
**fija y gira 90°**: el scroll vertical recorre las obras en horizontal. Fuera de
la galería, márgenes generosos y una retícula de 12 columnas que solo usa 7.

**Interacciones exóticas**

1. **Revelado fotográfico:** cada miniatura entra en escala de grises y con
   `clip-path` cerrado; al acercarse, se «revela» a color con una máscara que
   barre de arriba abajo, como papel en el baño químico.
2. **Etiqueta de museo:** el hover no agranda la imagen; despliega una ficha
   monoespaciada (año, técnica, medidas, número de catálogo) y atenúa el resto
   de la sala con un velo del 40 %.
3. **Continuidad de objeto:** al abrir una obra, la miniatura se transforma en la
   portada con View Transitions (`view-transition-name` por obra). Si el navegador
   no la soporta, fundido de 220 ms.

**Tono:** primera persona, frases cortas, sin adjetivos de venta.

**Accesibilidad:** la galería horizontal también responde a flechas y a
`Page Up/Down`; las fichas son `<dl>` reales; el revelado se sustituye por
opacidad simple con movimiento reducido.

**Rendimiento:** imágenes en AVIF con `srcset`, relación de aspecto reservada,
`fetchpriority="high"` solo en la primera obra. El pin de GSAP se libera en móvil
para no secuestrar el scroll.

**Qué tomar para Signal:** el par serif/mono para documentos y catálogos, y la
idea de «ficha que se despliega sin mover el layout».

---

## 2. Agencia — «Sala de máquinas»

**Lema:** una agencia es un sistema; enseñamos el sistema, no el PowerPoint.

**Emoción:** energía contenida, taller de madrugada. Tipografía que ocupa espacio
como una máquina ocupa el suelo.

| Rol | Color |
|---|---|
| Hueso | `#EDEAE3` |
| Negro | `#0B0B0B` |
| Ácido | `#C6FF3D` |
| Cobalto | `#2B4CFF` |

**Tipografía:** `Archivo Expanded` en 800 para titulares que se estiran al hacer
scroll + `Space Mono` para datos, versiones y coordenadas.
La base clasifica el producto como **Brutalism** con `Inter` + `Playfair Display`;
se conserva la estructura brutalista y se cambia la pareja para sostener el relato
de «máquina».

**Layout firma:** bandas a sangre completa que se **inclinan según la velocidad
del scroll**. El manifiesto se lee en palabras que se ensamblan; los casos son
paneles de datos, no tarjetas de blog.

**Interacciones exóticas**

1. **Manifiesto cinético:** cada palabra del texto entra desde fuera de su línea y
   se ensambla al pasar por el centro de la pantalla. Al terminar, la frase queda
   quieta y legible; el efecto nunca ocurre dos veces.
2. **Velocidad como material:** la velocidad del scroll alimenta un `skewY` de
   ±3° y el ancho de las bandas; al detenerse, todo vuelve a plomo en 300 ms.
3. **Casos con distorsión:** las portadas de caso pasan por un shader de
   desplazamiento (Three.js) solo en hover; fuera del hover son imágenes planas.
4. **Cursor con coordenadas:** un punto de 8 px y una lectura `X:000 Y:000` en
   mono; se oculta sobre controles para no tapar el foco.

**Tono:** manifiesto, primera persona plural, verbos de acción.

**Accesibilidad:** el manifiesto conserva el orden del DOM y el texto completo
para lectores de pantalla; la inclinación se desactiva con movimiento reducido y
en táctil; el cursor propio no sustituye al del sistema en formularios.

**Rendimiento:** shader solo en la tarjeta señalada, con `IntersectionObserver`;
las bandas usan `transform`, nunca `width` animado.

**Qué tomar para Signal:** la banda de métricas que responde al scroll y el
manifiesto como recurso para la landing, no para la app.

---

## 3. Fotografía — «Cuarto oscuro»

**Lema:** la interfaz desaparece; la única luz es la foto.

**Emoción:** silencio, intimidad, precisión. El visitante baja la voz.

| Rol | Color |
|---|---|
| Negro revelado | `#08090A` |
| Papel | `#F2EDE4` |
| Ámbar de cuarto oscuro | `#E0A458` |
| Plata | `#9AA0A6` |

**Tipografía:** `Fraunces` (optical size alto) para títulos de serie + `DM Sans`
para navegación. El texto nunca compite con la imagen.
La base verificada propone `Archivo` + `Space Grotesk`; `Fraunces` aporta el punto
editorial que el estilo «Motion-Driven» no cubre.

**Layout firma:** pantalla completa por serie, con la foto al 100 % y una franja
inferior de 64 px para el pie de foto. La navegación es un índice lateral de
puntos, no un menú.

**Interacciones exóticas**

1. **Exposición por scroll:** al bajar, la serie hace un crossfade largo (900 ms)
   y el brillo sube 6 %; parece que la foto «se revela» al entrar en el campo.
2. **Cursor de apertura:** el puntero se convierte en un anillo de diafragma de
   32 px que se cierra sobre los controles; en la foto, un círculo de 120 px con
   `mix-blend-mode: difference` para inspeccionar sin ampliar.
3. **Antes/después arrastrable:** en las series editadas, una manija vertical
   separa original y revelado; también funciona con teclado (`←`/`→`).
4. **Grano honesto:** una capa de ruido SVG al 3 % que no se mueve; se apaga en
   impresión y con movimiento reducido.

**Tono:** técnico y breve: serie, año, lugar, cámara. Sin epígrafes poéticos.

**Accesibilidad:** cada foto tiene `alt` descriptivo y pie visible; el lightbox
atrapa el foco y cierra con `Escape`; el contraste del pie es 4.5:1 sobre negro;
nada depende del hover.

**Rendimiento:** la primera foto pesa < 180 KB; el resto se precarga solo la
siguiente; sin Three.js: el efecto es CSS y Canvas 2D.

**Prototipo:** `landing/lab/cuarto-oscuro.html` (aislado, `noindex`). Reutiliza
las capturas reales y se abre con `python -m http.server` desde `landing/`.

**Qué tomar para Signal:** el lightbox de capturas de la landing y el tratamiento
tipográfico de los pies de figura.

---

## 3 bis. Automoción — «Paddock»

**Lema:** las finanzas no se leen, se pilotan.

**Emoción:** precisión competitiva. La misma que transmite ferrari.com: carbono,
rojo, mayúsculas condensadas y la sensación de que cada dato es telemetría.

**Origen:** pedido explícito del cliente («tiene que ser innovador de finanzas,
ferrari.com»). No es una dirección del skill: se construyó a partir de la puesta
en escena del sitio real, no de su contenido.

| Rol | Color |
|---|---|
| Carbón | `#0A0A0B` |
| Marfil | `#F4F1EA` |
| Rojo de competición | `#E10600` |
| Rojo accesible para texto | `#CF0500` |
| Ámbar de aviso | `#F0A500` |
| Plata | `#8F8F94` |

**Tipografía:** `Archivo` variable (`wdth` 62–125, `wght` 400–900) para titulares
en mayúscula y cifras; `DM Sans` para lectura; `JetBrains Mono` para etiquetas y
unidades. El ancho variable permite el gesto de «cartel de boxes» sin otra fuente.

**Layout firma:** rejilla técnica de 72 px en el hero, captura enmarcada con
segundo marco rojo desplazado, y secciones separadas por reglas de 1 px.

**Interacciones exóticas**

1. **Indicador de caja (tacómetro):** aguja SVG que barre de 0 a 12+ meses de
   runway al entrar en pantalla. El rojo marca la zona de riesgo; el número real
   se lee siempre, con o sin animación.
2. **Módulos como gama:** el catálogo se presenta como fichas técnicas de una
   gama de coches, con ficha de especificaciones por módulo.
3. **Configurador de roles:** pestañas con `role="tablist"`, flechas, `Home` y
   `End`; la matriz de permisos se redibuja con barras de nivel.
4. **Contadores y reveals:** cifras que suben al entrar en pantalla, botones
   magnéticos y parallax leve de la captura del hero.

**Tono:** corto, deportivo, sin adjetivos vacíos. «Caja a fondo», «entra a boxes».

**Accesibilidad:** el rojo de marca (`#E10600`) no llega a 4.5:1 con marfil, así
que los botones usan `#CF0500`; el resto del rojo es decorativo. Cero violaciones
de `axe-core`, foco visible, navegación por teclado en tabs y lightbox.

**Rendimiento:** sin librerías externas; SVG + CSS + ~14 KB de JS propio. Las
capturas son las mismas de la landing, con `loading="lazy"` salvo la del hero.

**Prototipo:** `landing/lab/paddock.html` (aislado, `noindex`).

**Qué tomar para Signal:** el indicador de runway de caja y la matriz de permisos
del configurador. Son las dos piezas que aportan información nueva, no solo
decoración.

---

## 4. Videojuegos — «HUD diegético»

**Lema:** la web **es** la interfaz del juego; el visitante ya está jugando.

**Emoción:** adrenalina controlada, arcade de los 90 con acabado actual.

| Rol | Color |
|---|---|
| Fondo | `#070B18` |
| Magenta | `#FF2E88` |
| Cian | `#38F2E0` |
| Oro | `#FFC857` |

**Tipografía:** `Chakra Petch` para HUD y titulares + `JetBrains Mono` para
estadísticas. Nada de píxel font: se lee mal en cuerpo pequeño.
La base coincide: `Russo One` + `Chakra Petch`; se adopta Chakra Petch y se
descarta Russo One para titulares largos por legibilidad.

**Layout firma:** paneles con esquinas recortadas (`clip-path`), marcos de 1 px y
una barra de progreso de «nivel» que es, literalmente, el scroll de la página.

**Interacciones exóticas**

1. **Inspección 3D:** al pasar sobre una portada, la caja del juego gira 18° en Y
   y 8° en X siguiendo el puntero, con brillo especular simulado por gradiente.
2. **Transición de nivel:** al cambiar de sección, un barrido de scanlines de
   180 ms y el nuevo contenido entra desde abajo. Con movimiento reducido, fundido.
3. **HUD vivo:** barras de stats que se llenan al entrar en pantalla, contadores
   monoespaciados y un reloj de sesión. El HUD se oculta al hacer scroll hacia
   abajo y reaparece al subir.
4. **Easter egg sobrio:** `↑↑↓↓←→←→BA` activa un modo CRT (curvatura + scanlines)
   que se apaga solo a los 8 s. Nunca se anuncia en la UI.

**Tono:** imperativo, corto, con nombres de misión.

**Accesibilidad:** nada de flashes > 3 Hz; el modo CRT es opcional y tiene botón
de salida; los stats tienen equivalente textual; el foco del teclado no se
recorta con `clip-path` (se dibuja por dentro).

**Rendimiento:** el giro 3D usa `transform` y `will-change` solo durante el hover;
las scanlines son una imagen repetida, no un canvas a pantalla completa.

**Qué tomar para Signal:** las esquinas HUD, la barra de nivel como metáfora de
metas y el patrón «panel que se oculta al bajar». Es la dirección más cercana al
ADN actual de Signal.

---

## 5. Música en streaming — «Vinilo líquido»

**Lema:** el sonido se ve antes de oírse.

**Emoción:** inmersión nocturna, club a las 3 a. m., pero con controles de estudio.

| Rol | Color |
|---|---|
| Noche | `#120A1F` |
| Violeta | `#7C3AED` |
| Cian | `#22D3EE` |
| Rosa | `#F472B6` |
| Hueso | `#F5F1EA` |

**Tipografía:** `Unbounded` para títulos de álbum (pocas palabras) + `Sora` para
la interfaz. Cifras y tiempos en `JetBrains Mono`.
La base propone `Righteous` + `Poppins`; se cambia para evitar el aire infantil
sin perder energía.

**Layout firma:** un **reproductor persistente** abajo (72 px) que nunca se
desmonta, y un fondo fluido que ocupa toda la ventana detrás del contenido.

**Interacciones exóticas**

1. **Blob reactivo:** un canvas 2D con tres gradientes radiales que se deforman
   con una función de ruido; reacciona al puntero y al scroll, no al audio real
   (evita permisos y batería). Con movimiento reducido, un degradado estático.
2. **Vinilo que sale:** al hacer hover en un álbum, el disco se desliza 24 px
   fuera de la funda y gira a 33⅓ rpm simuladas (12 s por vuelta).
3. **Waveform scrubbable:** la barra de progreso es una onda precalculada; se
   puede arrastrar y muestra el tiempo bajo el puntero. Teclado: `←`/`→` ±5 s.
4. **Transición de mezcla:** al abrir un álbum, el color dominante de la portada
   se propaga al fondo con un crossfade de 600 ms (View Transitions si existe).

**Tono:** sensorial, presente, sin jerga técnica.

**Accesibilidad:** sin autoplay; el botón de play tiene estado `aria-pressed`; la
onda tiene una alternativa de slider nativo; el contraste del texto sobre el blob
se garantiza con una capa de oscurecimiento del 45 %.

**Rendimiento:** canvas a `devicePixelRatio` limitado a 1.5 y pausado fuera de
viewport; portadas en AVIF; el reproductor no provoca CLS.

**Qué tomar para Signal:** el dock persistente y la transición de color dominante
al abrir un detalle. Aplicable al panel de detalle de facturas.

---

## 6. Editor de foto/vídeo — «Mesa de luz»

**Lema:** la herramienta desaparece; mandan la imagen y el número.

**Emoción:** control, precisión, velocidad. Nada decorativo sobre el lienzo.

| Rol | Color |
|---|---|
| Grafito | `#16181C` |
| Panel | `#1E2126` |
| Ámbar de acción | `#F0A500` |
| Cian de scopes | `#4CC9F0` |
| Texto | `#E8E6E1` |

**Tipografía:** `Inter` para la UI + `JetBrains Mono` para valores, timecode y
coordenadas. Cifras tabulares siempre. La base coincide en `Inter` + `Inter`;
se añade la mono para los datos técnicos.

**Layout firma:** tres zonas —herramientas (izquierda), lienzo (centro), ajustes
(derecha)— con paneles que se **acoplan y desacoplan** arrastrando. El lienzo
nunca se mueve al abrir un panel: se encoge con transición de 180 ms.

**Interacciones exóticas**

1. **Paleta de comandos (`Ctrl/Cmd + K`):** busca herramientas y ajustes con
   sinónimos en español; muestra el atajo al lado. Es la vía rápida real, no un
   adorno.
2. **Deslizadores magnéticos:** los sliders tienen marcas cada 10 % y hacen snap
   suave; `Shift` para paso fino, doble clic para restablecer. El valor se edita
   escribiendo, sin sufijos redundantes.
3. **Wipe antes/después:** una manija vertical con etiquetas «Original» /
   «Revelado»; teclado `[` y `]` mueven el corte un 5 %.
4. **Timeline con inercia:** el scroll horizontal del timeline tiene fricción y
   se detiene con un imán en los cortes; el playhead se arrastra con precisión de
   frame y anuncia el timecode en una región `aria-live` solo al soltar.

**Tono:** etiquetas de una palabra, verbos en infinitivo, cero marketing.

**Accesibilidad:** todos los controles tienen etiqueta visible; los paneles son
regiones con nombre; el foco nunca queda oculto bajo un panel flotante; los
atajos se documentan en la propia paleta de comandos.

**Rendimiento:** el lienzo usa `content-visibility`; los sliders escriben en
`requestAnimationFrame`; las miniaturas del timeline se generan una vez y se
cachean.

**Qué tomar para Signal:** el patrón completo de editor —paleta de comandos,
paneles acoplables, sliders con marcas y valores editables— es directamente
trasladable a la factura y a los formularios densos.

---

## 7. Matriz de decisión

| Producto | Firma | Tecnología | Riesgo | Encaje con Signal |
|---|---|---|---|---|
| Portafolio | Galería horizontal fijada | GSAP ScrollTrigger + View Transitions | Medio (scroll secuestrado) | Medio: catálogo y documentos |
| Agencia | Manifiesto cinético | GSAP + Three.js shader | Alto (peso, motion) | Bajo: solo landing |
| Fotografía | Revelado por scroll | CSS + Canvas 2D | Bajo | Medio: lightbox de capturas |
| Videojuegos | HUD y barra de nivel | CSS `clip-path` + transform | Bajo | **Alto**: ya es el ADN de Signal |
| Música | Reproductor persistente | Canvas 2D + View Transitions | Medio (canvas continuo) | Medio: dock y detalle |
| Editor | Paleta de comandos y paneles | React + CSS | Bajo | **Alto**: formularios y factura |

## 8. Orden de prototipado sugerido

1. **Editor de foto/vídeo** — el que más mejora la app real (factura, formularios,
   atajos). Se puede medir con tareas, no solo con gusto.
2. **Videojuegos** — el que más se parece a Signal; valida el HUD sin fatiga.
3. **Fotografía** — el más seguro para la landing pública; buen escaparate.
4. **Música** — interesante por el dock persistente; menor prioridad funcional.
5. **Portafolio** — excelente ejercicio de scroll, pero riesgo de secuestro.
6. **Agencia** — el más caro y el menos reutilizable; dejar para el final o como
   pieza de marca.

## 9. Cómo se prototipa sin romper Signal

- Una rama por dirección (`feat/lab-<nombre>`), un archivo HTML autónomo en
  `landing/lab/` o una ruta aislada en el cliente.
- Nada entra al sistema de diseño hasta pasar la lista: contraste, foco,
  teclado, movimiento reducido, CLS y peso.
- Los tokens nuevos se añaden primero a un archivo de laboratorio; solo se
  promueven a `styles/tokens.css` los que se usen en dos o más pantallas.
- Cada prototipo incluye una nota de una página con: qué se probó, qué se
  descartó y por qué.

## 10. Contraste con `ui-ux-pro-max`

El skill quedó instalado en `.agents/skills/ui-ux-pro-max` (ámbito de proyecto,
83 archivos) y `scripts/search.py` funciona. Las consultas se hicieron con
`--design-system` y diales de varianza/movimiento; los resultados son
**recomendaciones**, no una verdad: se contrastaron con el producto y se
aceptaron o se desviaron con motivo.

| Producto | Categoría detectada | Estilo | Tipografía | Paleta base | Decisión |
|---|---|---|---|---|---|
| Portafolio | General | Minimalism & Swiss Style | Archivo + Space Grotesk | `#FAFAFA` / `#09090B` / `#2563EB` | Se adopta la pareja; se conserva el papel cálido |
| Agencia | Marketing Agency | Brutalism | Inter + Playfair Display | `#FDF2F8` / `#831843` / `#EC4899` | Se adopta la estructura; paleta ácido/cobalto propia |
| Fotografía | Photography Studio | Motion-Driven | Archivo + Space Grotesk | `#000000` / `#FAFAFA` | Se adopta el modo oscuro; tipografía editorial propia |
| Videojuegos | Gaming | Brutalism | Russo One + Chakra Petch | `#0F0F23` / `#7C3AED` / `#F43F5E` | Se adopta Chakra Petch; paleta magenta/cian propia |
| Música | Music Streaming | Dark Mode (OLED) | Righteous + Poppins | `#0F0F23` / `#22C55E` | Se mantiene oscuro; el verde se descarta por genérico |
| Editor | Short Video Editor | Dark Mode (OLED) | Inter + Inter | `#0F172A` / `#EC4899` / `#2563EB` | Se mantiene Inter; rosa/azul se descartan por ruido |

Dos observaciones de la propia base:

- La misma consulta de portafolio devuelve **Minimalism** con «designer portfolio
  editorial minimal» y **Motion-Driven** con «creative portfolio photography
  studio». La intención dominante cambia el resultado; conviene fijarla antes de
  prototipar.
- «exotic immersive experimental» devolvió **0 resultados**. No se inventó una
  recomendación: se usó la tabla de prioridades como respaldo. «glassmorphism
  neon dark» sí devolvió *Glassmorphism* (blur 10–20 px), lo que confirma el
  vidrio quirúrgico que ya usa Signal.

### Presets GSAP verificados

| Necesidad | Preset | Uso en estas direcciones |
|---|---|---|
| Galería fijada | `timeline({ scrollTrigger: { start: 'top top', end: '+=150%', scrub: 1, pin: true } })` | Portafolio |
| Capas parallax | `yPercent: (i + 1) * -8, scrub: 0.5` | Agencia, Fotografía |
| Tilt de tarjeta | `pointermove` + `xTo/yTo * 0.3`, `elastic.out(1, 0.4)`, 300–500 ms | Videojuegos |
| Transición de página | overlay `yPercent`, 400–600 ms, `power2.inOut` | Música, Agencia |
| Texto escalonado | `SplitText` por caracteres, 400–700 ms, `expo.out` | Agencia |

> Ojo con el último: el preset asume `SplitText`. La landing usa
> `gsap@3.12.5`, donde ese plugin no está incluido; o se sube a `3.13+` (donde
> los plugins pasaron a ser gratuitos) o se mantiene el *scramble* manual que ya
> existe.

## 11. Estado de la instalación

- Comando: `npx skills add nextlevelbuilder/ui-ux-pro-max-skill@ui-ux-pro-max`.
- Resultado: `installed`, 83 archivos, `scripts/search.py` operativo.
- Seguridad reportada por el instalador: Socket 0 alertas, Snyk riesgo bajo.
- Versionado en el commit local `522f85c` (85 archivos: skill, lockfile y
  `.gitignore`). El lockfile fija el commit upstream
  `b9f48bb1bfda323a5fc64a9f0fdcb9870183be88`, así que una actualización del
  repositorio no cambia la base de diseño por sorpresa.
- `__pycache__/` y `*.pyc` quedaron en `.gitignore`: son cachés del propio
  buscador, no parte del skill.

## 12. Traducción a Signal (la app real)

Signal **no** es un portafolio ni una agencia: es una aplicación fullstack para
gestionar el ciclo comercial de una empresa —catálogo y stock, cotizaciones,
facturas de venta y compra, cartera cobrable/pagable, contabilidad analítica y
reportes— con roles `admin`, `contador`, `operador` y `consulta`. Stack: React 19
+ Ant Design 6 + Vite en el cliente; Express 5 + MariaDB en el servidor.

Las seis direcciones no son módulos nuevos: son **lenguajes visuales que se toman
prestados**. La app sigue siendo la misma; cambia cómo se siente.

| Dirección | Dónde se aplica en Signal | Cambio concreto | Riesgo |
|---|---|---|---|
| Videojuegos | Inicio, header y KPIs | Esquinas HUD, barra de nivel para metas, dock que se oculta al bajar | Bajo |
| Editor | Factura, cotización y formularios densos | `Ctrl/Cmd + K`, paneles acoplables, sliders con marcas y valores editables | Bajo |
| Fotografía | Landing y visor de capturas | Lightbox con wipe, pies de figura y fondo negro | Bajo |
| Música | Detalle de factura/cotización y cartera | Dock persistente con total y estado, transición de color dominante | Medio |
| Portafolio | Catálogo de productos y lista de cotizaciones | Ficha que se despliega sin mover el layout, numeración mono | Medio |
| Agencia | Solo landing pública | Storytelling por scroll; nunca en pantallas de trabajo | Alto |

Regla de convivencia: **el efecto no puede tocar el dato**. Un total, una fecha o
un saldo se leen igual con o sin animación; el movimiento solo acompaña la
jerarquía. En la app, la dirección más segura es **Videojuegos** (ya es el ADN de
Signal) y la más útil es **Editor** (atajos, paneles y formularios). **Agencia**
se queda fuera de la app: su valor es narrativo y su coste, alto.

### Qué se puede medir

- **Editor:** menos clics por factura, menos errores de captura, tiempo hasta
  guardar.
- **Videojuegos:** comprensión del KPI en la primera mirada, fatiga en sesiones
  de 8 h.
- **Fotografía:** tiempo hasta abrir una captura y tasa de cierre del lightbox.
- **Música:** uso del dock y navegación al detalle sin volver al listado.
- **Portafolio:** profundidad de scroll en el catálogo.
- **Agencia:** solo métrica de marca (tiempo en landing), no de producto.
