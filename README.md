# Desenreda

Puzle de cuerdas en React, TypeScript, Motion y SVG. Usa Node 24 y ejecuta `npm ci` y `npm run dev`.

- `npm test` comprueba reglas, cruces, persistencia y 400 mezclas reproducibles.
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

El generador coloca parejas vecinas sobre una circunferencia, mueve un extremo cada vez a un hueco libre y conserva los movimientos inversos. Los límites de cruces y la longitud de mezcla están en src/generator.ts. Las pistas colocan extremos en su destino, usando un hueco temporal si quedan ciclos. Una pista puede aumentar los cruces temporalmente.

El almacenamiento local conserva semilla, historial, pistas y preferencias. La vibración depende del navegador y el dispositivo.

### Actualizaciones de la PWA

La aplicación comprueba versiones nuevas al arrancar, al recuperar el foco o la conexión y una vez por minuto en primer plano, sin reutilizar la caché HTTP del service worker. Si hay una nueva versión instalada, espera hasta la portada para recargar, conservando el progreso y los ajustes. No borra los datos locales y mantiene el funcionamiento sin conexión. `npm run test:pwa` reproduce la actualización con la caché HTTP de GitHub Pages.
