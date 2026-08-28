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

Se juega en el navegador de escritorio, sin login ni backend. Interacción
con mouse: click izquierdo + arrastrar limpia la superficie del objeto
(raycasting sobre una máscara pintada en tiempo real), click derecho +
arrastrar orbita la cámara. No hay guardado de progreso entre sesiones
todavía.

## Capabilities and Constraints

- Objeto restaurable actual: una tetera armada con geometría procedural
  (esferas, cilindros, toro), sin assets externos.
- Mecánica de limpieza: shader material custom que mezcla textura
  sucia/limpia según una máscara pintada en un canvas 2D usado como textura
  dinámica.
- Una sola herramienta de limpieza (paño/cepillo) por ahora.
- Sin sonido, sin múltiples objetos, sin sistema de guardado — declarado
  explícitamente como próximos pasos, no implementado en esta versión.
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

No se estableció ningún requisito específico todavía. Nota abierta: la
limpieza depende de distinguir click izquierdo/derecho del mouse, lo cual
no es accesible para trackpad/touch ni para lectores de pantalla —
pendiente de revisar en una futura pasada.
