"""Paso 1 — Crea un proyecto de clip a partir de un video en Crudos (receta aprobada 2026-11-27).

Uso:
  python nuevo_proyecto.py "<carpeta de trabajo>\\Crudos\\VIDEO.mp4" nombre_proyecto [--modelo medium]

Hace:
  1. Proyectos\\<nombre>\\ con los scripts de la plantilla, remotion\\ (node_modules por junction) y modelos\\
  2. render\\sdr_intra.mp4: SDR 1080x1920 30 fps all-intra (si el original es HDR HLG/PQ aplica tonemap)
  3. render\\voz_original.wav: audio original en PCM 48 kHz, sin procesar
  4. transcript.json (Faster-Whisper, palabra por palabra) y energia.json (energía cada 10 ms)
Nunca modifica el archivo de Crudos.
"""
import json
import os
import json as _json
CFG = _json.load(open(os.environ.get("DM_CONFIG") or os.path.expanduser(r"~\.claude\skills\director-multimedia\config.json"), encoding="utf-8-sig"))
RAIZ = CFG["raiz"]
import shutil
import subprocess
import sys

PLANTILLA = os.path.dirname(os.path.abspath(__file__))
PROYECTOS = os.path.join(RAIZ, "Proyectos")
NODE_MODULES = os.path.join(os.path.dirname(PLANTILLA), "motor_remotion", "node_modules")
TRANSCRIBE = os.path.join(os.path.dirname(PLANTILLA), "scripts", "transcribir.py")
PY = sys.executable


def run(cmd, **kw):
    print(">", " ".join(str(c) for c in cmd)[:160])
    subprocess.run(cmd, check=True, **kw)


def main():
    crudo, nombre = sys.argv[1], sys.argv[2]
    modelo = sys.argv[sys.argv.index("--modelo") + 1] if "--modelo" in sys.argv else CFG.get("whisper_modelo", "medium")
    dest = os.path.join(PROYECTOS, nombre)
    os.makedirs(os.path.join(dest, "render"), exist_ok=True)

    # 1. plantilla
    for f in os.listdir(PLANTILLA):
        src = os.path.join(PLANTILLA, f)
        if f.endswith(".py") and f != "nuevo_proyecto.py":
            shutil.copy(src, dest)
    shutil.copytree(os.path.join(PLANTILLA, "modelos"), os.path.join(dest, "modelos"), dirs_exist_ok=True)
    shutil.copytree(os.path.join(PLANTILLA, "remotion"), os.path.join(dest, "remotion"), dirs_exist_ok=True)
    for sub in ("cut", "img"):
        os.makedirs(os.path.join(dest, "remotion", "public", sub), exist_ok=True)
    nm = os.path.join(dest, "remotion", "node_modules")
    if not os.path.exists(nm):
        subprocess.run(["cmd", "/c", "mklink", "/J", nm, NODE_MODULES], check=True, capture_output=True)
    logo = os.path.join(RAIZ, "00_Marca", "logo.png")
    if os.path.exists(logo):
        shutil.copy(logo, os.path.join(dest, "remotion", "public", "img", "logo_gf.png"))
    if not os.path.exists(os.path.join(dest, "proyecto.json")):
        json.dump({"crudo": crudo, "bloques": [], "claves_cerrado": [], "zoom": {"gancho": 1.7, "clave": 1.75, "a": 1.35, "b": 1.58}},
                  open(os.path.join(dest, "proyecto.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    guion = os.path.join(dest, "remotion", "src", "guion.json")
    if not os.path.exists(guion):
        json.dump({"elementos": []}, open(guion, "w", encoding="utf-8"))

    # 2. diagnóstico + SDR
    info = json.loads(subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries",
                                      "stream=color_transfer,width,height", "-of", "json", crudo],
                                     capture_output=True, text=True, check=True).stdout)["streams"][0]
    hdr = info.get("color_transfer") in ("arib-std-b67", "smpte2084")
    print(f"video {info.get('width')}x{info.get('height')} | HDR: {hdr}")
    tono = ("zscale=t=linear:npl=100,format=gbrpf32le,zscale=p=bt709,tonemap=hable:desat=0,"
            "zscale=t=bt709:m=bt709:r=tv,format=yuv420p," if hdr else "")
    vf = (f"{tono}scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,fps=30,"
          f"eq=contrast=1.05:saturation=0.92:gamma=0.98,vignette=PI/5,format=yuv420p")
    sdr = os.path.join(dest, "render", "sdr_intra.mp4")
    if not os.path.exists(sdr):
        run(["ffmpeg", "-y", "-loglevel", "error", "-i", crudo, "-an", "-vf", vf, "-c:v", "libx264", "-preset", "fast",
             "-crf", "13", "-g", "1", sdr])
    voz = os.path.join(dest, "render", "voz_original.wav")
    if not os.path.exists(voz):
        run(["ffmpeg", "-y", "-loglevel", "error", "-i", crudo, "-vn", "-c:a", "pcm_s16le", "-ar", "48000", "-ac", "2", voz])

    # 3. transcripción + energía
    tr = os.path.join(dest, "transcript.json")
    if not os.path.exists(tr):
        run([PY, TRANSCRIBE, crudo, "--output", tr, "--model", modelo])
    mono = os.path.join(dest, "render", "audio_mono16k.wav")
    run(["ffmpeg", "-y", "-loglevel", "error", "-i", crudo, "-vn", "-ac", "1", "-ar", "16000", mono])
    import numpy as np
    import wave
    w = wave.open(mono)
    x = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768
    hop, win = 160, 480
    n = (len(x) - win) // hop
    e = np.sqrt(np.array([np.mean(x[i * hop:i * hop + win] ** 2) for i in range(n)]) + 1e-12)
    db = 20 * np.log10(e)
    json.dump({"db_10ms": [round(float(v), 1) for v in db]}, open(os.path.join(dest, "energia.json"), "w"))
    print(f"piso de ruido (p10): {np.percentile(db, 10):.1f} dB  -> umbral sugerido: {np.percentile(db, 10) + 2.5:.1f} dB")
    print("proyecto listo:", dest)


if __name__ == "__main__":
    main()
