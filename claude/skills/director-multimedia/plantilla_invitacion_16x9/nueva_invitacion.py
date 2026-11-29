"""Paso 1 — Crea un proyecto de "Invitación 16:9" a partir del video de una persona (saludo, invitación, anuncio).

Uso:
  python nueva_invitacion.py "<ruta del video>" nombre_proyecto [--modelo small]

Hace:
  1. Proyectos\\<nombre>\\ con remotion\\ (node_modules por junction), fuentes y los scripts mezcla.py / exportar.py
  2. remotion\\public\\base.mp4: 1920x1080 30 fps, limpieza suave de ruido, nitidez y color cálido (sirve para videos de WhatsApp)
  3. render\\voz.wav: voz con la cadena estándar (highpass + compresor + loudnorm -14)
  4. render\\words.json: palabras con tiempos (Faster-Whisper) y un BORRADOR de remotion\\src\\guion.json con frases
Nunca modifica el video original. Después: revisar guion.json (textos, correcciones de nombres, palabras doradas, fecha, cierre).
"""
import json
import os
import re
import shutil
import subprocess
import sys

from comun import FUENTES, NODE_MODULES, PROYECTOS, VOZ_CADENA

AQUI = os.path.dirname(os.path.abspath(__file__))


def run(cmd):
    print(">", " ".join(str(c) for c in cmd)[:150])
    subprocess.run(cmd, check=True)


def frases_de(words, max_pal=8, pausa=0.45):
    """Agrupa palabras en frases cortas: corta en punto/coma, en pausas o cada max_pal palabras."""
    out, cur = [], []
    for i, w in enumerate(words):
        cur.append(w)
        sig = words[i + 1] if i + 1 < len(words) else None
        fin = (re.search(r"[.!?]$", w["w"]) or (re.search(r",$", w["w"]) and len(cur) >= 4)
               or len(cur) >= max_pal or (sig and sig["a"] - w["b"] > pausa) or not sig)
        if fin:
            out.append({"a": round(cur[0]["a"], 2), "b": round(cur[-1]["b"], 2), "txt": " ".join(x["w"] for x in cur)})
            cur = []
    return out


def main():
    video, nombre = sys.argv[1], sys.argv[2]
    modelo = sys.argv[sys.argv.index("--modelo") + 1] if "--modelo" in sys.argv else "small"
    dest = os.path.join(PROYECTOS, nombre)
    R = os.path.join(dest, "render")
    os.makedirs(R, exist_ok=True)
    shutil.copytree(os.path.join(AQUI, "remotion"), os.path.join(dest, "remotion"), dirs_exist_ok=True)
    for f in ("comun.py", "mezcla.py", "exportar.py"):
        shutil.copy(os.path.join(AQUI, f), dest)
    os.makedirs(os.path.join(dest, "remotion", "public", "img"), exist_ok=True)
    if os.path.isdir(FUENTES):
        shutil.copytree(FUENTES, os.path.join(dest, "remotion", "public", "fonts"), dirs_exist_ok=True)
    nm = os.path.join(dest, "remotion", "node_modules")
    if not os.path.exists(nm):
        subprocess.run(["cmd", "/c", "mklink", "/J", nm, NODE_MODULES], check=True, capture_output=True)

    base = os.path.join(dest, "remotion", "public", "base.mp4")
    if not os.path.exists(base):
        run(["ffmpeg", "-y", "-loglevel", "error", "-i", video, "-an", "-vf",
             "hqdn3d=1.5:1.5:4:4,scale=1920:1080:force_original_aspect_ratio=decrease:flags=lanczos,"
             "pad=1920:1080:(ow-iw)/2:(oh-ih)/2:color=black,unsharp=5:5:0.6:3:3:0,"
             "eq=contrast=1.06:brightness=-0.01:saturation=1.04,colorbalance=rs=0.02:bs=-0.02:rh=0.03:bh=-0.02,fps=30,format=yuv420p",
             "-c:v", "libx264", "-crf", "12", "-preset", "slow", base])
    run(["ffmpeg", "-y", "-loglevel", "error", "-i", video, "-af", VOZ_CADENA, "-ar", "48000", "-ac", "2", os.path.join(R, "voz.wav")])
    dur = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", video],
                               capture_output=True, text=True, check=True).stdout)

    wpath = os.path.join(R, "words.json")
    if not os.path.exists(wpath):
        from faster_whisper import WhisperModel
        m = WhisperModel(modelo, device="cpu", compute_type="int8")
        segs, _ = m.transcribe(video, language="es", beam_size=5, word_timestamps=True)
        words = [{"w": x.word.strip(), "a": round(x.start, 2), "b": round(x.end, 2)} for s in segs for x in s.words]
        json.dump(words, open(wpath, "w", encoding="utf-8"), ensure_ascii=False)
    words = json.load(open(wpath, encoding="utf-8"))
    print(" ".join(f'{w["w"]}@{w["a"]}' for w in words))

    gpath = os.path.join(dest, "remotion", "src", "guion.json")
    g = json.load(open(os.path.join(AQUI, "ejemplos", "guion_ejemplo.json"), encoding="utf-8"))
    g["video"] = {"inicio": 5.6, "dur": round(dur, 2), "fin_util": round(dur - 0.2, 2)}
    g["frases"] = frases_de(words)
    json.dump(g, open(gpath, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print("\nproyecto listo:", dest)
    print("siguiente: editar remotion\\src\\guion.json, poner los flyers en remotion\\public\\img\\ y revisar fotos con")
    print("  cd remotion; node render.mjs stills \"1,3,4.5,9,20,40\" 0.5")


if __name__ == "__main__":
    main()
