"""Paso 8 — Une los bloques de Remotion, pone el audio y exporta para Instagram/TikTok.

Uso: python exportar.py NOMBRE   -> Exportados\\Reels_TikTok_Shorts_9x16\\NOMBRE_CON_PAD.mp4,
                                    NOMBRE_PARA_TENDENCIA.mp4 y NOMBRE_PORTADA.jpg
"""
import json
import os
import json as _json
CFG = _json.load(open(os.environ.get("DM_CONFIG") or os.path.expanduser(r"~\.claude\skills\director-multimedia\config.json"), encoding="utf-8-sig"))
RAIZ = CFG["raiz"]
import subprocess
import sys

BASE = os.path.dirname(os.path.abspath(__file__))
R = os.path.join(BASE, "render")
DEST = os.path.join(RAIZ, "Exportados", "Reels_TikTok_Shorts_9x16")
nombre = sys.argv[1] if len(sys.argv) > 1 else os.path.basename(BASE)
portada_t = sys.argv[2] if len(sys.argv) > 2 else "1.6"
os.makedirs(DEST, exist_ok=True)
_g = json.load(open(os.path.join(BASE, "remotion", "src", "guion.json"), encoding="utf-8-sig"))
CON = "CON_MUSICA" if _g.get("musica") else "CON_PAD"


def run(cmd):
    subprocess.run(cmd, check=True)


run(["ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", os.path.join(R, "lista_bloques.txt"),
     "-c", "copy", os.path.join(R, "overlay.mp4")])
for mezcla, sufijo in (("mezcla_con_pad.wav", CON), ("mezcla_para_tendencia.wav", "PARA_TENDENCIA")):
    run(["ffmpeg", "-y", "-loglevel", "error", "-i", os.path.join(R, "overlay.mp4"), "-i", os.path.join(R, mezcla),
         "-map", "0:v", "-map", "1:a", "-vf", "scale=in_range=full:out_range=tv,format=yuv420p",
         "-c:v", "libx264", "-preset", "slow", "-b:v", "15M", "-maxrate", "18M", "-bufsize", "30M", "-r", "30", "-g", "60",
         "-tune", "film", "-profile:v", "high", "-level", "4.2",
         "-color_range", "tv", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709",
         "-c:a", "aac", "-b:a", "256k", "-ar", "48000", "-movflags", "+faststart", "-shortest",
         os.path.join(DEST, f"{nombre}_{sufijo}.mp4")])
run(["ffmpeg", "-y", "-loglevel", "error", "-ss", portada_t, "-i", os.path.join(R, "overlay.mp4"), "-frames:v", "1",
     "-q:v", "2", os.path.join(DEST, f"{nombre}_PORTADA.jpg")])
run(["ffmpeg", "-y", "-loglevel", "error", "-i", os.path.join(DEST, f"{nombre}_{CON}.mp4"),
     "-vf", "fps=1/3.5,scale=200:-2,tile=10x6", "-frames:v", "1", os.path.join(R, "qa_final.jpg")])
print("exportado en", DEST)
