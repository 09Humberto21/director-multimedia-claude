"""Busca y descarga efectos de sonido CC0 de Openverse (más de 5 millones de audios con licencia abierta, sin registro).

Uso: python openverse.py "consulta en inglés" [n=3] [max_seg=8]
     -> <raiz>\Biblioteca\SFX\openverse\<consulta>\ con los archivos y creditos.json
Nota: Freesound y Wikimedia bloquean muchas descargas automáticas. Sirve para lo que sí baje; no hay que depender de él.
"""
import json
import os
import re
import subprocess
import sys
import urllib.parse

SKILL = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
_cfg = os.path.join(SKILL, "config.json")
RAIZ = json.load(open(_cfg, encoding="utf-8-sig"))["raiz"] if os.path.exists(_cfg) else os.path.join(os.path.expanduser("~"), "Desktop", "Editor IA")
UA = "director-multimedia/1.0"

q = sys.argv[1]
n = int(sys.argv[2]) if len(sys.argv) > 2 else 3
maxs = float(sys.argv[3]) if len(sys.argv) > 3 else 8
dest = os.path.join(RAIZ, "Biblioteca", "SFX", "openverse", re.sub(r"[^a-z0-9]+", "_", q.lower()).strip("_"))
url = "https://api.openverse.org/v1/audio/?" + urllib.parse.urlencode({"q": q, "license": "cc0", "page_size": 20})
res = json.loads(subprocess.run(["curl", "-s", "-A", UA, url], capture_output=True, check=True).stdout)["results"]
res = [r for r in res if r.get("duration") and r["duration"] / 1000 <= maxs]
os.makedirs(dest, exist_ok=True)
creditos = []
for r in res:
    if len(creditos) >= n:
        break
    ext = os.path.splitext(urllib.parse.urlparse(r["url"]).path)[1] or ".mp3"
    nombre = re.sub(r"[^A-Za-z0-9]+", "_", r["title"])[:40].strip("_") + "_" + r["id"][:6] + ext
    ok = subprocess.run(["curl", "-s", "-L", "--fail", "-A", UA, "-o", os.path.join(dest, nombre), r["url"]]).returncode == 0
    if not ok:
        print(f"no se pudo bajar (la fuente lo bloquea): {r['title'][:50]} ({r['source']})")
        continue
    creditos.append({"archivo": nombre, "titulo": r["title"], "autor": r.get("creator"), "licencia": r["license"],
                     "fuente": r["source"], "pagina": r.get("foreign_landing_url"), "seg": r["duration"] / 1000})
    print(f"{nombre}  ({r['duration'] / 1000:.1f} s, {r['source']})")
json.dump(creditos, open(os.path.join(dest, "creditos.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(f"{len(creditos)} archivo(s) en {dest}")
