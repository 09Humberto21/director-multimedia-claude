Saca de una predicación o servicio largo **los 3 mejores videos de 2 a 3 minutos** y **2–3 micro-clips de 30–55 s** (skill `director-multimedia`, sección 4).

Archivo o indicación del usuario: $ARGUMENTS

1. Lee `perfil.md` y `config.json` de la skill. Localiza el video en `<raiz>\Crudos` (nunca lo modifiques).
2. Crea `<raiz>\Proyectos\<nombre>\` y transcribe en segundo plano: `python ~/.claude/skills/director-multimedia/scripts/transcribir.py "<video>" --output "<proyecto>\transcript.json" --model medium`.
3. Lee toda la transcripción y busca arcos completos: gancho (0–5 s) → desarrollo → clímax o llamado.
4. Califica cada candidato con la rúbrica (gancho 30 %, peso espiritual 25 %, claridad 20 %, emoción 15 %, cierre 10 %) y presenta una tabla: `#`, tiempos, duración, puntaje, gancho en pantalla, estilo recomendado, por qué funciona.
5. **Espera la aprobación.** Corrige nombres propios con los de `perfil.md`.
6. Extrae cada segmento aprobado a `<raiz>\Crudos\<nombre>_seg01.mp4` (copia, `-c copy` o recodificado si hace falta precisión) y sigue `/clip` con cada uno.
