# 🚲 Marco en el Parque

Juego arcade 2D de vista cenital estilo *Gauntlet* diseñado especialmente para **niños y niñas de 4 años**, optimizado para ejecutarse a **60 FPS estables** en Google Chrome incluso en portátiles Windows de pocos recursos.

Construido al 100% con tecnologías web ligeras y sin dependencias externas: **HTML5 Canvas 2D**, **CSS3**, **JavaScript ES6 modular**, **17 sprites SVG vectoriales** y **Web Audio API** procedural (sin frameworks, sin WebGL y sin archivos MP3).

---

## ✨ Características principales

- **Tono 100% amable y cero violencia:** Ningún animal sufre daño. Cuando reciben suficientes bolsitas de puré de fruta, se llenan de alegría, sueltan corazones y estrellas y se marchan contentos.
- **Sin *Game Over* frustrante:** Si la energía llega a 0 aparece la pantalla amable **"¡Hora de una mini siesta!"** con un botón enorme **"SEGUIR JUGANDO"** que recarga toda la energía en el mismo nivel sin perder el progreso.
- **Disparo Automático activado por defecto (`Auto: SÍ/NO`):** Marco lanza fruta automáticamente hacia el animal o nido cercano para que un niño de 4 años pueda concentrarse solo en conducir (con auto-apuntado suave también en disparo manual).
- **Movimiento con *corner-sliding*:** Pasillos anchos (mínimo 3 tiles) y deslizamiento automático en las esquinas de los setos para que el triciclo nunca se quede atascado.
- **Controles híbridos automáticos:** Teclado, pantalla táctil multitouch y trackpad/ratón sencillo.
- **5 niveles hechos a mano + Modo Infinito** con llaves/vallas de colores, el **Timbre Mágico** (onda arcoíris) y el **Cisne Negro** como mini-jefe desde el Nivel 3.
- **100% offline y portable:** Funciona tanto con servidor local como en un **único archivo HTML autocontenido** (`dist/marco-en-el-parque.html`).

---

## 🎮 Cómo se juega

### Objetivo
Recorre cada parque con Marco en su triciclo, alimenta a los animales hambrientos con bolsitas de puré de fruta, recoge llaves de colores para abrir las vallas del mismo color y llega hasta el **Tobogán brillante** para celebrar la victoria y pasar al siguiente parque.

### Mecánicas clave
- **Energía de Merienda ("Salud como reloj"):** Empieza en **100** y desciende despacio (**1 punto cada 2,5 segundos**).
  - Comer una **manzana** o una **galleta** recupera **+25 de energía**.
  - Si un animal choca con el carrito, resta **8 puntos** (**12** el Cisne Negro), otorga **2 segundos de invulnerabilidad** parpadeante y empuja suavemente hacia atrás a los animales cercanos para evitar encierros.
  - Al bajar del **30%**, aparece el aviso **"¡Marco necesita merienda!"**, el icono de fruta late y una **flecha guía** señala hacia la comida más cercana.
- **¡El Timbre Mágico!:** Recoge **Zumos Mágicos** para acumular cargas. Al tocar el timbre, suena un *"ring-ring"* real de bicicleta y sale una **onda expansiva arcoíris** que alimenta y calma instantáneamente a todos los animales en pantalla (incluido el Cisne Negro).
- **Llaves y vallas de colores:** Recoge la llave **amarilla**, **roja** o **azul** y acércate a la valla del mismo color para abrirla automáticamente.

### Animales y generadores del parque

| Elemento | Origen / Nido | Bolsitas necesarias | Comportamiento |
| :--- | :--- | :---: | :--- |
| **Ratón** | Madriguera | 1 | Pequeño, curioso y lento |
| **Paloma / Pajarito** | Árbol | 1 | Revolotean suavemente hacia Marco |
| **Tortuga** | Roca | 2 | Muy lenta; rebota graciosamente en su caparazón al 1.er toque |
| **Cisne blanco** | Estanque | 2 | Patrulla cerca del estanque y se acerca suavemente |
| **Cisne negro (Mini-jefe)** | Desde el Nivel 3 | 4 *(o 1 Timbre Mágico)* | Más grande, persigue haciendo *"¡HONK!"*, resta 12 al chocar y regala una manzana al quedar feliz |
| **Generadores (Nidos)** | Madriguera, árbol, roca y estanque | 3 | Se transforman en flores con corazones y dejan una estrella |

