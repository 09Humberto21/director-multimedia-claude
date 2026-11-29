"""Rutas compartidas de la plantilla de invitación 16:9.

Lee config.json de la skill (lo crea instalar.ps1).
"""
import json
import os

SKILL = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
_cfg_path = os.environ.get("DM_CONFIG") or os.path.join(SKILL, "config.json")
CFG = json.load(open(_cfg_path, encoding="utf-8-sig")) if os.path.exists(_cfg_path) else {}

RAIZ = CFG.get("raiz", os.path.join(os.path.expanduser("~"), "Desktop", "Editor IA"))
PROYECTOS = os.path.join(RAIZ, "Proyectos")
SFX = os.path.join(RAIZ, "Biblioteca", "SFX")
EXPORT_16x9 = os.path.join(RAIZ, "Exportados", "YouTube_Facebook_16x9")

NODE_MODULES = os.path.join(SKILL, "motor_remotion", "node_modules")
FUENTES = os.path.join(SKILL, "plantilla_clip", "remotion", "public", "fonts")

# earshot (efectos de sonido por código + oídos para revisar la mezcla), instalado en su propio venv
EARSHOT_PY = CFG.get("earshot_py", os.path.join(os.path.expanduser("~"), "herramientas", "earshot", ".venv", "Scripts", "python.exe"))

VOZ_CADENA = "highpass=f=80,acompressor=threshold=-18dB:ratio=3:attack=15:release=250:makeup=2,loudnorm=I=-14:TP=-1.5:LRA=11"
