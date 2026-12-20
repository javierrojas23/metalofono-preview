# METALÓFONO LDM
### Instrumento musical virtual y recurso educativo digital

**Autor y titular de derechos:** Javier Andrés Rojas Rojas  
**Año de creación y publicación de esta versión:** 2026  
**Sitio web oficial:** https://javierrojas.cl/metalofono/  
**Repositorio de desarrollo y versión de revisión:** https://github.com/javierrojas23/metalofono-preview

---

## 1. Descripción de la obra

**Metalófono LDM** es una aplicación web progresiva (PWA) que implementa un instrumento musical virtual de láminas cromáticas. Fue concebida como recurso digital para la exploración sonora, la interpretación musical y el apoyo a actividades de enseñanza y aprendizaje.

La aplicación presenta un metalófono virtual de 25 láminas, con extensión de SOL5 a SOL7, y permite interactuar con cada lámina mediante pantallas táctiles o teclado de computador.

## 2. Funciones principales

- Interpretación directa de las láminas mediante interacción táctil o teclado QWERTY.
- Distribución compacta para dispositivos móviles, organizada para facilitar el uso del instrumento y la visualización simultánea de partituras.
- Modo independiente **«Tocar libremente»**, que presenta las láminas en su disposición cromática original y dispone de controles para ampliar o reducir la vista.
- Selección de sistemas de colores, incluidos Boomwhackers (LDM), Música en Colores (Estela Cabezas), Chroma-Notes y modo monocromático.
- Carga y reproducción de archivos MIDI.
- Carga y visualización de partituras en formato MusicXML, incluidos archivos XML y MXL compatibles.
- Reproducción, pausa, detención y ajuste de tempo.
- Selección del canal MIDI asociado al metalófono, con soporte para los 16 canales y tratamiento del canal 10 como percusión General MIDI.
- Controles de volumen y cambio de octava.
- Instalación como PWA en dispositivos y navegadores compatibles.

## 3. Funcionamiento general

La aplicación se ejecuta en un navegador web compatible. El usuario puede tocar las láminas directamente, cambiar la configuración visual y sonora, cargar archivos musicales compatibles y utilizar el visor de partituras.

Para la reproducción de archivos MIDI se utiliza el motor de síntesis y las bibliotecas integradas en el proyecto, junto con el banco de sonidos MuseScore General SF3. Para visualizar partituras MusicXML se utiliza OpenSheetMusicDisplay.

La aplicación puede instalarse como PWA cuando el navegador y el dispositivo ofrecen esa función. La disponibilidad de ciertas capacidades —por ejemplo, bloqueo de orientación, instalación o reproducción de audio— depende del sistema operativo y del navegador.

## 4. Tecnologías y componentes de terceros

El desarrollo utiliza tecnologías web estándar, entre ellas HTML, CSS y JavaScript, junto con APIs del navegador para interacción, audio y funcionamiento como PWA.

Entre los componentes de terceros utilizados se encuentran:

- **MuseScore General SF3**, banco de sonidos distribuido bajo licencia MIT.
- **spessasynth_lib 4.4.13** y **spessasynth_core 4.4.16**, bajo licencia Apache 2.0.
- **fflate 0.8.3**, bajo licencia MIT.
- **stb-vorbis 0.0.8**, bajo licencia MIT.
- **OpenSheetMusicDisplay 3.0.0**, utilizado para la visualización de partituras MusicXML y distribuido bajo licencia BSD-3-Clause.

Los avisos y copias de licencias de terceros se encuentran en `THIRD-PARTY-LICENSES.txt`, `LICENSE-MUSESCORE-GENERAL.txt`, `LICENSE-OPENSHEETMUSICDISPLAY.txt` y en los directorios de los componentes correspondientes. Las licencias de terceros se aplican exclusivamente a sus respectivos componentes y no conceden derechos sobre la obra original Metalófono LDM.

## 5. Autoría y propiedad intelectual

La aplicación **Metalófono LDM** es una creación de Javier Andrés Rojas Rojas. La obra comprende, entre otros elementos originales, la concepción del instrumento virtual, su organización funcional, la interfaz, la experiencia de interacción, la adaptación pedagógica, los recursos gráficos propios y el código desarrollado específicamente para la aplicación.

© 2026 Javier Andrés Rojas Rojas. Todos los derechos reservados.

La obra se encuentra amparada por la Ley N.º 17.336 sobre Propiedad Intelectual de Chile. La inscripción ante el Departamento de Derechos Intelectuales (DDI) se encuentra pendiente de asignación de número.

## 6. Licencia y condiciones de uso

Se autoriza el acceso y uso gratuito de Metalófono LDM exclusivamente mediante su ejecución directa en el sitio web oficial del autor:

**https://javierrojas.cl/metalofono/**

No se autoriza, sin consentimiento previo y por escrito del autor:

- Copiar o reproducir la aplicación o sus componentes originales.
- Descargar, reutilizar o redistribuir el código fuente o los recursos originales.
- Modificar, adaptar o crear obras derivadas a partir de la aplicación.
- Publicar, alojar o poner a disposición copias de la aplicación en sitios web o servidores de terceros.
- Eliminar o alterar los avisos de autoría y derechos reservados.

Esta licencia se refiere a los elementos originales de Metalófono LDM. Los componentes de terceros mantienen sus licencias respectivas, detalladas en los avisos correspondientes.

## 7. Gratuidad y aportes voluntarios

Metalófono LDM es una aplicación gratuita. Todas sus funciones pueden utilizarse sin pagar, sin suscripción y sin que sea necesario realizar aportes.

Si el recurso resulta útil y el usuario desea apoyar voluntariamente su desarrollo, mantenimiento y continuidad, puede realizar un aporte a través de **Ko-fi**:

https://ko-fi.com/javierrojas23

Los aportes son completamente voluntarios. No constituyen un requisito para acceder a la aplicación, no habilitan funciones adicionales ni otorgan derechos especiales sobre la obra. La decisión de aportar o no hacerlo no modifica las condiciones de uso gratuito.

## 8. Identificación registral

**Obra:** Metalófono LDM  
**Autor/titular:** Javier Andrés Rojas Rojas  
**Año:** 2026  
**Departamento de Derechos Intelectuales (DDI):** número de inscripción pendiente de asignación.


## 9. Antecedentes para la inscripción de la obra

Este documento identifica la aplicación, describe sus funciones y deja constancia de la autoría y de los componentes de terceros utilizados. Para la inscripción de programas computacionales, el Departamento de Derechos Intelectuales (DDI) informa que se debe acompañar copia del código fuente, manual de funcionamiento y copias simples de las licencias de uso del software de terceros utilizado. El DDI también indica que los programas computacionales deben clasificarse dentro del género Literatura en el formulario de inscripción.

La versión que se presente a inscripción debe ser la versión definitiva que se desea depositar. Según la información oficial del DDI, una vez efectuado el depósito no es posible reemplazar la obra por una versión posterior; la rectificación se reserva para corregir errores de la inscripción.

Referencias oficiales:
- https://www.propiedadintelectual.gob.cl/node/1234
- https://www.propiedadintelectual.gob.cl/servicios/1-inscribe-obras
- https://www.propiedadintelectual.gob.cl/node/1084

---
Documento de identificación, funcionamiento y condiciones de uso de la aplicación Metalófono LDM.
