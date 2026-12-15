# Rush

Juego de carreras arcade con vista desde arriba, ambientado en Concepción, Chile. Hasta 2 jugadores en pantalla dividida y 6 corredores controlados por la computadora (8 por carrera). Todo el arte es pixel art hecho en código.

## Requisitos

- Node.js 20 o superior
- Un navegador moderno (Chrome, Edge, Firefox o Safari)

## Instalar y jugar

```bash
npm install
npm run dev        # abre http://localhost:3001
```

Versión de producción:

```bash
npm run build      # genera dist/
npm run preview    # sirve dist/ en http://localhost:4173
```

`dist/` es estático (rutas relativas), así que se puede abrir desde cualquier servidor web.

## Jugar desde el escritorio

### Descargar la app

Cada cambio en `main` publica los instaladores en [Releases › app](https://github.com/vndrescollao/platanus-arcade/releases/tag/app):

| Equipo | Archivo |
| --- | --- |
| Mac con chip Apple (M1 o posterior) | [Rush-mac-arm64.dmg](https://github.com/vndrescollao/platanus-arcade/releases/download/app/Rush-mac-arm64.dmg) |
| Mac con Intel | [Rush-mac-x64.dmg](https://github.com/vndrescollao/platanus-arcade/releases/download/app/Rush-mac-x64.dmg) |
| Windows | [Rush-windows.exe](https://github.com/vndrescollao/platanus-arcade/releases/download/app/Rush-windows.exe) |
| Linux | [Rush-linux.AppImage](https://github.com/vndrescollao/platanus-arcade/releases/download/app/Rush-linux.AppImage) |

En Mac: abre el `.dmg` y arrastra **Rush** a Aplicaciones. La app no está firmada con una cuenta de Apple Developer, así que la primera vez macOS la bloquea: abre **Ajustes del Sistema › Privacidad y seguridad**, baja hasta el aviso de Rush y pulsa **Abrir igualmente**. Si dice que la app "está dañada", ejecuta una vez en Terminal:

```bash
xattr -dr com.apple.quarantine "/Applications/Rush.app"
```

La app abre a pantalla completa. F11 o Cmd+Ctrl+F sale o vuelve a pantalla completa, y Cmd+Q cierra. Los mandos PS4/PS5 funcionan igual que en el navegador (presiona un botón para que se detecten).

### Versión web

Cada cambio en `main` también se publica en https://vndrescollao.github.io/platanus-arcade/. En Safari (macOS Sonoma o posterior) puedes usar **Archivo › Añadir al Dock** para tenerla como app; en Chrome, el ícono de instalar en la barra de direcciones hace lo mismo.

### Construir la app en tu equipo

```bash
npm install
npm run app          # abre el juego en una ventana de escritorio (Electron)
npm run dist:mac     # genera release/Rush-mac-arm64.dmg y -x64.dmg (solo en macOS)
npm run dist:win     # instalador de Windows
npm run dist:linux   # AppImage de Linux
npm run test:app     # abre la app, revisa errores y guarda una captura en e2e-shots/app.png
```

Una app construida en tu propio Mac no pasa por el bloqueo de macOS. El ícono sale de `scripts/icon.html` (pixel art de Poker); para regenerarlo, corre `npm run dev` y luego `node scripts/icon.mjs`.

## Controles

| Acción | Jugador 1 (teclado) | Jugador 2 (teclado) | Mando PS4/PS5 |
| --- | --- | --- | --- |
| Acelerar / frenar | W / S | ↑ / ↓ | R2 o Cruz / L2 o Cuadrado |
| Girar | A / D | ← / → | Stick izquierdo o cruceta |
| Derrape (mini turbo) | Shift izq. o E | Shift der. o . | R1 / L1 |
| Usar comodín | Q o Espacio | / o R | Círculo o Triángulo |
| Aceptar en menús | Espacio | / | Cruz |
| Volver | Escape u O | Retroceso o Y | Círculo |
| Pausa | Enter o Escape | 2 o Retroceso | Options |

En carrera, Círculo usa el comodín; en los menús, vuelve atrás. Por defecto, el primer mando conectado es el jugador 1 y el segundo, el jugador 2. En el garaje, el mando que presiona Cruz toma el lugar libre: si J1 juega con teclado, ese mando queda para J2. Se pueden mezclar teclado y mando. Presiona cualquier botón del mando para que el navegador lo detecte.

## Cómo se juega

- **Garaje:** cada jugador elige personaje y vehículo (Kart, TataMóvil, Sedán, Hatchback, Micro, Moto, Pickup) y lo arma con motor, ruedas, alerón, parapente, color y diseño. Las barras muestran velocidad, aceleración, manejo, peso, todoterreno y resistencia.
- **Circuitos:** en Concepción, Centro, Biobío y Cerro Caracol; en Valparaíso, Puerto (Muelle Prat, Plaza Sotomayor y el terminal de contenedores) y Cerros (Cerro Concepción, Paseo Gervasoni y Cerro Alegre) y Almendral (Avenida Argentina, el Congreso y la feria del Cardonal); en la Isla (ficticia, tropical), Playa (malecón, bahía de los botes y avenida de las palmas), Pueblo (mercado, plaza e iglesia) y Selva (camino del volcán, cascada y puente colgante); en Tokio, Shibuya (el cruce gigante, torres con letreros, la vía elevada y el callejón Yokocho), Asakusa (el templo con su puerta del farol, la calle de tiendas Nakamise y el río Sumida con cerezos) y Odaiba (la bahía, el puente colgante blanco y la rueda gigante). Cada uno tiene atajos. Modo carrera o copa, dificultad baja/media/alta, desgaste sí/no y número de vueltas.
- **Copa:** se arma sola con los circuitos que existan (con 3 o 4 hay una sola copa; con más, copas de 3 y una COPA TOTAL). Puntos por puesto 15-12-10-8-6-4-2-1. Tras cada carrera hay una tabla con los puntos de cada circuito, el total y quién subió o bajó; al final, podio. Empates: más victorias, luego mejor puesto en la última carrera.
- **Desgaste:** con desgaste activado, los choques bajan la vida del vehículo y su velocidad máxima. El comodín REPARAR la recupera.
- **Salida turbo:** acelera justo cuando aparece ¡YA!. Si aceleras demasiado pronto, el motor se ahoga.
- **Comodines (cajas en la pista):** TURBO, TURBO X3, SÚPER TURBO (invencible), ESCUDO, PROYECTIL, BUSCADOR, ACEITE, CONOS, TINTA (ciega a los de adelante), LLUVIA, REPARAR e IMÁN (roba el comodín del de adelante).
- **Rampas:** al saltar se abre el parapente. Se puede planear y girar en el aire.

## Sonido y música

Todo el audio es original y se sintetiza en vivo con Web Audio (no hay archivos de sonido), así que pesa casi nada y suena igual en el navegador y en la app de escritorio.

- **Música**: 16 temas originales. Menú PLAZA y resultados PODIO; cada circuito tiene su tema: Concepción con DIAGONAL, PUENTES, CERRO, COSTANERA, COLLAO y LAGUNA (synthwave, eurobeat, chiptune, house, drum and bass, synth pop); Valparaíso con PUERTO (vals marinero con acordeón), ASCENSOR (swing) y FERIA (cumbia); la Isla con OLAS (calypso), MERCADO (soca) y LIANAS (marimba y tambores); y NEÓN (Tokio) y NIEVE listos para los próximos mundos. El tema parte con la largada; en la vuelta final acelera y salta al coro.
- **Efectos**: motor distinto por vehículo y motor (con cambios de marcha, V8, turbo y eléctrico), derrape, ripio, choques, saltos y un sonido propio para usar y recibir cada uno de los 12 comodines.
- **Ajustes**: en el título, **SONIDO** abre volumen general, música y efectos (0 a 10, se guardan), y un selector para escuchar cada tema.
- Código: `src/audio/` (`core.js` mezcla y ajustes, `synth.js` sintetizadores, `sfx.js` efectos, `engine.js` motores, `songs.js` partituras, `music.js` secuenciador).

## Interfaz

Todas las pantallas usan el tema **Copihue** de `src/theme.js`: fondo de encaje rosado, paneles de papel con borde de festón, cintas para marcar la opción elegida, escarapelas en el HUD, corazones para vida y estadísticas, y copihues (la flor de Chile) como adorno. Para una pantalla nueva:

- Colores: `C` (números para Phaser) y `CSS` (textos `#rrggbb`). Jugador 1 rosado y jugador 2 morado en `PLAYER`.
- Texto: `txt()` de `src/ui.js`, con la fuente Tiny5 (OFL, en `src/assets/fonts/`) convertida a pixel art al cargar. Usa escala 2 para lo que se lee de lejos.
- Piezas: `themeBg`, `lacePanel`, `ribbon`, `rosette`, `vine` e `iconRow`. El título del juego está en `GAME_TITLE` y su logo se dibuja letra por letra (`logoPX`).
- Sin textos de apoyo debajo de los títulos y sin colores oscuros o grises.

## Pruebas

Con el servidor de desarrollo corriendo (`npm run dev`):

```bash
npm run test:e2e
```

La prueba usa Playwright con Chromium. Recorre los menús con teclado y con un mando PS simulado, corre carreras completas en los circuitos de Concepción y Valparaíso (1 y 2 jugadores) con piloto automático, prueba la pausa, revisa los resultados, mide FPS y falla si hay errores en la consola. Las capturas quedan en `e2e-shots/`.

## Estructura

- `src/main.js`: configuración de Phaser y escenas.
- `src/scenes/`: carga, título, garaje, selección de circuito, carrera, HUD (con minimapa y pausa) y resultados.
- `src/race/sim.js`: simulación de la carrera con paso fijo y semilla (física, IA, comodines y vueltas). No depende de Phaser, como base para el modo online.
- `src/world/`: registro de mundos (`worlds.js`, cada circuito dice en qué mundo corre), mapa de Concepción (`map.js`), de Valparaíso (`valpo.js` y su arte en `valpoart.js`) de la Isla (`isla.js` y `islaart.js`) y de Tokio (`tokio.js` y `tokioart.js`), pistas y superficies (`track.js`), dibujo del mapa por trozos (`render.js`, y `worldrender.js` para los mundos nuevos) y vida decorativa animada (`life.js`: gaviotas, botes, trenes, ascensor, tortugas, cascada, pétalos de cerezo, rueda gigante, destellos del agua).
- `src/gfx/lifesprites.js`: autos, micros y peatones (los mueve la simulación con los datos `life` de cada mundo).
- `src/theme.js` y `src/ui.js`: tema visual de la interfaz (ver Interfaz).
- `src/gfx/`: herramientas de pixel art, retratos, vehículos e íconos.
- `src/data/`: personajes, vehículos y piezas, comodines y circuitos.
- `src/input.js`: teclado y mandos (Gamepad API, mapeo estándar).
- `src/audio.js`: efectos y música generados con Web Audio.
