"""Paso 3 — Video base (solo cortes) + voz editada.

Video: cada segmento sale del intermedio SDR all-intra con el número exacto de fotogramas.
Voz: se corta del audio ORIGINAL en PCM, sin EQ, compresión ni limpieza; solo fundidos de 10 ms.
"""
import json
import os
import shutil
import subprocess

BASE = os.path.dirname(os.path.abspath(__file__))
R = os.path.join(BASE, "render")
SEG = os.path.join(R, "segmentos")
os.makedirs(SEG, exist_ok=True)
FPS = 30
SR = 48000
edl = json.load(open(os.path.join(BASE, "edl.json"), encoding="utf-8-sig"))


def run(cmd):
    subprocess.run(cmd, check=True)


lista_v, lista_a, total = [], [], 0
for i, s in enumerate(edl["segmentos"]):
    f_in, f_out = round(s["src_in"] * FPS), round(s["src_out"] * FPS)
    n = f_out - f_in
    total += n
    t_in, dur = f_in / FPS, n / FPS
    v, a = os.path.join(SEG, f"v{i:03d}.mp4"), os.path.join(SEG, f"a{i:03d}.wav")
    run(["ffmpeg", "-y", "-loglevel", "error", "-ss", f"{t_in:.6f}", "-i", os.path.join(R, "sdr_intra.mp4"),
         "-frames:v", str(n), "-an", "-vf", "unsharp=5:5:0.45:5:5:0.0",
         "-c:v", "libx264", "-preset", "medium", "-crf", "10", "-g", "30",
         "-pix_fmt", "yuv420p", "-r", str(FPS), v])
    run(["ffmpeg", "-y", "-loglevel", "error", "-ss", f"{t_in:.6f}", "-i", os.path.join(R, "voz_original.wav"),
         "-af", f"atrim=end_sample={round(dur * SR)},afade=t=in:d=0.01,afade=t=out:st={dur - 0.01:.4f}:d=0.01",
         "-c:a", "pcm_s16le", a])
    lista_v.append(f"file '{v}'")
    lista_a.append(f"file '{a}'")

open(os.path.join(R, "lista_v.txt"), "w").write("\n".join(lista_v).replace("\\", "/"))
open(os.path.join(R, "lista_a.txt"), "w").write("\n".join(lista_a).replace("\\", "/"))
run(["ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", os.path.join(R, "lista_v.txt"),
     "-c", "copy", os.path.join(R, "base.mp4")])
run(["ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", os.path.join(R, "lista_a.txt"),
     "-c", "copy", os.path.join(R, "voz_editada.wav")])
shutil.copy(os.path.join(R, "base.mp4"), os.path.join(BASE, "remotion", "public", "base.mp4"))
print(f"ok: {total} fotogramas = {total / FPS:.2f} s")
