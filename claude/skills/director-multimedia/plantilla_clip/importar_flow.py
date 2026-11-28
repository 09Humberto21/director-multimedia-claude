"""Importa lo generado en Google Flow / Flow Music al proyecto (flujo "Camino 1").

Uso (desde la carpeta del proyecto):
  python importar_flow.py                  -> busca en <raiz>\\Generados\\<nombre del proyecto>
  python importar_flow.py "C:\\otra\\carpeta"

Nombres esperados: T01.mp4 (escena), I02.png (imagen), F03.jpg (fondo), M01.mp3 (música); acepta cualquier nombre.
- Videos  -> remotion/public/flow/<código>.mp4  (H.264, 30 fps, sin audio; se conserva su forma: 9:16 o 16:9)
             + render/flow_audio/<código>.wav si el video trae sonido (por si se quiere usar)
- Imágenes -> remotion/public/flow/<código>.<ext> (copia exacta)
- Música  -> render/flow_audio/<código>.wav (48 kHz estéreo)
Nunca modifica los archivos originales. Imprime una tabla para escribir guion.json y guarda flow.json.
"""
import json
import os
import shutil
import subprocess
import sys

BASE = os.path.dirname(os.path.abspath(__file__))
PUB = os.path.join(BASE, "remotion", "public", "flow")
AUD = os.path.join(BASE, "render", "flow_audio")
VID = (".mp4", ".mov", ".webm", ".mkv")
IMG = (".png", ".jpg", ".jpeg", ".webp")
MUS = (".mp3", ".wav", ".m4a", ".aac", ".flac", ".ogg")

if len(sys.argv) > 1:
    ORIGEN = sys.argv[1]
else:
    raiz = os.path.dirname(os.path.dirname(BASE))  # ...\Editor IA\Proyectos\<p> -> ...\Editor IA
    ORIGEN = os.path.join(raiz, "Generados", os.path.basename(BASE))
if not os.path.isdir(ORIGEN):
    os.makedirs(ORIGEN, exist_ok=True)
    raise SystemExit(f"Creé la carpeta vacía {ORIGEN}: guarda ahí lo generado en Flow y vuelve a ejecutar.")
os.makedirs(PUB, exist_ok=True)
os.makedirs(AUD, exist_ok=True)


def probe(p):
    r = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration:stream=codec_type,width,height",
                        "-of", "json", p], capture_output=True, text=True)
    j = json.loads(r.stdout or "{}")
    v = next((s for s in j.get("streams", []) if s.get("codec_type") == "video"), {})
    a = any(s.get("codec_type") == "audio" for s in j.get("streams", []))
    return float(j.get("format", {}).get("duration", 0) or 0), v.get("width"), v.get("height"), a


def forma_de(w, h):
    if not w or not h:
        return "?"
    r = h / w
    return "9:16" if r > 1.5 else "4:5" if r > 1.15 else "1:1" if r > 0.87 else "16:9"


def codigo(nombre):
    base = os.path.splitext(nombre)[0]
    return "".join(c if c.isalnum() or c in "-_" else "_" for c in base)


filas = []
for f in sorted(os.listdir(ORIGEN)):
    src = os.path.join(ORIGEN, f)
    ext = os.path.splitext(f)[1].lower()
    if not os.path.isfile(src):
        continue
    c = codigo(f)
    if ext in VID:
        dur, w, h, audio = probe(src)
        dst = os.path.join(PUB, c + ".mp4")
        # par de píxeles par y 30 fps; calidad alta para que no se note la recompresión
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", src, "-an", "-vf", "scale=trunc(iw/2)*2:trunc(ih/2)*2,fps=30,format=yuv420p",
                        "-c:v", "libx264", "-preset", "medium", "-crf", "14", "-g", "15", dst], check=True)
        if audio:
            subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", src, "-vn", "-ar", "48000", "-ac", "2", os.path.join(AUD, c + ".wav")], check=True)
        forma = forma_de(w, h)
        filas.append({"codigo": c, "tipo": "video", "src": f"flow/{c}.mp4", "dur": round(dur, 2), "w": w, "h": h, "forma": forma, "audio": audio})
    elif ext in IMG:
        shutil.copy(src, os.path.join(PUB, c + ext))
        _, w, h, _ = probe(src)
        forma = forma_de(w, h)
        filas.append({"codigo": c, "tipo": "imagen", "src": f"flow/{c}{ext}", "w": w, "h": h, "forma": forma, "ar": round(h / w, 4) if w else 1})
    elif ext in MUS:
        dst = os.path.join(AUD, c + ".wav")
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", src, "-vn", "-ar", "48000", "-ac", "2", dst], check=True)
        dur, *_ = probe(dst)
        filas.append({"codigo": c, "tipo": "musica", "archivo": f"render/flow_audio/{c}.wav", "dur": round(dur, 2)})

json.dump(filas, open(os.path.join(BASE, "flow.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(f"Importado desde {ORIGEN}:")
for r in filas:
    extra = f"{r.get('w')}x{r.get('h')} {r.get('forma', '')}" if r["tipo"] != "musica" else ""
    print(f"  {r['codigo']:10s} {r['tipo']:7s} {str(r.get('dur', '')):>7s}  {extra}  -> {r.get('src', r.get('archivo'))}")
if not filas:
    print("  (no encontré archivos)")
