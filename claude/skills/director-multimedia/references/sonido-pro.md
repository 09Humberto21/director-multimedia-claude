# Sonido pro: earshot, real-sound y Openverse (desde el 28-nov-2026)

Problema que resuelve: los efectos de la biblioteca clásica (8 archivos) eran pocos y repetitivos. Claude no puede oír, así que antes el sonido se diseñaba "a ciegas".

## 1. earshot (MIT, github.com/Leonxlnx/earshot): efectos por código + oídos
- Instalado en su propio entorno: `<carpeta de herramientas>\earshot\.venv\Scripts\python.exe -m earshot ...`
- **Banco de cine (252 efectos)**: `sfx list` y `sfx render ID -o x.wav --sr 48000`. La lista dice el segundo del **pico** de cada sonido: se coloca el archivo en `t_animación − pico`.
- **Catálogo por descripción (922)**: `make "a soft success sound" -o x.wav` (en inglés).
- **Oídos**: `timeline mezcla.wav` dice qué suena, cuándo y qué tan fuerte. `describe archivo.wav` describe un audio. **Usarlo siempre antes de entregar** y corregir lo que reporte (por ejemplo, un destello más fuerte que el golpe).
- Paleta ya renderizada en `Biblioteca\SFX\earshot\` (20 sonidos). Brillos afinados en **Re**, el mismo tono del pad `07_warm_worship_pad_loop.wav`.

| Momento | Sonido (dB aprox.) |
|---|---|
| Nace el título o número principal | `impact_swell` (−3) + `spark` (−18) |
| Línea o trazo que se dibuja | `whoosh_soft` (−9), `click_glass` (−15) |
| Entra un título | `celesta` (−13), `soft_bloom` (−11), `glock` (−17) |
| Nombre escrito a mano | `shimmer` (−18) + campanas reales en Navidad (−15) |
| Transición al video | `whoosh_swell` (−11) + `rev_cymbal` en el corte (−13) |
| Rótulo | `pop` (−17) + `shimmer2` (−22) |
| Tarjeta de vidrio / hora | `whoosh_glass` (−17) / `click_glass` (−15) |
| Barrido de luz | `shimmer` / `shimmer2` (−23) |
| Llega una tarjeta o flyer | `whoosh_cape` (−11) + `thump_airy` (−13) |
| Precio / chip | `up4` (−15) |
| Final | `small_bell` (−20) |

Regla: cada sonido nace de algo que **se ve** en pantalla. Nada de efectos de relleno.

## 2. real-sound (skill incluida en earshot)
Para bandas sonoras con **grabaciones reales con licencia** (Mixkit, Freesound, compositores): lista de cues, auditoría de licencias, mezcla determinista, QA y créditos. Úsala cuando un video necesite foley realista o una edición de música a compás.

## 3. Openverse (5 millones de audios con licencia abierta)
- `python <skill>\scripts\openverse.py "consulta" n max_seg`: descarga solo CC0 a `Biblioteca\SFX\openverse\<consulta>\` con `creditos.json`.
- Límite real: **Freesound y Wikimedia bloquean muchas descargas automáticas**. Sirve para buscar y bajar algunas cosas; no hay que depender de él.

## 4. Música de fondo: el orden para trabajar rápido
1. **Flow Music** (si el usuario lo tiene): Claude escribe el prompt y el usuario lo genera y lo guarda en `Generados\<proyecto>\M01.mp3`. Claude lo mezcla en segundos. Ejemplo: *"Silent Night, solo warm felt piano, slow, intimate, no vocals, 60 seconds"*. **Ofrecerlo primero.**
2. **Biblioteca de audio de YouTube** (descarga gratis).
3. **CapCut** (su biblioteca no se descarga suelta): solo si el usuario quiere una pista de ahí, con receta corta para el celular (ver `capcut.md`).
- Nivel: la música debe quedar unos **18–20 dB por debajo de la mezcla** cuando hay voz (verificado restando versiones).
