# Metalófono PWA v12

- Corrección General MIDI: el canal 10 (índice MIDI 9) siempre se interpreta como percusión.
- El canal 10 ya no genera osciladores melódicos; utiliza sonidos de batería/percusión según los números de nota GM (bombo, caja, hi-hat, toms, platos y percusión auxiliar).
- El selector de canal para metalófono se conserva; si se selecciona canal 10, este continúa reservado a percusión GM.
- Los otros canales se reproducen con síntesis GM aproximada; el canal elegido (excepto canal 10) se reproduce con el timbre del metalófono e ilumina las láminas.
- MIDI tipo 0 y 1 con PPQ.
- La iluminación con activaciones solapadas conserva la corrección de v11.

Nota: los timbres GM se sintetizan mediante Web Audio y son aproximaciones, no un banco SoundFont muestreado.
