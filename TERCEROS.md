# Componentes de terceros

Este repositorio **no incluye** archivos de terceros: el instalador los descarga desde su fuente original o los copia de tu propio Windows.

| Componente | Origen | Licencia |
|---|---|---|
| Montserrat, Inter, Cormorant Garamond, DM Serif Display, Playfair Display, Instrument Serif, Anton, Great Vibes, Archivo Black, Caveat | [google/fonts](https://github.com/google/fonts) | SIL Open Font License 1.1 |
| Segoe UI Black (`Heavy.ttf`), Ink Free (`Hand.ttf`) | Se copian de `C:\Windows\Fonts` de **tu** equipo (no se redistribuyen) | Licencia de Windows |
| MediaPipe Selfie Segmenter (`selfie_segmenter.tflite`) | [Google MediaPipe](https://ai.google.dev/edge/mediapipe/solutions/vision/image_segmenter) | Apache 2.0 |
| Faster-Whisper / CTranslate2 | PyPI | MIT |
| Remotion | npm | [Licencia Remotion](https://remotion.dev/license): gratis para personas, organizaciones sin fines de lucro y empresas de hasta 3 personas |
| FFmpeg (build de Gyan) | winget `Gyan.FFmpeg` | GPL |
| Skills `remotion-*` | [remotion-dev/skills](https://github.com/remotion-dev/skills) | Ver repositorio |
| Skills `canvas-design`, `frontend-design` | [anthropics/skills](https://github.com/anthropics/skills) | Ver repositorio |
| Skill `video-design` | [digitalsamba/claude-code-video-toolkit](https://github.com/digitalsamba/claude-code-video-toolkit) | Ver repositorio |
| Skill `ffmpeg-skill` | [kajisho5/ffmpeg-skill](https://github.com/kajisho5/ffmpeg-skill) | Ver repositorio |
| Skill `taste-skill` | [Leonxlnx/taste-skill](https://github.com/Leonxlnx/taste-skill) | Ver repositorio |
| Skill `impeccable` | [pbakaus/impeccable](https://github.com/pbakaus/impeccable) | Ver repositorio |
| Skills `ui-ux-pro-max`, `design-system` | [nextlevelbuilder/ui-ux-pro-max-skill](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) | Ver repositorio |
| Skill `interface-design` | [Dammyjay93/interface-design](https://github.com/Dammyjay93/interface-design) | Ver repositorio |
| earshot y skills `earshot`, `real-sound` | [Leonxlnx/earshot](https://github.com/Leonxlnx/earshot) (se descarga en `~\herramientas\earshot`) | MIT. Sus modelos de escucha opcionales (CLAP, AST) tienen sus propias licencias |
| Efectos de Openverse (opcional, `scripts/openverse.py`) | [Openverse](https://openverse.org) | Solo se descargan los CC0; los créditos quedan en `creditos.json` |
| Skills `apple-design`, `choreograph`, `animation-vocabulary`, `emil-design-eng`, `learn-taste` | [emilkowalski/skills](https://github.com/emilkowalski/skills) | Ver repositorio |

Los **efectos de sonido** se sintetizan localmente con `scripts/crear_sfx.py` (código de este repositorio, MIT): no tienen derechos de terceros.
