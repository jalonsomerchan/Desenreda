# Desenreda

Puzle de cuerdas en React, TypeScript, Motion y SVG. Usa Node 24 y ejecuta `npm ci` y `npm run dev`.

- `npm test` comprueba reglas, cruces, persistencia y 4.000 mezclas reproducibles y su resolución tras movimientos arbitrarios.
- `npm run lint` analiza el código.
- `npm run build` genera la PWA en dist. Publica el contenido en la raíz de un servidor HTTPS. En local puedes usar `npm run preview`.
- Tras compilar, ejecuta `npx playwright install chromium webkit` si faltan los navegadores y `npm run e2e`. Las pruebas inician su propio servidor en el puerto 4189.

## GitHub Pages

1. Vincula el repositorio local con el de GitHub si todavía no tiene remoto.
2. En **Settings → Pages → Build and deployment**, elige **GitHub Actions** como origen.
3. Sube el código a `master` con `git push -u origin master`. Si ya lo habías subido, abre **Actions → Publicar Desenreda en GitHub Pages → Run workflow** y selecciona `master`.

Cada push a `master` ejecuta el análisis de código y las pruebas unitarias, compila la PWA y publica solo `dist`. El flujo obtiene la ruta de GitHub Pages automáticamente. La URL aparece en el trabajo `deploy`. No hace falta subir `dist` al repositorio.

Para probar localmente la ruta de un proyecto llamado Desenreda, ejecuta ambos comandos y abre `http://localhost:4173/Desenreda/`.

```sh
PAGES_BASE_PATH=/Desenreda npm run build
PAGES_BASE_PATH=/Desenreda npm run preview
```

## Partidas

El inicio muestra una vista previa del tablero y permite continuar si queda una partida pendiente. La primera partida en Fácil usa la semilla 195. Las siguientes usan semillas aleatorias de 32 bits. Para reproducir un tablero en el motor llama a `generate(level, seed)`, con niveles del 0 al 3. La posición de cada extremo se representa por su índice de agujero. Los extremos consecutivos 0 y 1, 2 y 3, etc. forman cuerdas. Cada movimiento registra el extremo y su destino.

### Regla de hilos superpuestos

En las nuevas partidas, una cuerda queda bloqueada si cualquier otra pasa por encima de ella. Los dos extremos se oscurecen y muestran un candado; al tocarlos, se resaltan las cuerdas que la bloquean. Solo se puede mover una cuerda libre a un agujero vacío. Al moverla, queda por encima de las demás, como al levantar una cuerda real. El orden de abajo a arriba es el mismo que usa el SVG y la lógica.

El generador parte de parejas vecinas sin cruces y mezcla únicamente cuerdas libres, conservando movimientos inversos. Cada movimiento legal es reversible: al devolver un extremo, los cruces entre las demás cuerdas no han cambiado y la cuerda devuelta ya estaba libre antes del movimiento. El historial conserva una ruta certificada hasta la solución, incluso si el jugador toma un camino distinto. Las pistas prueban primero una ruta directa completa y legal; si no existe, usan la ruta certificada. Pueden aumentar los cruces temporalmente. Los límites y longitud de mezcla están en src/generator.ts.

Las partidas guardadas de versiones anteriores mantienen su tablero, sus movimientos y las reglas originales hasta que se inicie una nueva partida. No se pierde progreso con la actualización.

El almacenamiento local conserva semilla, historial, pistas y preferencias. La vibración depende del navegador y el dispositivo.

### Actualizaciones de la PWA

La aplicación comprueba versiones nuevas al arrancar, al recuperar el foco o la conexión y una vez por minuto en primer plano, sin reutilizar la caché HTTP del service worker. Si hay una nueva versión instalada, espera hasta la portada para recargar, conservando el progreso y los ajustes. No borra los datos locales y mantiene el funcionamiento sin conexión. `npm run test:pwa` reproduce la actualización con la caché HTTP de GitHub Pages.

## Analítica agregada

Analítica de juego: contamos aperturas, acciones y resultados agregados, además del tipo de dispositivo y navegador. No guardamos tu IP, User-Agent completo ni identificadores en la analítica, ni usamos cookies de medición. Respetamos DNT y GPC del navegador. Los eventos solo se envían desde el dominio HTTPS oficial; la red o el bloqueador de privacidad nunca impiden jugar. No se mide a personas únicas.
