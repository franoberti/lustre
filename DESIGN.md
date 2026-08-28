---
name: Lustre
description: Simulador relajante de restauración de objetos antiguos, sin presión ni límite de tiempo.
colors:
  ember-50: "#fbf1e4"
  ember-100: "#f5e0c4"
  ember-200: "#e8bd8e"
  ember-300: "#dba066"
  ember-400: "#cf8a4e"
  ember-500: "#bf7638"
  ember-600: "#a8632c"
  ember-650: "#91581f"
  ember-700: "#7d4d22"
  ember-900: "#2b1d10"
  ember-950: "#1c130c"
typography:
  display:
    fontFamily: "Fraunces Variable, ui-serif, Georgia, 'Times New Roman', serif"
    fontWeight: 500
    letterSpacing: "-0.01em"
  body:
    fontFamily: "Nunito Sans Variable, ui-sans-serif, system-ui, sans-serif"
    fontWeight: 400
rounded:
  pill: "9999px"
  panel: "16px"
components:
  button-primary:
    backgroundColor: "{colors.ember-700}"
    textColor: "{colors.ember-50}"
    rounded: "{rounded.pill}"
    padding: "12px 32px"
  button-primary-hover:
    backgroundColor: "{colors.ember-650}"
---

# Design System: Lustre

## Overview

**Creative North Star: "El taller al atardecer"**

Lustre es un simulador de restauración sin presión: se juega para relajarse,
no para ganar. La interfaz existe para desaparecer — paneles breves que
aparecen, dejan jugar, y se retiran — mientras el objeto 3D (con su propia
luz cálida direccional) es siempre el protagonista visual. Nada de dark
mode corporativo ni glassmorphism genérico de SaaS: la referencia es más
un taller de restaurador iluminado por una lámpara de mesa al atardecer
que un dashboard.

La paleta "ember" no es un accent color arbitrario: son literalmente los
mismos tonos cobre de la textura "limpia" del objeto (`proceduralTextures.ts`),
así que la UI y la pieza restaurada comparten material. La tipografía
combina un serif cálido (Fraunces, para el nombre del juego y momentos de
celebración) con un sans redondeado y amigable (Nunito Sans, para todo lo
funcional) — deliberadamente ninguno de los dos es una sans geométrica tipo
Inter/Helvetica, que es la firma visual del SaaS genérico que el proyecto
quiere evitar.

**Key Characteristics:**
- Cálido, hogareño, old-school — nunca corporativo ni "tech".
- La interfaz es breve y se retira; el objeto 3D manda.
- Un serif con carácter para momentos de marca/celebración; un sans
  redondeado para todo lo operativo.

## Colors

Una rampa cobre única (no hay secundario ni terciario): todo el sistema
vive en un solo material tonal, del crema más claro al marrón más oscuro.

### Primary
- **Ember** (`ember-400` `#cf8a4e` para acentos / `ember-700` `#7d4d22` para
  fondo de botón): acento y acción principal — botones, barra de progreso,
  bordes destacados. El mismo cobre de la textura "limpia" del objeto 3D.
  El fondo de botón usa un tono más oscuro que el acento (`ember-700`, no
  `ember-400`/`600`) porque es el único que sostiene 4.5:1 de contraste
  con texto `ember-50` encima — ver Do's and Don'ts.

### Neutral
- **Ember Cream** (`ember-50` `#fbf1e4` / `ember-100` `#f5e0c4`): texto
  sobre fondos oscuros — títulos y cuerpo de texto principal.
- **Ember Umber** (`ember-900` `#2b1d10`): fondo de paneles (la tarjeta de
  "restaurado").
- **Ember Espresso** (`ember-950` `#1c130c`): fondo más oscuro — el scrim
  de la pantalla de inicio y el color base detrás del canvas 3D.

### Named Rules
**La regla del cobre único.** Ningún gris neutro (`neutral-*` de Tailwind,
grises fríos) puede entrar a la interfaz. Todo tono oscuro, claro o de
texto sale de la rampa `ember`, incluso los que todavía no están
nombrados como token — así la UI nunca desentona con el objeto 3D.

## Typography

**Display Font:** Fraunces Variable (con Georgia como fallback serif)
**Body Font:** Nunito Sans Variable (con system-ui como fallback sans)

**Character:** un serif suave y editorial para los momentos de marca
(el nombre del juego, la celebración de "restaurado"), apoyado por un
sans redondeado y amable para todo lo que se lee rápido (HUD, botones,
copy funcional). El contraste serif/sans redondeado es lo que separa la
estética de un dashboard corporativo.

### Hierarchy
- **Display** (medium 500, `text-6xl`, tracking tight): título del juego
  en la pantalla de inicio.
- **Título de celebración** (medium 500, `text-3xl`, Fraunces): "¡Restaurado!".
- **Body** (regular 400, `text-sm`): copy explicativo en pantallas.
- **Label** (medium 500, `text-xs`, tracking wide): HUD de progreso,
  microcopy de botones secundarios.

