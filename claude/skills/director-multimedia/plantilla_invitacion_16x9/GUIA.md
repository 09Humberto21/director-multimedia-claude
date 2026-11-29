# Plantilla "Invitación 16:9" (Noche de Gala, negro y oro)

Para el video horizontal de **una persona hablando a cámara** (saludo de un invitado, invitación a un evento, anuncio) que se pasa en la **pantalla de la iglesia** y en YouTube y Facebook. Aprobada el 28-nov-2026 (saludo de un pastor invitado para un aniversario).

**Estructura (~45 s):**
1. **Intro (5.6 s):** número gigante dorado que nace del desenfoque, con un trazo de luz alrededor. A la derecha, los títulos y el nombre escrito a mano en dorado.
2. **Video de la persona:**
   - rótulo con el nombre abajo a la izquierda;
   - subtítulos serif blancos con un velo oscuro debajo, y las palabras clave en dorado cursiva;
   - tarjeta de vidrio con la fecha y la hora;
   - barridos de luz dorada en las frases fuertes.
3. **Cierre (11 s):** columna de datos con el chip del precio, el flyer 1 y, a los 4.6 s, el flyer 2 que pasa al frente.

## Pasos (desde esta carpeta, con el Python 3.12 del sistema)
| Paso | Comando | Resultado |
|---|---|---|
| 1. Proyecto | `python nueva_invitacion.py "<video>" nombre` | `Proyectos\<nombre>\`: base 1080p limpia, `render\voz.wav` masterizada, `words.json` y un **borrador** de `guion.json` con frases |
| 2. Guion | Editar `remotion\src\guion.json` | Textos, palabras doradas, fecha, cierre. Corregir nombres mal transcritos (Whisper suele equivocarse en apellidos) |
| 3. Flyers | Copiar a `remotion\public\img\` | `flyer.png` (3:4 → `ar` 1.333) y, opcional, un segundo flyer (`ar` 1 si es cuadrado) |
| 4. Previa | `cd remotion; node render.mjs stills "4.3,9.5,21,24,37,40" 0.5` | Hoja de fotos. **Mostrarla antes del render** |
| 5. Render | `cd remotion; node render.mjs bloques` (en segundo plano, uno a la vez) | `render\bloques\` + `lista_bloques.txt` |
| 6. Sonido | `<earshot_py> mezcla.py` (necesita numpy y soundfile) | `render\mezcla.wav` con ~25 efectos en su cuadro y el fondo con ducking |
| 7. Revisar oído | `<earshot_py> -m earshot timeline render\mezcla.wav` | Si un efecto suena más fuerte que el golpe principal, bajarlo y volver al paso 6 |
| 8. Exportar | `python exportar.py Nombre_Final` | `Exportados\YouTube_Facebook_16x9\Nombre_Final.mp4` (15 Mbps) + `render\qa_final.jpg` |

`<earshot_py>` = `<carpeta de herramientas>\earshot\.venv\Scripts\python.exe` (o `earshot_py` en config.json).

## guion.json
Ejemplos: `ejemplos/guion_ejemplo.json` (ficticio) .
- `video`: `inicio` (cuándo entra la persona; la intro dura eso), `dur`, `fin_util` (segundo del video en que empieza el cierre).
- `intro`: `numero` (1–2 cifras), `arriba`, `titulo`, `pre_nombre`, `nombre`.
- `rotulo`: `a`, `b`, `etiqueta`, `nombre`, `sub` (en segundos **del video**).
- `frases`: `[{a, b, txt, oro: ["palabras", "contiguas"]}]`. El dorado se aplica a la primera aparición completa de la secuencia.
- `fecha`: `a`, `b`, `dia_semana`, `dia`, `mes`, `hora_a` (cuando dice la hora), `hora`, `hora_sub`.
- `luces`: segundos del video con barrido de luz (en las frases más fuertes; 1 o 2 máximo).
- `cierre`: `dur`, `etiqueta`, `arriba`, `titulo`, `linea1`, `linea2` (aparece cuando cambia el flyer), `datos`, `lugar`, `chip_txt`, `chip_valor`, `flyers[{src, ar}]`, `cambio`.
- `campanas`: `true` agrega campanas de trineo reales (Navidad).
- `musica`: `{"archivo": "...", "db": -20}` en lugar del pad (Flow Music u otra con derechos).
- `sfx_extra`: `[["nombre", segundo_del_pico, dB]]` con los nombres de la paleta de `mezcla.py`.

## Lecciones aprendidas
- **Subtítulos sobre fondos claros o dorados** (sillones, paredes beige): el blanco se pierde. Hay que usar el velo oscuro abajo, el peso 700 y la sombra triple. El dorado de las palabras clave va más claro (`#FFE3A0`).
- **El rótulo no debe tocar el brazo de la persona**: nombre en Great Vibes a 76 px como máximo, con la columna a 110 px del borde.
- **Video de WhatsApp (576p)**: la base hace limpieza de ruido, lanczos y nitidez. Para 9:16 no alcanza la resolución: pedir siempre el original "como documento".
- **Sonido**: el golpe grave (`impact_swell`) debe sentirse más que el destello (`spark`). La campana final, bajita (−20 dB).
