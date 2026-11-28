"""Extrae un segmento de un servicio largo (sin tocar Crudos) y opcionalmente lo acelera.

Uso:
  python extraer_segmento.py "<Crudos\\SERVICIO.mp4>" INICIO FIN "<salida.mp4>" [--velocidad 1.2]
  (INICIO/FIN en segundos o mm:ss o hh:mm:ss, tiempos del ORIGINAL)

- HDR (HLG/PQ del S25) -> SDR con tonemap; vertical 1080x1920, 30 fps, H.264 crf 12 (calidad de trabajo).
- Velocidad: video con setpts y voz con atempo (sube el ritmo SIN volver la voz aguda).
El resultado va a Proyectos\\... y se trabaja con nuevo_proyecto.py como cualquier clip.
"""
import json
import subprocess
import sys


def seg(v):
    p = [float(x) for x in str(v).split(":")]
    s = 0.0
    for x in p:
        s = s * 60 + x
    return s


crudo, ini, fin, salida = sys.argv[1], seg(sys.argv[2]), seg(sys.argv[3]), sys.argv[4]
vel = float(sys.argv[sys.argv.index("--velocidad") + 1]) if "--velocidad" in sys.argv else 1.0
info = json.loads(subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=color_transfer",
                                  "-of", "json", crudo], capture_output=True, text=True, check=True).stdout)["streams"][0]
hdr = info.get("color_transfer") in ("arib-std-b67", "smpte2084")
tono = ("zscale=t=linear:npl=100,format=gbrpf32le,zscale=p=bt709,tonemap=hable:desat=0,zscale=t=bt709:m=bt709:r=tv,format=yuv420p,"
        if hdr else "")
vf = f"{tono}scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,setpts=PTS/{vel},fps=30,format=yuv420p"
af = f"atempo={vel}" if vel != 1.0 else "anull"
subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-ss", f"{ini:.3f}", "-to", f"{fin:.3f}", "-i", crudo,
                "-vf", vf, "-af", af, "-c:v", "libx264", "-preset", "medium", "-crf", "12",
                "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709",
                "-c:a", "pcm_s16le", "-ar", "48000", "-ac", "2", salida if salida.endswith(".mov") else salida.rsplit(".", 1)[0] + ".mov"],
               check=True)
print(f"ok: {fin - ini:.1f} s del original -> {(fin - ini) / vel:.1f} s a {vel}x | HDR: {hdr}")