### Named Rules
**La regla del serif contenido.** Fraunces solo aparece en momentos de
marca/celebración (máximo un titular por pantalla). Todo lo demás —
botones, HUD, copy — usa Nunito Sans. Un serif en cada línea rompe la
jerarquía y vuelve la interfaz "pesada".

## Layout

Pantallas full-viewport (`absolute inset-0`) centradas en columna flex,
superpuestas al canvas 3D. El HUD de progreso es una cápsula flotante
arriba al centro, angosta (`w-64`), para no competir con el objeto. Todo
el contenido tiene `px-6` de margen mínimo para no tocar los bordes en
mobile (el layout no está probado en mobile todavía — ver Do's and Don'ts).

## Elevation & Depth

Sin sombras neutras. La profundidad se transmite con scrims semitransparentes
de la propia paleta (`bg-ember-950/90`, `bg-black/40` solo para el scrim más
exterior) y sombras teñidas del mismo cobre (`shadow-ember-900/40`), nunca
`shadow-black` puro. `backdrop-blur-sm` se usa con moderación, solo en los
scrims de pantalla completa — nunca como recurso decorativo tipo "glass card"
sobre contenido chico (eso es exactamente el look de SaaS genérico que el
proyecto rechaza).

### Named Rules
**La regla de la sombra tibia.** Toda sombra lleva un tinte `ember`, nunca
negro puro. Es un detalle chico que separa "cálido" de "cualquier dark UI".

## Shapes

Dos niveles de redondeo, sin términos medios: **píldora** (`rounded-full`)
para todo lo interactivo — botones, la cápsula del HUD — y **panel**
(`rounded-2xl`, 16px) para contenedores de contenido, como la tarjeta de
"restaurado". Nada usa `rounded-md`/`rounded-lg` genérico de por medio.

## Components

### Buttons
- **Shape:** píldora (`rounded-full`).
- **Primary:** fondo `ember-700`, texto `ember-50` (contraste 6.36:1),
  padding generoso (`px-8 py-3` en CTA principal, `px-6 py-2.5` en CTA
  secundaria).
- **Hover / Focus:** el fondo aclara un paso en la rampa (`ember-700` →
  `ember-650`, contraste 5.20:1); framer-motion agrega `scale: 1.04` en
  hover y `0.97` en tap; `focus-visible` agrega un anillo `ember-300` con
  offset — nunca el outline azul por defecto del navegador.
- **Ghost (link):** el botón "reiniciar" del HUD es texto plano
  `ember-200/80` que sube a `ember-100` con subrayado al hover — nunca
  compite visualmente con el CTA primario.

### Cards / Containers
- **Corner Style:** `rounded-2xl` (16px).
- **Background:** `ember-900/95` — nunca 100% opaco, para dejar traslucir
  el objeto restaurado detrás.
- **Border:** `border-ember-400/30`, sutil, solo en la tarjeta de
  celebración.
- **Internal Padding:** `px-10 py-8`.

### HUD (componente propio)
Cápsula flotante (`rounded-full bg-black/30 backdrop-blur-sm`) con una
barra de progreso delgada (`h-2`, relleno `bg-ember-400` animado con
spring de framer-motion) y una fila de texto abajo: porcentaje a la
izquierda, link "reiniciar" a la derecha. Es el único componente que
mezcla título + acción secundaria en una sola pieza — deliberado, para
no agregar un segundo elemento flotante en pantalla.

## Do's and Don'ts

### Do:
- **Do** usar siempre la rampa `ember` (Tailwind config vía `@theme` en
  `src/index.css`), nunca `amber-*`, `neutral-*` ni grises de Tailwind.
- **Do** reservar Fraunces para momentos de marca/celebración; todo lo
  demás en Nunito Sans.
- **Do** teñir toda sombra con `ember`, nunca negro puro.
- **Do** verificar contraste ≥4.5:1 (WCAG AA) para cualquier texto nuevo
  antes de bajar su opacidad por jerarquía — la opacidad reduce contraste
  rápido en fondos oscuros. `ember-950`/`ember-900` sobre `ember-50/100`
  tienen mucho margen; texto sobre botones `ember-*` de acento (400-600)
  no siempre lo tiene.
- **Do** dar a todo elemento interactivo un `focus-visible:ring` en la
  paleta `ember` (nunca el outline azul del navegador por defecto).

### Don't:
- **Don't** usar dark mode "corporativo" (grises fríos, azules eléctricos)
  ni glassmorphism genérico de SaaS (tarjetas de vidrio translúcido con
  blur decorativo) — es la anti-referencia explícita del proyecto.
- **Don't** agregar una segunda familia tipográfica sans (ni Inter,
  system-ui como family principal, etc.) — rompe la firma cálida/redondeada.
- **Don't** dar por sentado que el layout mobile ya está validado: el
  mapeo táctil (un dedo limpia, dos dedos orbitan) está implementado con
  el mismo razonamiento que el de mouse, pero no se pudo probar en
  dispositivo real ni en viewport angosto (ver PRODUCT.md, Accesibilidad)
  — confirmarlo en un teléfono antes de darlo por cerrado.
