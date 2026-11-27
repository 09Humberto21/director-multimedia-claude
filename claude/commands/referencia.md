Haz **ingeniería inversa visual y sonora** de los videos en `<raiz>\Referencia\` (skill `director-multimedia`, sección 5).

Indicación del usuario: $ARGUMENTS

1. Busca los videos (`.mp4`, `.mov`, `.mkv`, `.webm`) en `<raiz>\Referencia\` y sus subcarpetas. Si el usuario los adjuntó desde otra carpeta, cópialos a una subcarpeta nueva de `Referencia\`.
2. Mide cada uno: duración, resolución, FPS, cortes por minuto (`ffmpeg -vf scdet`) y volumen (`ebur128`).
3. Saca una hoja de fotogramas a 1 por segundo y tiras a 10 fps en los momentos con animación para ver **cómo entra** cada texto.
4. Describe con detalle: tipografías (y si son gratuitas en Google Fonts), posición y jerarquía de los subtítulos, colores y resplandores, animaciones de entrada y salida, gancho de los primeros 3 s, ritmo y diseño sonoro.
5. Propón cómo llevarlo a nuestros videos y, con el permiso del usuario, **mejora la plantilla** (`plantilla_clip\remotion\src\Main.tsx` y `GUIA.md`) y anota lo aprendido en `perfil.md`.
