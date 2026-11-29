"""Paso 4 — Une los bloques de Remotion con la mezcla y exporta en 16:9 (pantalla de la iglesia, YouTube, Facebook).

Uso: python exportar.py NOMBRE   -> Exportados\\YouTube_Facebook_16x9\\NOMBRE.mp4 y render\\qa_final.jpg
"""
import os
import subprocess
import sys

from comun import EXPORT_16x9

BASE = os.path.dirname(os.path.abspath(__file__))
R = os.path.join(BASE, "render")
nombre = sys.argv[1] if len(sys.argv) > 1 else os.path.basename(BASE)
os.makedirs(EXPORT_16x9, exist_ok=True)
dest = os.path.join(EXPORT_16x9, nombre + ".mp4")


def run(cmd):
    subprocess.run(cmd, check=True)


run(["ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", os.path.join(R, "lista_bloques.txt"), "-c", "copy", os.path.join(R, "overlay.mp4")])
run(["ffmpeg", "-y", "-loglevel", "error", "-i", os.path.join(R, "overlay.mp4"), "-i", os.path.join(R, "mezcla.wav"), "-map", "0:v", "-map", "1:a",
     "-vf", "scale=in_range=full:out_range=tv,format=yuv420p", "-c:v", "libx264", "-preset", "slow", "-b:v", "15M", "-maxrate", "18M", "-bufsize", "30M",
     "-r", "30", "-g", "60", "-tune", "film", "-profile:v", "high", "-color_range", "tv", "-colorspace", "bt709", "-color_primaries", "bt709",
     "-color_trc", "bt709", "-c:a", "aac", "-b:a", "256k", "-ar", "48000", "-movflags", "+faststart", "-shortest", dest])
run(["ffmpeg", "-y", "-loglevel", "error", "-i", dest, "-vf", "fps=1/2.2,scale=320:-2,tile=5x4", "-frames:v", "1", os.path.join(R, "qa_final.jpg")])
print("exportado:", dest)