### Progresión de niveles
1. **Nivel 1 — El Jardín de las Merendolas** *(máx. 8 animales, parque abierto de bienvenida)*
2. **Nivel 2 — El Parque de la Llave Dorada** *(máx. 10 animales, llave y valla amarilla)*
3. **Nivel 3 — La Laguna del Cisne Negro** *(máx. 11 animales, llave/valla roja y aparición del Cisne Negro)*
4. **Nivel 4 — El Laberinto de Colores** *(máx. 13 animales, llaves amarilla y azul + Cisne Negro)*
5. **Nivel 5 — La Gran Fiesta del Parque** *(máx. 14 animales, las 3 llaves de colores + Cisne Negro)*
6. **Modo Infinito (Niveles 6+):** Se desbloquea al completar el Nivel 5 para seguir jugando indefinidamente.

---

## 🕹️ Controles

El juego detecta automáticamente el último dispositivo usado:

| Dispositivo | Movimiento | Lanzar fruta | Timbre Mágico | Disparo Auto | Pausa |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Mando PlayStation DualShock 4** | Palanca izquierda *(360°, deadzone 0,25)* o Cruceta D-Pad | `X` *(mantener; también inicia/reanuda)* | Gatillo `R2` *(con vibración suave)* | `Cuadrado` o `Triángulo` | `OPTIONS` |
| **Teclado** | `Flechas` o `WASD` | `Espacio` *(o automático ON)* | `Enter`, `Shift` o `E` | Botón `Auto` en HUD | `P` o `Esc` |
| **Pantalla táctil (Windows Touch / Tablet)** | Joystick virtual flotante (mitad izquierda) | Botón circular gigante naranja (derecha) | Botón circular gigante morado (derecha) | Botón `Auto` en HUD | Botón `⏸` arriba |
| **Trackpad / Ratón sencillo** | **Mantén pulsado** en cualquier punto del mapa para avanzar hacia el cursor | Automático ON *(o `Espacio`)* | Botón flotante gigante **"TIMBRE"** (abajo a la derecha) o icono del HUD | Botón `Auto` en HUD | Botón `⏸` arriba |

> **Consejo para peques de 4 años:** Deja el botón **`Auto: SÍ`** activado en la esquina superior derecha para que solo tenga que mover el triciclo con las flechas, el dedo o manteniendo pulsado el trackpad.

---

## 🚀 Cómo ejecutar el juego (todas las variantes y dispositivos)

### Variante 1 — Archivo único autocontenido *(sin servidor, sin internet, cualquier PC)*
La forma más sencilla de compartirlo o dejarlo en el escritorio de un portátil:

1. Localiza el archivo ya empaquetado: **`dist/marco-en-el-parque.html`** (~244 KB).
2. Haz **doble clic** para abrirlo directamente en **Google Chrome** (o Edge / Safari / Firefox).
3. Funciona en **Windows, macOS, Linux y ChromeOS** sin instalar nada ni tener conexión a internet.

---

### Variante 2 — Windows en modo aplicación a pantalla completa (`JUGAR_MARCO.bat`)
Pensada para abrir el juego en un portátil Windows con un solo doble clic, **sin barra de direcciones ni botones del navegador que distraigan al niño**:

1. Descarga o clona esta carpeta en el portátil Windows.
2. Haz **doble clic en `JUGAR_MARCO.bat`** (puedes crear un acceso directo en el Escritorio).
3. El script detecta automáticamente el mejor servidor disponible en el equipo (sin instalar nada):
   1. **Python 3** (`py -3` o `python`)
   2. **Node.js** (servidor HTTP integrado sin paquetes externos)
   3. **PowerShell integrado en Windows** (`System.Net.HttpListener`, incluido en Windows 10/11)
4. Abre **Google Chrome** automáticamente en modo aplicación maximizado (`--app=http://localhost:8080 --start-maximized`).
5. Al terminar de jugar, cierra la ventana del servidor.

---

### Variante 3 — Servidor local de desarrollo (macOS, Linux y Windows)

Desde la raíz del proyecto:

- **macOS / Linux (con Python 3):**
  ```bash
  python3 -m http.server 8000
  ```
- **Windows (con Python 3):**
  ```bat
  py -m http.server 8000
  ```
- **Con Node.js (sin instalar dependencias):**
  ```bash
  npx --yes serve . -l 8000
  ```

Después abre **`http://localhost:8000`** en Google Chrome.

---

### Variante 4 — Tablets y móviles (Android / iPad / iPhone)

Tienes dos formas de jugar desde una tablet o móvil:

