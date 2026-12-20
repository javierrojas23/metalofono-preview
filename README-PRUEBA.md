# Metalófono PWA V13 — paquete de prueba R2

Esta variante mantiene las bibliotecas, el motor SpessaSynth, los canales MIDI y los instrumentos de la V13 original. El SoundFont MuseScore General SF3 se solicita desde R2 para evitar incluir casi 40 MB en la carpeta de despliegue.

## Ruta prevista

Publicar el contenido de esta carpeta en `public/metalofono/` del sitio Astro para servirlo en `https://javierrojas.cl/metalofono/`.

## SoundFont y CORS

La aplicación solicita el banco desde:

`https://recursos.javierrojas.cl/metalofono/MuseScore_General.sf3`

La descarga directa en Safari no demuestra por sí sola que JavaScript pueda leer el archivo. El bucket/CDN de R2 debe responder con CORS permitiendo el origen `https://javierrojas.cl` (y `http://localhost:8000` para pruebas locales), método `GET`, encabezado `Range` si se utiliza y encabezados de respuesta necesarios. La solicitud usa `mode: cors` y no envía credenciales.

## Caché y funcionamiento sin conexión

El Service Worker usa la caché `metalofono-pwa-v14-r2`. Precarga los archivos locales de la aplicación, pero no el SF3 remoto. Por ello, la primera inicialización del motor de audio requiere conexión. Una vez descargado el SoundFont, este paquete no implementa almacenamiento persistente propio del SF3; no debe anunciarse aún como audio disponible sin conexión.

## Prueba local

Desde esta carpeta ejecutar:

`python3 -m http.server 8000`

Abrir `http://localhost:8000` y probar carga de MIDI, selección de canales, programas GM y percusión. Para instalar como PWA en la URL final, el despliegue debe servirse bajo `/metalofono/` con HTTPS.

## Alcance

Paquete experimental. No modifica la versión publicada ni Un Caracol. No se considera validado el audio en iPhone hasta realizar pruebas reales en Safari/iOS y confirmar CORS de R2.
