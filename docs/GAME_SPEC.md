# Especificación del Juego: MARCO EN EL PARQUE

## 1. Visión General y Restricciones Técnicas
- **Género:** Dungeon crawler arcade 2D vista cenital estilo *Gauntlet* (Action-RPG para 1 jugador), adaptado a un niño de 4 años.
- **Idioma del juego:** 100% de los textos visibles en pantalla (título, botones, alertas, HUD) en **español infantil y natural**.
- **Objetivo de rendimiento:** Debe ejecutarse a 60 FPS estables en Google Chrome en un portátil Windows con pocos recursos (CPU/GPU modesta).
  - Usar Canvas 2D nativo sin sombras CSS pesadas ni filtros `ctx.filter` por fotograma.
  - Pre-renderizar los SVG de `assets/sprites/` en canvases offscreen al arrancar.
  - Reutilizar arrays (object pooling) para partículas y proyectiles para evitar pausas del recolector de basura.
  - Limitar el escalado de `devicePixelRatio` a un máximo de `1.5` para no sobrecargar el renderizado en GPU integrada.

## 2. Tono y Regla de "Cero Violencia"
- Ningún animal muere ni sufre daño. Al recibir suficientes bolsitas de fruta, se quedan llenos y contentos, sueltan corazones/estrellitas flotantes y salen felices de la pantalla.
- **Sin Game Over frustrante:** Si la energía llega a 0, aparece una pantalla amable "¡Hora de una mini siesta!" con Marco descansando y un botón enorme "SEGUIR JUGANDO" que recarga la energía en el mismo nivel sin perder el progreso.

## 3. Protagonista y Habilidades
- **Marco (`marco_trike.svg`):** Se mueve en 8 direcciones (o 360° en táctil/trackpad) con movimiento suave y *corner-sliding* en las esquinas de los setos para que nunca se quede atascado.
- **Ataque principal (Bolsitas de fruta - `fruit_pouch.svg`):**
  - Proyectiles grandes, rápidos, girando en el aire con salpicadura naranja/amarilla al impactar.
  - **Auto-apuntado suave:** Corrige ligeramente el ángulo hacia el animal más cercano en la dirección a la que mira Marco.
  - **Modo Disparo Automático (ON por defecto):** Botón visible en el HUD ("Auto: SÍ/NO"). Cuando está activo, Marco lanza fruta automáticamente al animal o nido cercano mientras el niño solo se preocupa de conducir.
- **Magia estilo Gauntlet ("¡El Timbre Mágico!"):**
  - Al recoger "Zumos Mágicos" (`magic_juice.svg`) se acumulan cargas.
  - Al activar el timbre, suena un "ring-ring" real de bicicleta y sale una onda expansiva arcoíris que alimenta y calma instantáneamente a todos los animales en pantalla.

## 4. Salud como Reloj ("Energía de Merienda")
- Empieza en **100** y desciende muy despacio con el tiempo (**1 punto cada 2,5 segundos**).
- Si un animal choca con el carrito: resta **8 puntos**, otorga **2 segundos de invulnerabilidad** con parpadeo protector y empuja suavemente hacia atrás a los animales cercanos para evitar encierros.
- **Aviso estilo Gauntlet:** Al bajar del 30%, suena un aviso simpático, el icono de fruta late, aparece el mensaje "¡Marco necesita merienda!" y una flecha flotante apunta hacia la comida más cercana del mapa.
- **Coleccionables generosos:** Manzanas y galletas (+25 energía), Zumos Mágicos (+1 carga de timbre), Llaves de juguete de colores (abren vallas del mismo color) y estrellas de parque (confeti y puntos).

## 5. Animales del Parque y Generadores (Spawners)
Los generadores crean animales lentamente (con límite máximo de enemigos simultáneos en pantalla: 8 en Nivel 1, subiendo gradualmente hasta 14) y se transforman en flores con corazones tras 3 impactos de fruta:
- **Madriguera -> Ratones:** pequeños y curiosos, velocidad lenta (1 impacto).
- **Árbol/Caseta -> Palomas y pajaritos:** revolotean suavemente hacia Marco (1 impacto).
- **Roca -> Tortugas:** muy lentas, rebotan al esconderse en el caparazón (2 impactos).
- **Estanque -> Cisnes blancos:** patrullan cerca del agua y avanzan graznando (2 impactos).
- **Cisne Negro (Mini-jefe estilo "Muerte" de Gauntlet):** aparece desde el Nivel 3; más grande, persigue a velocidad moderada haciendo "¡HONK!" y quita 12 de energía al tocar, pero se marcha feliz tras 4 bolsitas o 1 Timbre Mágico.

## 6. Niveles (Laberintos de Parque)
- **5 niveles diseñados a mano** con dificultad progresiva + modo infinito al completar los 5.
- Pasillos anchos (mínimo 2,5 veces el ancho del carrito), muros de setos verdes claros, suelos de losas/arena, bancos, fuentes y vallas cerradas con llave.
- **Meta de cada nivel:** Un gran Tobogán brillante (`exit_slide.svg`) que dispara confeti y una fanfarria alegre al cruzarlo.

## 7. Controles Híbridos (Táctil + Teclado + Trackpad sencillo)
Implementar un sistema unificado basado en `Pointer Events` que se adapte automáticamente al último dispositivo usado:
1. **Teclado:** Flechas o WASD para conducir; Espacio para lanzar fruta; Enter, Shift o E para el Timbre Mágico.
2. **Pantalla táctil (Windows Touch):**
   - Al detectar toque, mostrar un joystick virtual flotante grande en la zona inferior izquierda y dos botones circulares gigantes a la derecha (icono de fruta e icono de timbre), soportando multitouch simultáneo.
   - Bloquear gestos del navegador (`touch-action: none`, sin zoom por doble toque ni menú contextual con clic largo).
3. **Trackpad sencillo / Ratón (pensado para manos de 4 años):**
   - Mantener pulsado o mover el puntero en modo "Seguir al puntero" (botón opcional o simplemente mantener un clic suave en cualquier lugar del mapa para que el carrito avance suavemente hacia el cursor), sin exigir arrastrar y pulsar dos botones a la vez.
   - Botón grande clicable en pantalla para el Timbre Mágico.

## 8. HUD y Audio Sintetizado
- **HUD grande y visual (casi sin lectura):**
  - Arriba izquierda: Barra ancha "Energía de Merienda" con icono grande de fruta.
  - Arriba centro: Etiqueta "Nivel X" y botón de Pausa/Sonido.
  - Arriba derecha: Iconos grandes de Llaves, cargas de Timbre Mágico y toggle "Disparo Auto".
- **Web Audio API (sin archivos MP3):** Melodía de parque muy suave y alegre (silenciable), "plop/splash" de fruta, "ring-ring" de timbre de bici, píos/graznidos graciosos, mordisco de comida y fanfarria de victoria.
