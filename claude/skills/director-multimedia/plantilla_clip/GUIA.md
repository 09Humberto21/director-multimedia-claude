# Plantilla de clip — receta aprobada (piloto "Misiones", 27-nov-2026)

Ejemplo completo: `ejemplos/ejemplo_proyecto.json` + `ejemplos/ejemplo_guion.json` (video de un joven que se va de misiones; datos ficticios).

## Flujo (todo desde la carpeta del proyecto, con el Python 3.12 del sistema)
| Paso | Comando | Resultado |
|---|---|---|
| 1. Proyecto | `python <plantilla>\nuevo_proyecto.py "<Crudos\VIDEO.mp4>" <nombre>` | `Proyectos\<nombre>\` con scripts, SDR all-intra, voz original, `transcript.json`, `energia.json` (imprime el umbral de ruido sugerido) |
| 2. Leer | `python ver_transcripcion.py words` | Palabras con tiempos del original |
| 3. Cortes | Escribir `bloques` y `claves_cerrado` en `proyecto.json` → `python cortes.py` | `edl.json` (+ copia en `remotion\src`) con duración final |
| 4. Tiempos | `python buscar.py "palabra1,palabra2"` | Tiempo FINAL de cada palabra para sincronizar gráficos |
| 5. Base | `python armar_base.py` | `render\base.mp4` + `render\voz_editada.wav` (voz intacta) |
| 6. Guion | Escribir `remotion\src\guion.json` (ver abajo) | — |
| 7. Recortes | `python segmentar.py` | WebP de la persona para cada `palabra_detras` |
| 8. Revisar | `cd remotion; node render.mjs stills "1,9.5,22,..."` → hoja de contacto | Ajustar posiciones hasta que nada tape la cara |
| 9. Render | `cd remotion; node render.mjs bloques` (en segundo plano) | Bloques de 20 s con navegador nuevo; retoma si falla |
| 10. Audio | `python mezcla.py` | `mezcla_con_pad.wav` y `mezcla_para_tendencia.wav` |
| 11. Exportar | `python exportar.py NOMBRE [t_portada]` | Dos MP4 + portada en `Exportados\Reels_TikTok_Shorts_9x16\` y `render\qa_final.jpg` |

**Nunca** renderizar todo en una sola sesión de Chrome (`node render.mjs video`): se traba en "Cargando fuentes".

## `proyecto.json`
- `bloques`: `[["gancho", ini, fin], ["cuerpo", ini, fin], ...]` en tiempos del ORIGINAL, en el orden final. El primer bloque puede ser un gancho tomado de más adelante, siempre que se quite de su lugar original para no repetirlo.
- `claves_cerrado`: palabras que piden plano cerrado (1.75×).
- `zoom`: `{"gancho": 1.7, "clave": 1.75, "a": 1.35, "b": 1.58}`.
- `umbral_db` (opcional): piso de ruido + 2.5 dB (lo sugiere `nuevo_proyecto.py`).

## `guion.json`
Raíz:
- `estilo_visual`: `"editorial"` (por defecto, aprobado) · `"cine"` · `"split"`. Ver `references/diseno-premium-video.md`.
- `cara`: `{"x": 540, "y": 610}`: posición de la cara en el video base. Mídela en un fotograma.
- `anclas`: `[[a, b, 0.5], ...]`: en esos tramos la cámara baja la cara (0.36 por defecto) para dejar espacio a los gráficos de arriba.
- `filtros`: `[{"a", "b", "sat", "bri"}]`: por ejemplo, desaturar en "miedo" o "no será fácil".
- `correcciones`: `{"palabraWhisper": "correcta"}` para los subtítulos.
- `subtitulos` (estilo **premium** por defecto desde el 27-nov-2026, estudiado de `Referencia\07_Subtitulos_Premium`):
  `{"estilo": "premium", "acentos": [{"w": "palabra", "c": "violeta"|"oro"|"cian", "t"?: seg}], "serif": ["palabra", ...], "ocultar": [[a, b]]}`.
  - Frases de 1 a 4 palabras con jerarquía: entrada pequeña (Inter o DM Serif cursiva) + palabra protagonista GRANDE (Montserrat 800) + cola pequeña alineada a la derecha.
  - Van a la altura del pecho y siguen la cara (nunca abajo del todo). Cada palabra entra subiendo con desenfoque, sincronizada con la voz.
  - `acentos`: la protagonista brilla con resplandor. Violeta = misión/espíritu, oro = dinero/meta. Elige 10 a 18 palabras clave por video, no más.
  - `serif`: palabras de emoción en Playfair Display cursiva (miedo, fiel, privilegio, gracias…).
  - `"estilo": "clasico"` vuelve a los subtítulos en mayúsculas del piloto v1.
- `cuenta`: `{"titulo", "banco", "tipo", "numero": "0000 0000 0000 000", "titular"}`: datos para sembrar. Escribir el número en grupos de 4. **Solo si el usuario los da.**
- `micro_auto`: `true` agrega micro efectos propios (`Biblioteca\SFX\micro`, se regeneran con `crear_micro_sfx.py`): `brillo` en palabras con acento, `aire` en palabras en cursiva (mínimo 2.2 s entre uno y otro), `papel` en fotos y tarjetas, `pop` en etiquetas, palabras flotantes y nombre, `cristal` + `tick` en la cuenta. También se pueden usar a mano en `sfx`: `pop`, `tick`, `brillo`, `aire`, `papel`, `cristal`.
- `musica`: `{"archivo": "render/flow_audio/M01.wav", "a": 0, "desde": 0, "lufs": -27, "fade_in": 1.5, "fade_out": 3, "ducking": true}`. Música de **Flow Music** (u otra con derechos) en lugar del pad; baja sola cuando hay voz. La exportación se llama `_CON_MUSICA`.
- **Material de Google Flow**: el usuario guarda lo generado en `Editor IA\Generados\<nombre del proyecto>\` (T01.mp4 escenas, I02.png imágenes, F03.jpg fondos, M01.mp3 música) y `python importar_flow.py` lo convierte y lo deja en `remotion/public/flow/` y `render/flow_audio/`, con la tabla en `flow.json` (duración, forma 9:16/16:9, `ar` de las imágenes).
- `extra_final`: segundos de cierre extra con el último cuadro congelado (para el tipo `final`). La mezcla rellena la voz con silencio.
- `sfx_extra`: `[[t, tipo, vol], ...]`.
- `elementos`: lista. Cada uno acepta `"sfx": [{"tipo", "vol", "t"?}]`. Si no lleva `t`, se usa su `a`.

Tipos de SFX: `boom`, `drop`, `whoosh`, `riser` (dura 3 s: ponerlo 3 s antes del golpe), `shimmer`, `shutter`, `pulso`. Micro: `pop`, `tick`, `brillo`, `aire`, `papel`, `cristal`. En una `escena`, pon un `whoosh` (vol 0.25) en su `a` y, si la toma es de impacto, un `drop` suave.

| tipo | campos | uso |
|---|---|---|
| `titulo_papel` | a, b, arriba (mano), l1, l2, size2, y | Gancho de los primeros 5 s |
| `nombre` | a, b, l1, l2, sub_acento, sub, sub_at, y | Rótulo con el nombre |
| `palabras_flotantes` | fin, items[{at, txt, x, y, r, estilo: mano/pesada/serif/mont, size, color, tiembla}] | Emociones, listas cortas |
| `palabra_detras` | a, b, lineas[], y, size | Palabra dorada gigante DETRÁS de la persona (3 a 6 por video). Oculta los subtítulos |
| `calendario` | a, b, mes, dia, anio, x, y, etiqueta{at, titulo, texto, nota} | Fechas |
| `collage` | a, b, titulo, logo, logo_at, fotos[{at, src, x, y, w, h, r}], lema{at, txt} | Organización, lugar, ministerio (usar ancla 0.5) |
| `etiquetas` | fin, y0, items[{at, txt, bg, color}] | Palabras clave apiladas |
| `texto_serif` | a, b, txt, y, size | Momentos solemnes |
| `frase` | a, b, arriba, estilo_arriba, grande, size, y | Frase de remate en dorado |
| `golpe` | a, b, txt, y, size | Pregunta gigante de 1 s ("¿CÓMO?"). Oculta los subtítulos |
| `tarjetas` | fin, y, items[{at, n, txt}], nota{at, txt} | Opciones o pasos 01-02-03 |
| `contador` | a, b, etiqueta, desde, hasta, prefijo, sufijo, cuenta[t0, t1], latido, chip{at, txt, acento}, items[{at, txt, icono}], extra{at, txt} | DINERO, metas, cifras (usar ancla 0.52). Iconos: comida, casa, libro, avion, corazon, biblia, transporte |
| `encabezado` | a, b, arriba, txt, acento, y | Título que deja espacio libre abajo, por ejemplo para datos que se agregan en Edits (usar ancla 0.62) |
| `cierre` | a, b, arriba, titulo, fecha, chips[], logo | Tarjeta final con usuarios |
| `titular` | a, b, etiqueta, antes, grande, despues, estilo (`serif`/`sans`), size, y | **Reino Editorial**: titular grande ARRIBA de la persona (se ajusta solo al ancho). Usa ancla 0.6 |
| `numero` | a, b, etiqueta, desde, hasta, cuenta[t0,t1], unidad, nota{at, valor, txt}, y, size | Cifra editorial gigante que cuenta (días, metas, dinero) |
| `vidrio` | a, b, etiqueta, y, items[{at, k, v, sub, size}] | Tarjetas de vidrio esmerilado (pasos, áreas, antes/después) |
| `cita` | a, b, ref, txt, y, w, size | Versículo en vidrio con la versión en la etiqueta |
| `escena` | a, b, src (`flow/T01.mp4` o imagen), desde, ajuste (`cover` recorta / `marco` con fondo desenfocado, ideal para 16:9), mov (`acercar`, `alejar`, `izq`, `der`, `quieto`), entrada (`zoom`, `fundido`, `barrido`), oscurecer | Toma de **Google Flow a pantalla completa** mientras la voz sigue (4–8 s). Los subtítulos siguen encima. Desactiva el recorte de `palabra_detras` |
| `superpuesta` | a, b, src, w (600), x (centrada), y (150), ar (alto/ancho; **obligatorio en video**), forma (`tarjeta`, `papel`, `circulo`), r, desde | Imagen o video de Flow en la franja de arriba, sin tapar la cara (usar ancla 0.5) |
| `collage_papel` | a, b, titulo, logo, logo_at, badge_at, fotos[{at, src, x, y, w, ar, r}] | Fotos GRANDES de un lugar o ministerio que llegan como mazo de papel, cada una en la palabra exacta. El logo aparece al centro y luego se va a la esquina. `ar` = alto/ancho de la foto. Usar ancla 0.5 |
| `cuenta_chip` | a, b, y, ocultar[[a, b]] | Cuadrito sutil con la cuenta en la esquina inferior izquierda (zona segura IG/TikTok, y = 1405). Los subtítulos suben solos cuando está visible |
| `cuenta_tarjeta` | a, b, y, escala | Tarjeta tipo tarjeta bancaria con el número apareciendo por grupos |
| `final` | a (= duración del video), arriba, titulo, serif, sub, chips[], logo | Cierre sobre el último cuadro congelado, con la tarjeta de la cuenta. Requiere `extra_final` |
| `luz` | a, dur | Destello dorado de luz |
| `destello` | a, dur, fuerza | Flash blanco en un golpe |

Colores con nombre: `oro`, `oro2`, `papel`, `tinta`, `azul`, `rojo`, o cualquier código hex.
Imágenes propias: ponerlas en `remotion\public\img\`. El logo de la marca (`00_Marca\logo.png` de la carpeta de trabajo) se copia solo como `img/logo_gf.png`.

## Reglas de diseño aprendidas
- Zona segura: gráficos entre y = 110 y 700 (arriba), subtítulos en el pecho (y ≈ 1020–1340, calculado solo). Nada sobre la cara. Esquina inferior izquierda (y 1400–1530) para el cuadrito de la cuenta.
- Cajas de datos (cuenta, números): vidrio ahumado transparente y neutro (`VIDRIO`), pequeñas. Nada de cajas moradas saturadas ni gigantes (pedido del usuario, 27-nov-2026).
- Fotos de collage: máximo ~400 px de ancho y por encima de y = 560, para que nunca tapen la cara (con ancla 0.53).
- Fotos de Instagram o Facebook: recortar SIEMPRE la interfaz ("1/5", silencio, perfil) y los subtítulos que traigan quemados.
- Calidad: base crf 10 con nitidez suave, render crf 12 con cuadros JPG al 98 %, exportación crf 15 `-tune film`.
- Fuentes disponibles: Mont, Heavy, Hand, Serif (Cormorant), MontV (Montserrat 100–900 + cursiva), Inter, DMSerif (+ cursiva), Playfair (cursiva), Instrument (+ cursiva), Anton, Vibes (Great Vibes).
- Revisar SIEMPRE una hoja de fotogramas antes del render completo.
- Voz intacta: solo fundidos de 10 ms. Si la voz original satura, avisar al usuario; no "arreglarla".
- Entregar dos versiones (con pad y para canción en tendencia), una portada y el copy.
