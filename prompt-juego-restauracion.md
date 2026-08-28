# Prompt para Claude Code — Juego web de restauración 3D (inspirado en Reshine)

Pegá todo este documento como prompt inicial en una carpeta de proyecto nueva.

## Contexto y objetivo

Quiero que armes, desde cero, un prototipo jugable en el navegador de un juego de restauración de objetos antiguos, en la línea de simuladores relajantes como *Reshine* o *PowerWash Simulator*, pero con identidad visual propia: nombres, objetos y assets originales, sin copiar marca ni arte de ningún juego existente. La mecánica central es tomar un objeto viejo (por ejemplo una tetera, una lámpara o una radio antigua), y limpiarlo capa por capa —sacando polvo, óxido y suciedad— hasta dejarlo restaurado, sin límite de tiempo ni presión.

Es un proyecto para explorar hasta dónde se puede llegar con este stack, así que priorizá tener un loop jugable completo y pulido antes que meter contenido extra. Preferí un solo objeto restaurable muy bien resuelto a tres objetos a medio hacer.

## Stack técnico

Usá Vite + React + TypeScript como base. Para la escena 3D, react-three-fiber junto con drei (para cámaras orbitales, loaders de modelos, helpers de iluminación y post-procesado). Para las animaciones de interfaz (transiciones de pantalla, aparición de paneles, micro-interacciones de botones) usá framer-motion — no lo uses para nada dentro del canvas 3D, ahí todo se anima con el propio sistema de react-three-fiber (useFrame, spring libraries como @react-spring/three si hace falta). Para estilos de la interfaz usá Tailwind CSS, y para componentes de UI ya armados (paneles, botones, modales) apoyate en la librería de componentes de 21st.dev (basada en shadcn/ui) en vez de escribirlos desde cero, adaptando estilos a la identidad visual del juego. Para manejo de estado global (progreso de limpieza, objeto seleccionado, herramienta activa) usá zustand, que es liviano y se lleva bien con este stack.

Dependencias esperadas en el `package.json`: `three`, `@react-three/fiber`, `@react-three/drei`, `framer-motion`, `zustand`, `tailwindcss`, y lo que corresponda de shadcn/ui o los componentes que traigas de 21st.dev.

## Skills de diseño a aplicar

Antes de escribir la interfaz visual, instalá y corré la skill impeccable (`npx impeccable install`, después `/impeccable init` para generar PRODUCT.md y DESIGN.md con el contexto del proyecto). Usala para definir la dirección visual inicial y para pasar `/impeccable audit` o `/impeccable critique` sobre las pantallas de menú una vez armadas, antes de darlas por terminadas. Si te sirve como punto de partida más armado para paleta y tipografía, complementá con la skill ui-ux-pro-max-skill para generar el sistema de diseño base (colores, fuentes, spacing) del juego — pero no instales encima otras skills de "taste" (como emilkowalski/skills o taste-skill de leonxlnx), para no terminar con instrucciones de diseño contradictorias entre sí. La estética general que busco es cálida y hogareña, algo old-school/vintage, con iluminación suave — nada de dark mode corporativo ni glassmorphism genérico de SaaS.

## Mecánica de limpieza (el corazón del prototipo)

El objeto a restaurar se muestra en el centro de la escena con una textura "sucia" (polvo/óxido) superpuesta sobre su textura "limpia" real. La limpieza funciona con una máscara: cuando el jugador pasa la herramienta activa (empezá con una sola, tipo paño o cepillo) sobre la superficie del objeto, se pinta en tiempo real sobre una textura de máscara (un canvas 2D usado como textura dinámica, o un render target), y un shader material personalizado usa esa máscara para mezclar entre la textura sucia y la limpia en cada punto de la superficie. A medida que el jugador cubre más superficie, se actualiza un porcentaje de progreso global. Cuando llega al 100%, se dispara un estado de "objeto restaurado" con una pequeña celebración (animación con framer-motion o con post-procesado sutil, nada estridente).

La cámara debe poder orbitar alrededor del objeto (con los controles de drei, OrbitControls, pero limitados para no permitir ver el objeto desde ángulos raros ni alejarse demasiado), y el raycasting para detectar dónde impacta la herramienta sobre la superficie tiene que ser preciso incluso cuando el objeto rota.

## Assets 3D

Para el prototipo, no dependas de assets pagos ni de bancos con licencia restrictiva. Como primera versión, generá el objeto restaurable con geometría procedural simple de Three.js (combinando primitivas: cilindros, esferas, toros) en vez de un modelo importado, para no bloquear el desarrollo esperando assets externos. Dejá preparada la estructura para que más adelante se puedan reemplazar por modelos `.glb` reales tomados de fuentes CC0 como Poly Haven o Kenney.nl (cargados con el `useGLTF` de drei), documentando en el código dónde iría ese reemplazo.

## Alcance del prototipo (MVP)

Necesito, como mínimo: una pantalla de inicio con el nombre del juego y un botón para empezar, la escena 3D jugable con el objeto y la mecánica de limpieza funcionando de punta a punta, un indicador de progreso visible, una pantalla de "restaurado" al llegar al 100% con opción de reiniciar, y que todo el flujo de UI (transiciones entre pantallas, aparición de paneles) esté animado con framer-motion. No hace falta sonido, múltiples objetos, ni sistema de guardado en esta primera versión — dejalo mencionado como próximos pasos al final del desarrollo, pero no lo implementes todavía.

## Estructura de carpetas sugerida

Organizá el código en algo como `src/scenes` para la escena 3D y sus componentes, `src/components/ui` para los paneles e interfaz (React normal, no r3f), `src/shaders` para el material custom de limpieza (vertex/fragment shader o shaderMaterial de drei), `src/state` para el store de zustand, y `public/textures` para las texturas sucia/limpia del objeto.

## Cómo avanzar

Empezá armando el scaffold del proyecto e instalando dependencias, después la escena 3D mínima con el objeto procedural y la cámara orbital, luego la mecánica de máscara y el shader de limpieza (esta es la parte más delicada, tomate el tiempo que haga falta y probala a fondo), y por último la interfaz alrededor (pantallas, transiciones, HUD de progreso), aplicando las skills de diseño mencionadas sobre esa capa de UI. Al terminar cada etapa, corré el proyecto y confirmame que anda antes de seguir a la siguiente.
