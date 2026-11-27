# Recetas Técnicas de Edición

## 1. Cadena de Audio para DJI Mic + Samsung Galaxy S25 Ultra
El DJI Mic graba con excelente claridad, pero en predicaciones en vivo hay cambios bruscos de volumen entre la enseñanza calmada y la proclamación con autoridad.

Filtro FFmpeg estándar del ministerio:
```text
highpass=f=80,acompressor=threshold=-18dB:ratio=3:attack=15:release=250:makeup=2,loudnorm=I=-14:TP=-1.5:LRA=11
```
- `highpass=f=80`: Limpia graves de aire acondicionado, pisadas en tarima y golpes de micrófono.
- `acompressor`: Controla los picos cuando el predicador proclama con fuerza, evitando distorsión.
- `loudnorm=I=-14:TP=-1.5:LRA=11`: Estándar oficial de sonoridad para Instagram Reels, TikTok y YouTube Shorts.

## 2. Mezcla de Pad Ambiental + Efectos de Sonido (SFX)
Para añadir atmósfera espiritual bajo un clip de predicación sin tapar la voz:
```powershell
$ff = "ffmpeg"   # instalado por instalar.ps1 (winget Gyan.FFmpeg)
$sfx = "<carpeta de trabajo>\Biblioteca\SFX"   # ver "raiz" en config.json

# Mezcla voz del clip + Pad de adoración en loop a -22dB + Boom de impacto en el segundo 0.3
& $ff -y -i clip_voz.mp4 -stream_loop -1 -i "$sfx\07_warm_worship_pad_loop.wav" -i "$sfx\04_kingdom_boom_impact.wav" `
  -filter_complex "[0:a]highpass=f=80,acompressor=threshold=-18dB:ratio=3:attack=15:release=250,loudnorm=I=-14:TP=-1.5:LRA=11[voz];[1:a]volume=0.08[pad];[2:a]adelay=300|300,volume=0.45[boom];[voz][pad][boom]amix=inputs=3:duration=first:dropout_transition=2:normalize=0[aout]" `
  -map 0:v -map "[aout]" -c:v copy -c:a aac -b:a 192k clip_con_atmosfera.mp4
```

## 3. Los 4 Presets de Color Grading (S25 Ultra)
- **`reino_epico`**:
  `eq=contrast=1.14:brightness=-0.03:saturation=1.12,colorbalance=rs=0.04:gs=0.01:bs=-0.04:rh=0.06:gh=0.02:bh=-0.05,unsharp=5:5:0.5:3:3:0.0`
- **`adoracion_calida`**:
  `eq=contrast=1.06:brightness=0.01:saturation=0.95,colorbalance=rm=0.05:gm=0.02:bm=-0.04:rh=0.04:gh=0.02:bh=-0.03`
- **`juvenil_vibrante`**:
  `eq=contrast=1.12:brightness=0.01:saturation=1.22,unsharp=5:5:0.8:3:3:0.4`
- **`minimal_limpio`**:
  `eq=contrast=1.08:brightness=0.0:saturation=1.05,unsharp=5:5:0.6:3:3:0.0`

## 4. Zonas Seguras para Reels / TikTok / Shorts (1080x1920)
- **Zona Superior de Gancho (`top: 140px` a `320px`)**: Título gancho durante los primeros 3.5 segundos.
- **Zona Central (`320px` a `1350px`)**: Rostro y expresión del predicador (despejada).
- **Zona de Subtítulos (`bottom: 350px`, `left/right: 60px`)**: Subtítulos animados de 2 a 3 palabras por página, perfectamente arriba del nombre de usuario y descripción de Instagram/TikTok, y lejos de los botones de Like/Compartir de la derecha.
