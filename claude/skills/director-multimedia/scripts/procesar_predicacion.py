#!/usr/bin/env python3
"""
Procesador Maestro de Clips (Director Multimedia).

Aplica en un solo paso a un clip extraído:
1. Color Grading adaptado al Samsung Galaxy S25 Ultra (reino_epico, adoracion_calida, juvenil_vibrante, minimal_limpio).
2. Cadena de audio profesional para DJI Mic (filtro paso alto 80Hz, compresor vocal, normalización a -14 LUFS).
3. Diseño sonoro espiritual opcional:
   - Pad ambiental de adoración en loop suave (-22 dB) debajo de la predicación.
   - Impacto inicial Kingdom Boom en el gancho (0.3s).

Uso:
  python procesar_predicacion.py --input clip_raw.mp4 --output clip_graded.mp4 --preset reino_epico --add-pad --add-boom
"""
import argparse
import json
import os
import json as _json
CFG = _json.load(open(os.environ.get("DM_CONFIG") or os.path.expanduser(r"~\.claude\skills\director-multimedia\config.json"), encoding="utf-8-sig"))
RAIZ = CFG["raiz"]
import subprocess
import sys

COLOR_PRESETS = {
    # Look "película cálida" (estudio de referentes 2026-11-27): negros levantados, saturación baja, viñeta y grano suave
    "pelicula_calida": "eq=contrast=1.06:saturation=0.85,curves=all='0/0.05 0.5/0.5 1/0.96',colorbalance=rs=0.05:bs=-0.07:rm=0.07:bm=-0.06:rh=0.04:bh=-0.05,vignette=PI/4.5,noise=alls=5:allf=t",
    "reino_epico": "eq=contrast=1.14:brightness=-0.03:saturation=1.12,colorbalance=rs=0.04:gs=0.01:bs=-0.04:rh=0.06:gh=0.02:bh=-0.05,unsharp=5:5:0.5:3:3:0.0",
    "adoracion_calida": "eq=contrast=1.06:brightness=0.01:saturation=0.95,colorbalance=rm=0.05:gm=0.02:bm=-0.04:rh=0.04:gh=0.02:bh=-0.03",
    "juvenil_vibrante": "eq=contrast=1.12:brightness=0.01:saturation=1.22,unsharp=5:5:0.8:3:3:0.4",
    "minimal_limpio": "eq=contrast=1.08:brightness=0.0:saturation=1.05,unsharp=5:5:0.6:3:3:0.0",
}

SFX_DIR = os.path.join(RAIZ, "Biblioteca", "SFX")


def main():
    parser = argparse.ArgumentParser(description="Procesar clip de predicación con color, mastering de voz y SFX")
    parser.add_argument("--input", required=True, help="Video de entrada")
    parser.add_argument("--output", required=True, help="Video de salida procesado")
    parser.add_argument("--preset", default="reino_epico", choices=list(COLOR_PRESETS.keys()),
                        help="Preset visual del ministerio")
    parser.add_argument("--add-pad", action="store_true", help="Añadir pad cálido de adoración de fondo")
    parser.add_argument("--add-boom", action="store_true", help="Añadir impacto Kingdom Boom en el gancho (0.3s)")
    parser.add_argument("--pad-volume", type=float, default=0.08, help="Volumen del pad (0.08 ~ -22dB)")
    parser.add_argument("--boom-volume", type=float, default=0.40, help="Volumen del impacto inicial")

    args = parser.parse_args()

    if not os.path.isfile(args.input):
        print(json.dumps({"error": f"Archivo no encontrado: {args.input}"}))
        sys.exit(1)

    os.makedirs(os.path.dirname(os.path.abspath(args.output)), exist_ok=True)

    vf_chain = COLOR_PRESETS[args.preset]
    voice_af = "highpass=f=80,acompressor=threshold=-18dB:ratio=3:attack=15:release=250:makeup=2,loudnorm=I=-14:TP=-1.5:LRA=11"

    pad_path = os.path.join(SFX_DIR, "07_warm_worship_pad_loop.wav")
    boom_path = os.path.join(SFX_DIR, "04_kingdom_boom_impact.wav")

    cmd = ["ffmpeg", "-y", "-i", args.input]
    inputs_count = 1
    mix_labels = ["[voz]"]
    filter_parts = [f"[0:a]{voice_af}[voz]"]

    if args.add_pad and os.path.isfile(pad_path):
        cmd.extend(["-stream_loop", "-1", "-i", pad_path])
        pad_idx = inputs_count
        inputs_count += 1
        filter_parts.append(f"[{pad_idx}:a]volume={args.pad_volume}[pad]")
        mix_labels.append("[pad]")

    if args.add_boom and os.path.isfile(boom_path):
        cmd.extend(["-i", boom_path])
        boom_idx = inputs_count
        inputs_count += 1
        filter_parts.append(f"[{boom_idx}:a]adelay=300|300,volume={args.boom_volume}[boom]")
        mix_labels.append("[boom]")

    if len(mix_labels) > 1:
        joined_labels = "".join(mix_labels)
        filter_parts.append(
            f"{joined_labels}amix=inputs={len(mix_labels)}:duration=first:dropout_transition=2:normalize=0[aout]"
        )
        audio_map = "[aout]"
    else:
        audio_map = "[voz]"

    filter_complex = ";".join(filter_parts)

    cmd.extend([
        "-vf", vf_chain,
        "-filter_complex", filter_complex,
        "-map", "0:v",
        "-map", audio_map,
        "-c:v", "libx264", "-preset", "fast", "-crf", "18",
        "-pix_fmt", "yuv420p", "-movflags", "+faststart",
        "-c:a", "aac", "-b:a", "192k", "-ar", "48000",
        args.output
    ])

    result = subprocess.run(cmd, capture_output=True, text=True)
    if result.returncode != 0:
        print(json.dumps({"error": "FFmpeg falló", "stderr": result.stderr[-500:]}))
        sys.exit(1)

    size_mb = round(os.path.getsize(args.output) / (1024 * 1024), 2)
    print(json.dumps({
        "status": "ok",
        "input": args.input,
        "output": args.output,
        "preset": args.preset,
        "pad_mixed": args.add_pad,
        "boom_mixed": args.add_boom,
        "size_mb": size_mb
    }, indent=2))


if __name__ == "__main__":
    main()
