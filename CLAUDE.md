# CLAUDE.md — Fitness Studio · Landing "LEVEL UP"

Landing page de **Fitness Studio**, estudio de entrenamiento semipersonalizado e híbrido en Fontibón (Belén), Bogotá, desde 2016. Cliente de TPZ / JuanCode.

## Concepto (v3, 2026-11-28, pedido de Juan)
- **Todo en pixel, estilo arcade**, negro y dorado. Librería de UI pixel: **NES.css** (núcleo, `css/vendor/nes-core.min.css`), recoloreada a dorado.
- Fuentes: **Press Start 2P** (títulos, botones, etiquetas, números) y **Pixelify Sans** (párrafos, legible).
- **Fondo vivo**: gimnasio en pixel art en `<canvas>` (`js/gym-scene.js`): máquinas, zona de pesas, gente pixel entrenando, luces, reloj real; la cámara recorre el gym con el scroll.
- **Hero**: atleta **de frente** en pixel art (`js/pixel-athlete.js`, canvas 120×112) con barra horizontal sobre disco dorado; intro peso muerto → cargada → press; globo NES con frases.
- **Panel arcade** pixel: palanca (arriba press, abajo sentadilla frontal, izquierda peso muerto, derecha sentadilla con barra arriba), botón A "Levantar" (suma reps), botón B "Clase gratis".
- **SCORE** en el menú: +100 por sección nueva, +50 por botón; monedas pixel saltan al presionar botones. "INSERT COIN" parpadea en el hero.
- **Orden**: Hero → Elige tu nivel → Así es una clase → Tu progreso, medido → Programa Híbrido → (Salón de la fama) → Historia → Coach → Clase gratis → Ubicación → Cierre.
- **Colores**: el fondo y la gente pixel usan colores libres (ropa, discos, kettlebells, plantas, colchonetas, banderines). **Lo que resalta va en negro, dorado y blanco**: botones, títulos, marca y el atleta principal (musculosa negra, short y vincha blancos, detalles dorados).
- **Atleta pixel pro** (`js/pixel-athlete.js`, 132×124): búfer de materiales + sombreado de 3 tonos (luz arriba-izquierda), contorno interno y externo, detalles de cara, barra con estriado.
- **Coach = Bladimir** (aprobado 2026-11-28): sin gorra ni gafas, degradado alto con pompadour negro, piel trigueña/canela, cejas gruesas, candado + bigote fino, arete de cruz, buzo cuello tortuga negro con borde y logo dorados, cadena dorada, contorno #2a1a12. Versión anterior en js/respaldo/pixel-coach.v1.js (con imágenes de comparación).
- **Entrenador pixel** (js/pixel-coach.js): tras la intro entra caminando, felicita al atleta (aplausos, pulgar arriba, globo) y se va a la esquina con los brazos cruzados; vuelve cada 5 reps del botón A.
- **El coach es el bot**: el botón "Pregúntame" del globo abre el chat del coach (js/bot.js + js/bot-data.js, 12 temas, búsqueda, avatar pixel, "Hablar con el coach" a WhatsApp). Al responder, el coach gesticula.
- **Velocidad**: animaciones aceleradas (~35 %) por pedido de Juan.
- **Coach en la esquina** (js/coach-guide.js): al salir del hero el entrenador baja a la esquina inferior izquierda y explica cada sección con un globo NES (pose por sección); se oculta con la X o tocándolo; en móvil el globo se aparta solo a los 6 s.
- **Así es una clase** (js/class-steps.js): pantalla arcade paso a paso (4 pasos) con atleta y entrenador animados, barra de progreso, avanza sola y se puede elegir cada paso.
- **WhatsApp flotante**: verde original (#25D366), ícono blanco, forma pixel.
- **Coach sin foto**: la sección muestra solo nombre y datos.
- **Selector Hombre / Mujer** en el panel arcade: cambia quién hace la animación de pesas (`setGender`). Mujer: top deportivo negro, short blanco, cola de caballo con amarre dorado.
- **Fondo profesional** (`js/gym-scene.js`): capas estáticas pre-renderizadas (pared de concreto, columnas, listones de madera con letrero iluminado, ventanas con ciudad, piso de caucho en perspectiva, plataforma de levantamiento, carril de césped Hyrox), sombreado de 3 tonos + contorno en equipos y personas, luz suave por filas, parallax pared/piso.
- **Fondo claro y vivo**: paleta del gimnasio pixel con grises claros, lámparas blancas, conos de luz y destellos; las secciones dejan ver el fondo (capa al 84-88 %).

- **Historia** y **filosofía del coach**: tono serio.
- Mucha animación con **anime.js** (easing en escalones `steps()` para sensación pixel), respetando `prefers-reduced-motion`.

## Paleta (identidad negro + dorado; tema oscuro único)
| Token | Hex | Uso |
|---|---|---|
| `--negro` | `#0B0B0C` | Fondo principal |
| `--carbon` | `#17171A` | Superficies, bloques alternos |
| `--grafito` | `#2A2A2F` | Bordes, divisores, barras vacías |
| `--oro` | `#D4A537` | Acento: botones, insignias, XP |
| `--oro-brillo` | `#F2C94C` | Brillos, XP lleno, hover, activo |
| `--hueso` | `#F3EFE6` | Texto principal |
| `--gris-texto` | `#A8A39A` | Texto secundario |

- Contraste mínimo 4.5:1 en texto. Nunca texto dorado sobre fondo claro.
- Sin fotos de banco. Radio 6 px en tarjetas, botones en píldora/redondos estilo arcade.
- Logo: no redibujar ni alterar. Versiones hueso y dorada para fondo negro (SVG o PNG transparente).

## Tipografía
- Títulos, botones, etiquetas y números: Press Start 2P (tamaños moderados; es muy ancha).
- Texto: Pixelify Sans, 20 px, interlineado 1.5.
- Fuentes auto-alojadas (woff2 latin, `font-display: swap`).

## Stack y reglas técnicas
- HTML + CSS + JS **vanilla**, sin frameworks ni build. Una sola página.
- Animación: **anime.js v4** (archivo local en `js/vendor/`). Todo respeta `prefers-reduced-motion`.
- Archivos: `index.html`, `css/styles.css`, `css/vendor/nes-core.min.css`, `js/main.js`, `js/pixel-athlete.js`, `js/pixel-coach.js`, `js/coach-guide.js`, `js/class-steps.js`, `js/gym-scene.js`, `js/bot.js` + `js/bot-data.js` (chat del coach), `assets/img/`, `assets/icons/`, `assets/fonts/`.
- Despliegue: Cloudflare Pages (cuenta del cliente) desde GitHub.
- Mobile first; probado en 320×568, 375×667, 390×844, 414×896, 740×360 (acostado), 768×1024, 1024×768, 1366×768, 1920×1080 y 2560×1440 (tools/_resp.mjs). Reglas por tamaño al final de css/styles.css.
- Imágenes WebP con `width`/`height`, `loading="lazy"` (menos el hero), < 300 KB c/u.
- A11y: foco visible, `alt` en todas las imágenes, teclado, `aria-label` en botones de icono.
- Sin `window.addEventListener('scroll')`: usar IntersectionObserver.
- **Ningún dato inventado.** Lo que falte: `[PENDIENTE: ...]`.
- Español de Colombia, mayúsculas y minúsculas normales, tildes correctas. Sin rayas (—) en el texto visible.

## WhatsApp
- Constante única en `js/main.js`: `const WHATSAPP = '573112717480';`
- `https://wa.me/573112717480?text=` + `encodeURIComponent(mensaje)`.
- Mensajes: hero/cortesía, plan elegido, tema del bot, botón flotante (ver brief original).
- Botón flotante dorado (arcade redondo) abajo a la derecha; guía abajo a la izquierda.

## Bot NPC
- Se abre desde el botón "Preguntar" del guía. Sin IA ni servidor.
- Datos en `js/bot-data.js`, lógica en `js/bot.js`. `role="dialog"`, foco atrapado, Esc cierra, `aria-live="polite"`, pantalla completa < 480 px.
- Solo información dada por el cliente.

## Datos fijos
- Dirección: Cra. 110 # 18B-19, Fontibón (Belén), Bogotá. Tel/WhatsApp: +57 311 271 7480.
- Instagram: @fitness.studio_ · Horario: lunes a viernes, 5, 6, 7, 8 a. m. y 4, 5, 6, 7 p. m.
- Planes: Basic 2 d $100.000 · Standard 3 d $120.000 · Pro 4 d $140.000 · Premium 5 d $170.000 · Single $35.000. Ninguno marcado como "más elegido".
- Coach: Jhon Anderson Sánchez Firacative, Profesional en Cultura Física y Deporte, 17 años de experiencia.
- Footer: "Hecho con amor por JuanCode" → https://el-libro-juancode-python-desde-0.pages.dev/web/

## Pendientes
Mantener la lista de `[PENDIENTE]` al día y entregarla al final.
