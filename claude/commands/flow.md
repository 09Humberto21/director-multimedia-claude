Crea la **lista de tomas y los prompts para Google Flow y Flow Music** de un clip, devocional, flyer o serie (flujo "Camino 1": Claude escribe, el usuario genera en Flow con su suscripción, Claude monta).

Proyecto, clip o indicación del usuario: $ARGUMENTS

Antes de escribir, lee:
- `~/.claude/skills/director-multimedia/perfil.md` (marca, paleta, estilo visual) y `references/diseno-premium-video.md`.
- La transcripción del proyecto (`ver_transcripcion.py words`) o el guion o bosquejo que dé el usuario, completo.

## 1. Elegir los momentos (para video)
- De 4 a 8 tomas por clip de 3 minutos; nunca más de una cada 15 s. Solo donde una imagen **aporte**: un lugar, una historia bíblica, una metáfora ("fuego del altar", "olor fragante", "mapa"), un concepto abstracto (orden, dimensionamiento) o el gancho inicial.
- Tipos:
  - **T (escena)**: video de Flow (Veo) a pantalla completa, 4–8 s, mientras la voz sigue. Usa `escena` en el guion.
  - **I (imagen)**: imagen superpuesta en la franja de arriba, sin tapar la cara. Usa `superpuesta`.
  - **F (fondo)**: textura o ambiente para tarjetas de versículo o títulos.
  - **M (música)**: Flow Music, una pista para todo el clip.
- Cuida la coherencia: el mismo estilo, la misma paleta y la misma luz en todas las tomas del video (elige **línea Pinterest** o **línea sacra** según el tono).

## 2. Formato de entrega (una tabla y luego los prompts)
| Código | Tiempo en el video | Lo que dice | Tipo | Formato | Duración |
|---|---|---|---|---|---|
| T01 | 0:12–0:18 | "…fuego del cielo…" | Escena | 9:16 | 6 s |

Para **cada** toma, un bloque listo para copiar:
- **Código y nombre del archivo** con el que debe guardarse: `T01.mp4`, `I02.png`, `M01.mp3`.
- **Prompt en inglés.** Solo van entre comillas y en español los textos exactos que deben aparecer en la imagen. Si no lleva texto, escribe `Text: none.` Termina SIEMPRE con `Render only the text listed above.`
- **Video (Veo)**: sujeto, acción, movimiento de cámara (slow push-in, dolly, orbit), lente, luz, paleta HEX, estilo, duración, `9:16 vertical` (o `16:9` para YouTube) y "no people speaking to camera, no subtitles, no watermark". Las personas, de espaldas o en silueta, con proporciones naturales.
- **Imagen**: igual, más dónde dejar espacio negativo.
- **Música (Flow Music)**: género, tempo en BPM, tonalidad (Re mayor combina con nuestros efectos), instrumentos, emoción, "instrumental, no vocals", duración = la del video, y que crezca hacia el clímax en el minuto X.
- Para flyers, portadas y diapositivas: **4 opciones** (la **Opción 4 Editorial Limpia**, sin texto pequeño al pie) y el formato según su uso (4:5 / 1:1 feed, 9:16 historias, 16:9 proyección).

## 3. Al final
- Indica la carpeta donde guardar todo: `<raiz>\Generados\<proyecto>\` (ver `raiz` en config.json). Créala tú si no existe.
- Recuerda los nombres exactos (T01.mp4, I02.png, M01.mp3…) y que pueden generar varias versiones y quedarse con la mejor.
- Estima los créditos de Flow (aproximado, según guías de nov-2026; Flow muestra el costo real antes de generar): con ~1,000 créditos al mes salen unos 100 videos Lite, 50 Fast o 10 Quality. Recomienda **Fast** (o Lite) para escenas de apoyo y guarda Quality para el gancho.
- Cuando el usuario diga que ya los subió: `python importar_flow.py <proyecto>` en la carpeta del proyecto, revisa cada archivo (hoja de fotogramas) y móntalos en `guion.json`.
