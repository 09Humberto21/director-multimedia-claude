Configura el **Director Multimedia** para este usuario (primera vez o para actualizar datos).

1. Lee `~/.claude/skills/director-multimedia/perfil.md` y `config.json`.
2. Hazle al usuario, en **una sola ronda numerada**, las preguntas para rellenar cada `[RELLENAR]` de `perfil.md`: nombre del ministerio o marca, ciudad, líderes (nombres exactos), visión o lema, redes, perfiles de referencia que admira, colores (si no sabe, propón 3 paletas según su logo), serie de portadas, cámara y micrófono, hashtags oficiales y llamado a la acción. Espera las respuestas.
3. Escribe `perfil.md` con sus respuestas (sin inventar nada; lo que no sepa queda como `[RELLENAR]`).
4. Pídele su logo (PNG, ideal blanco sobre transparente) y guárdalo como `<raiz>\00_Marca\logo.png`. Si el logo tiene fondo, ofrécele quitarlo.
5. Si dio perfiles de referencia, ofrécele estudiarlos con `/referencia` (pueden descargar videos y ponerlos en `<raiz>\Referencia\`).
6. Verifica que todo funciona: `python`, `ffmpeg`, `node` en el PATH, `<raiz>\Biblioteca\SFX` con 8 archivos y `micro\` con 6, fuentes en `plantilla_clip\remotion\public\fonts`, modelo en `plantilla_clip\modelos\`. Si falta algo, dile que vuelva a ejecutar `instalar.ps1`.
7. Termina con un resumen y la invitación: "Sube un clip de ~3 minutos a `Crudos` y escribe `/clip`".
