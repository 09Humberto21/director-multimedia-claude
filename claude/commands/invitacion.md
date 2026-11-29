---
description: Video horizontal 16:9 de una persona a cámara (saludo de un invitado, invitación a un evento) con intro dorada, rótulo, subtítulos, fecha y cierre con flyers
---

Activa el rol de Director Multimedia y produce un **video de invitación 16:9** con la plantilla aprobada "Noche de Gala".

1. Lee `~/.claude/skills/director-multimedia/plantilla_invitacion_16x9/GUIA.md` y `references/sonido-pro.md`.
2. Pide o ubica: el video de la persona (si viene por WhatsApp, pide el original "como documento"), el o los flyers del evento y los datos (fecha, hora, lugar, precio).
3. `python nueva_invitacion.py "<video>" <nombre>`: lee `render\words.json`, corrige los nombres mal transcritos y escribe `guion.json` (frases, palabras doradas, rótulo, fecha, luces, cierre).
4. **Previa en fotos** (`node render.mjs stills ...`) y muéstrala al usuario. Si pide un diseño nuevo, dale 3 opciones.
5. Con su visto bueno: render por bloques (en segundo plano), `mezcla.py`, revisión con `earshot timeline`, ajustes y `exportar.py`.
6. Entrega el MP4 con un resumen corto. Si quiere música navideña o en tendencia, ofrece primero un prompt de **Flow Music**; si es de CapCut, dale una receta de 5 pasos para el celular.

$ARGUMENTS
