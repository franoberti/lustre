# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Jugadores que buscan simuladores relajantes, sin presión ni límite de tiempo,
en la línea de Reshine o PowerWash Simulator. En esta etapa de desarrollo el
único "usuario" activo es el propio creador probando el prototipo en el
navegador, pero el rumbo declarado es publicarlo para jugadores reales (por
ejemplo itch.io o portfolio) más adelante.

## Product Purpose

Un prototipo jugable de restauración de objetos antiguos: tomar una pieza
vieja y limpiarla capa por capa (polvo, óxido, suciedad) hasta dejarla
restaurada, sin límite de tiempo ni presión. También es un proyecto de
exploración técnica — probar hasta dónde se puede llegar con este stack
(react-three-fiber + shader custom + zustand + framer-motion) — priorizando
un loop jugable completo y pulido por sobre contenido extra.

## Positioning

Identidad visual, nombres y assets propios: nada de arte ni marca de juegos
existentes. Un solo objeto restaurable muy bien resuelto en vez de varios a
medio hacer.

## Operating Context

Se juega en el navegador de escritorio o mobile, sin login ni backend.
Interacción: click izquierdo (mouse) o un dedo (touch) + arrastrar limpia
la superficie del objeto (raycasting sobre una máscara pintada en tiempo
real); click derecho (mouse) o dos dedos (touch, con pellizco para zoom)
orbitan la cámara. No hay guardado de progreso entre sesiones todavía.

## Capabilities and Constraints

- Objeto restaurable actual: una tetera armada con geometría procedural
  (esferas, cilindros, toro), sin assets externos.
- Mecánica de limpieza: shader material custom que mezcla textura
  sucia/limpia según una máscara pintada en un canvas 2D usado como textura
  dinámica. El mismo shader distingue mate (sucio) de brillo metálico
  pulido (limpio) vía especular + fresnel + una textura de grano; bloom
  sutil (`@react-three/postprocessing`) sobre esos highlights.
- Una sola herramienta de limpieza (paño/cepillo) por ahora.
- Audio: sonido de frotado (mientras se limpia), click de UI y un
  arpegio al restaurar — todo sintetizado con Web Audio API (sin archivos
  de audio), mismo criterio "procedural primero" que texturas/geometría.
  Botón de silenciar siempre visible (esquina superior derecha).
- Sin múltiples objetos ni sistema de guardado — declarado explícitamente
  como próximos pasos, no implementado en esta versión.
- Reemplazo futuro planeado: modelos `.glb` reales de fuentes CC0 (Poly
  Haven, Kenney.nl) cargados con `useGLTF` de drei, en lugar de la geometría
  procedural.

## Brand Commitments

Nombre del juego: **Lustre**.

## Evidence on Hand

Ninguna todavía — todo el arte (texturas, geometría) es procedural,
generado por código. Sin referencias de terceros ni assets de licencia
restrictiva.

## Product Principles

- Un loop jugable completo y pulido gana siempre por sobre más contenido a
  medio terminar.
- Sin presión: nada de timers, puntajes ni fail states — la relajación es
  la mecánica central.
- Identidad propia: ni arte, ni nombres, ni mecánicas calcadas de juegos
  existentes.
- Priorizar shaders/mecánica custom por sobre atajos con librerías
  genéricas, como ejercicio técnico.

## Accessibility & Inclusion

Soporte táctil agregado (un dedo limpia, dos dedos orbitan/zoom;
`touch-action: none` evita que el navegador interprete el gesto como
scroll o zoom de página). No verificado en dispositivo real ni en un
viewport angosto — el entorno de desarrollo no pudo simular eso, así que
falta una pasada de prueba manual en un teléfono real. Pendiente aparte:
no hay soporte de teclado/lector de pantalla para la mecánica de limpieza
en sí (solo para los botones de UI, que sí tienen foco visible).
