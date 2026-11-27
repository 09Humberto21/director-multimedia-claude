Potencia un **clip de ~3 minutos** con la receta probada: cortes limpios por palabra, voz natural intacta, acercamientos con ritmo, palabras doradas detrás de la persona, subtítulos premium, gráficos sincronizados con la voz, efectos de sonido y dos versiones de entrega.

Archivo o indicación del usuario: $ARGUMENTS

Antes de empezar, lee `~/.claude/skills/director-multimedia/perfil.md` (identidad y marca) y `config.json` (rutas; `raiz` es la carpeta de trabajo).
Plantilla: `~/.claude/skills/director-multimedia/plantilla_clip/`. **Lee primero `GUIA.md`**, que trae todos los comandos y el formato de `proyecto.json` y `guion.json`. Hay un ejemplo completo en `ejemplos/`.

1. **Localizar el clip** en `<raiz>\Crudos` (si no lo nombra, lista los más recientes y pregunta). **Nunca** modifiques `Crudos\`.
2. **Crear el proyecto** con `python nuevo_proyecto.py "<clip>" <nombre>`, en segundo plano porque transcribe. Mientras tanto, mira una hoja de fotogramas cada 6 s (con tonemap si el video es HDR) y estudia las páginas o perfiles de referencia que dé el usuario.
3. **Estudiar TODO el video**: transcripción palabra por palabra (`ver_transcripcion.py words`), pausas, tropiezos, repeticiones y la frase más poderosa para el gancho.
4. **Preguntar ANTES de editar** (una sola ronda, numerada): nombres y usuarios exactos, datos sensibles (dinero, cuentas: ¿mostrar o dejar espacio?), palabras que Whisper pudo oír mal, fechas o programas, música (recomendar: dos versiones, con pad y para canción en tendencia), gancho y cortes propuestos, permisos para logos o fotos de terceros. Presenta un guion visual resumido y **espera la respuesta**.
5. **Cortes** (`proyecto.json` → `cortes.py`), **base** (`armar_base.py`), **tiempos** (`buscar.py`).
6. **guion.json**: 3 a 6 `palabra_detras`, subtítulos premium con 10–18 `acentos` y palabras `serif`, gráficos en la palabra exacta, `anclas` donde haya gráficos grandes, SFX en cada gráfico y `"micro_auto": true`. Nada genérico: diseña según lo que dice la persona y la estética de las referencias.
7. `segmentar.py` → `node render.mjs stills <tiempos>` → **hoja de contacto** → corrige lo que tape la cara o se salga → repite hasta que esté limpio. Muestra las muestras al usuario.
8. `node render.mjs bloques` (en segundo plano), luego `mezcla.py` y `exportar.py NOMBRE`. Revisa `render\qa_final.jpg` y el volumen (LUFS y picos).
9. **Entregar**: dos MP4 + portada + copy (3 opciones) con los hashtags de `perfil.md`, 3 ganchos de portada y, si aplica, el espacio reservado (cuándo y dónde). Pide al usuario que lo vea con sonido.
10. Si el usuario aprueba o rechaza algo de estilo, anótalo en "Preferencias aprendidas" de `perfil.md` y, si sirve para todos los videos, mejora la plantilla.