1. **Por red local (Wi-Fi de casa):**
   - En tu PC o Mac, arranca el servidor escuchando en la red local:
     ```bash
     python3 -m http.server 8000 --bind 0.0.0.0
     ```
   - Consulta la IP local de tu equipo (por ejemplo `192.168.1.35`) y abre `http://192.168.1.35:8000` en Chrome (Android) o Safari (iPad/iPhone).
   - Al tocar la pantalla aparecerán automáticamente el joystick flotante y los botones gigantes multitouch.
2. **Offline con el archivo único:**
   - Copia `dist/marco-en-el-parque.html` a la tablet (por cable, AirDrop o Drive) y ábrelo en el navegador.

---

### Variante 5 — Publicar en GitHub Pages (jugar desde cualquier navegador)

Al ser un proyecto 100% estático:
1. Sube este repositorio a GitHub.
2. Ve a **Settings → Pages → Build and deployment**.
3. Selecciona **Deploy from a branch**, elige tu rama principal (`main`) y la carpeta **`/ (root)`**.
4. Guarda y en un minuto el juego estará disponible online en `https://<tu-usuario>.github.io/<nombre-del-repo>/`.

---

## 🛠️ Reempaquetar el archivo único y revisar sprites

Si modificas niveles, lógica, estilos o sprites SVG y quieres actualizar `dist/marco-en-el-parque.html`, ejecuta cualquiera de los dos empaquetadores incluidos (ambos generan una salida idéntica sin dependencias):

```bash
# Opción Node.js (Windows / macOS / Linux)
node build_singlefile.js

# Opción Python 3 (macOS / Linux)
python3 build_singlefile.py

# Opción Python 3 (Windows)
py build_singlefile.py
```

Para revisar visualmente los 17 sprites SVG sobre césped claro (a `64 px`, `96 px` y `128 px`), abre `sprite_preview.html` desde el servidor local (`http://localhost:8000/sprite_preview.html`).

---

## 📁 Estructura del proyecto

```text
marco-en-el-parque/
├── index.html                    # Documento principal y HUD infantil
├── JUGAR_MARCO.bat               # Lanzador 1-clic para Windows (Chrome --app)
├── build_singlefile.js           # Empaquetador autocontenido (Node.js)
├── build_singlefile.py           # Empaquetador autocontenido (Python 3)
├── sprite_preview.html           # Visor rápido de los 17 sprites SVG
├── css/
│   └── styles.css                # Layout 100vw x 100dvh, táctil y modales ligeros
├── js/
│   ├── main.js                   # Bucle fixed timestep 60 FPS, flujo de pantallas y HUD
│   ├── config.js                 # Dificultad para 4 años y límites de rendimiento
│   ├── levels.js                 # Los 5 parques + Modo Infinito, vallas y corner-sliding
│   ├── entities.js               # Marco, animales, Cisne Negro, spawners y object pooling
│   ├── input.js                  # Control híbrido unificado (teclado, táctil, trackpad)
│   ├── renderer.js               # Canvas 2D con caché offscreen de SVG/tiles y culling
│   └── audio.js                  # Sintetizador Web Audio API (melodía + SFX)
├── assets/
│   ├── sprites/                  # 17 sprites SVG vectoriales (viewBox 0 0 128 128)
│   └── reference/
│       └── marco_ref.jpg         # Fotografía de referencia del protagonista
├── dist/
│   └── marco-en-el-parque.html   # Versión autocontenida lista para doble clic
└── docs/
    └── GAME_SPEC.md              # Especificación completa de diseño
```

---

## ⚡ Decisiones técnicas de rendimiento

Pensado para portátiles Windows modestos con GPU integrada:
- **Caché offscreen al inicio:** Los 17 SVG, los tiles del parque, las vallas de colores y las llaves tintadas se rasterizan una sola vez al arrancar en `OffscreenCanvas` (con respaldo a `<canvas>`).
- **Sin filtros costosos:** Cero `ctx.filter`, cero `backdrop-filter` y cero `blur` CSS por fotograma.
- **Object pooling:** Arrays pre-asignados para proyectiles (40) y partículas (220) evitando pausas del recolector de basura.
- **Escalado controlado:** `devicePixelRatio` limitado a `1.5` máximo y *viewport culling* para dibujar únicamente los tiles visibles en cámara.
- **Audio 100% procedural:** Melodía de parque y efectos generados en tiempo real con `AudioContext` sin descargas ni decodificación de MP3.
