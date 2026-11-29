"""Paso 3 — Mezcla: voz + fondo (pad o música) con ducking + efectos de sonido en el cuadro exacto de cada animación.

Uso: python mezcla.py   -> render\\mezcla.wav (-14 LUFS, pico -1.5 dBTP)

- Los efectos salen de la paleta de earshot (Biblioteca\\SFX\\earshot\\*.wav). Si falta alguno, se renderiza con earshot.
  Sin earshot instalado, se usan los 8 efectos clásicos de Biblioteca\\SFX.
- Los tiempos se calculan solos desde guion.json (intro, rótulo, fecha, luces, cierre). Para agregar más:
  "sfx_extra": [["nombre", segundo_del_pico, dB], ...] en guion.json.
- Música en lugar del pad: "musica": {"archivo": "ruta.wav|mp3", "db": -20} en guion.json (Flow Music u otra con derechos).
- "campanas": true agrega campanas de trineo reales (Biblioteca\\SFX\\openverse\\sleigh_bells\\) en el nombre y en el cambio de flyer.
Revisar después con los oídos de earshot:  <earshot_py> -m earshot timeline render\\mezcla.wav
"""
import glob
import json
import os
import subprocess

import numpy as np
import soundfile as sf

from comun import EARSHOT_PY, SFX

BASE = os.path.dirname(os.path.abspath(__file__))
R = os.path.join(BASE, "render")
SR = 48000
g = json.load(open(os.path.join(BASE, "remotion", "src", "guion.json"), encoding="utf-8"))
VID0, FIN = g["video"]["inicio"], g["video"]["fin_util"]
OUT0 = VID0 + FIN
T = OUT0 + g["cierre"]["dur"]
SWAP = g["cierre"].get("cambio", 4.6)

# paleta: nombre -> (id en el banco de earshot, segundo del pico dentro del archivo, respaldo clásico)
PALETA = {
    "impact_swell": ("impact/swell", .616, "04_kingdom_boom_impact.wav"), "spark": ("logo_sting/spark", .011, "05_soft_shimmer_reveal.wav"),
    "whoosh_soft": ("swish/soft", .11, "02_whoosh_fast_transition.wav"), "celesta": ("mallet/celesta", .024, "05_soft_shimmer_reveal.wav"),
    "soft_bloom": ("logo_sting/soft_bloom", .298, "05_soft_shimmer_reveal.wav"), "click_glass": ("pro_click/glass", .004, None),
    "glock": ("mallet/glock", .011, None), "shimmer": ("shimmer/m0", .746, "05_soft_shimmer_reveal.wav"),
    "shimmer2": ("shimmer/m4", .786, "05_soft_shimmer_reveal.wav"), "whoosh_swell": ("whoosh_big/swell", .436, "02_whoosh_fast_transition.wav"),
    "rev_cymbal": ("reverse_swell/cymbal", .518, "03_holy_riser_swell.wav"), "pop": ("pop/3", .004, None),
    "whoosh_glass": ("logo_sting/whoosh_glass", .201, "02_whoosh_fast_transition.wav"), "whoosh_cape": ("whoosh_big/cape", .459, "02_whoosh_fast_transition.wav"),
    "thump_airy": ("whoosh_big/thump_airy", .153, "01_cinematic_sub_drop.wav"), "up4": ("mallet/up4", .336, None),
    "flourish": ("mallet/flourish", .051, None), "small_bell": ("fit/bell/small_bell", .062, None),
}
PAL_DIR = os.path.join(SFX, "earshot")


def cargar(p):
    x, sr = sf.read(p, always_2d=True, dtype="float32")
    if sr != SR:
        tmp = os.path.join(R, "_tmp.wav")
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", p, "-ar", str(SR), tmp], check=True)
        x, _ = sf.read(tmp, always_2d=True, dtype="float32")
        os.remove(tmp)
    return x if x.shape[1] == 2 else np.repeat(x[:, :1], 2, axis=1)


def sonido(nombre):
    """Devuelve (audio, pico) del efecto; lo renderiza con earshot si hace falta."""
    ident, pico, respaldo = PALETA[nombre]
    p = os.path.join(PAL_DIR, nombre + ".wav")
    if not os.path.exists(p) and os.path.exists(EARSHOT_PY):
        os.makedirs(PAL_DIR, exist_ok=True)
        subprocess.run([EARSHOT_PY, "-m", "earshot", "sfx", "render", ident, "-o", p, "--sr", "48000"], check=True, capture_output=True)
    if os.path.exists(p):
        return cargar(p), pico
    if respaldo and os.path.exists(os.path.join(SFX, respaldo)):
        return cargar(os.path.join(SFX, respaldo)), 0.05
    return None, 0


N = int(T * SR)
mix = np.zeros((N, 2), np.float32)


def poner(x, t0, db, dur=None, fade=0.25):
    if x is None:
        return
    if dur:
        x = x[: int(dur * SR)].copy()
        f = int(fade * SR)
        x[-f:] *= np.linspace(1, 0, f)[:, None]
    i = max(0, int(t0 * SR))
    j = min(N, i + len(x))
    mix[i:j] += x[: j - i] * 10 ** (db / 20)


# ── cues automáticos desde la estructura del guion ──
C = OUT0
cues = [("impact_swell", 0.62, -3), ("spark", 0.32, -18), ("whoosh_soft", 0.95, -9), ("celesta", 1.03, -13), ("soft_bloom", 1.5, -11),
        ("click_glass", 2.05, -15), ("glock", 2.52, -17), ("shimmer", 3.4, -18), ("whoosh_swell", VID0 - 0.3, -11), ("rev_cymbal", VID0 + 0.02, -13),
        ("whoosh_cape", C + 0.3, -11), ("thump_airy", C + 0.55, -13), ("celesta", C + 0.78, -15), ("soft_bloom", C + 1.0, -13),
        ("small_bell", T - 1.0, -20)]
if g["cierre"].get("chip_valor"):
    cues.append(("up4", C + 2.25, -15))
if len(g["cierre"]["flyers"]) > 1:
    cues += [("whoosh_swell", C + SWAP + 0.25, -12), ("thump_airy", C + SWAP + 0.65, -14), ("flourish", C + SWAP + 0.4, -17)]
if g.get("rotulo"):
    cues += [("pop", VID0 + g["rotulo"]["a"] - 0.2, -17), ("shimmer2", VID0 + g["rotulo"]["a"] + 0.35, -22)]
if g.get("fecha"):
    cues += [("whoosh_glass", VID0 + g["fecha"]["a"] - 0.25, -17), ("click_glass", VID0 + g["fecha"]["hora_a"], -15)]
for a in g.get("luces", []):
    cues.append(("shimmer2" if len(cues) % 2 else "shimmer", VID0 + a - 0.2, -23))
cues += [tuple(c) for c in g.get("sfx_extra", [])]
for nombre, tp, db in cues:
    x, pico = sonido(nombre)
    poner(x, tp - pico, db)

if g.get("campanas"):
    cand = glob.glob(os.path.join(SFX, "openverse", "sleigh_bells", "*.wav"))
    if cand:
        cb = cargar(cand[0])
        poner(cb, 2.9, -15, 2.2)
        if len(g["cierre"]["flyers"]) > 1:
            poner(cb, C + SWAP + 0.4, -17, 2.5)

# ── voz ──
voz = cargar(os.path.join(R, "voz.wav"))
i0 = int(VID0 * SR)
mix[i0:i0 + len(voz)] += voz[: N - i0]

# ── fondo con ducking: -13 dB sin voz, -26 dB con voz (pad) ──
mus = g.get("musica")
fondo = cargar(mus["archivo"]) if mus else cargar(os.path.join(SFX, "07_warm_worship_pad_loop.wav"))
fondo = np.tile(fondo, (N // len(fondo) + 1, 1))[:N]
env = np.zeros(N, np.float32)
v = np.abs(voz).mean(axis=1)
w = int(0.05 * SR)
rms = np.sqrt(np.convolve(v ** 2, np.ones(w) / w, mode="same"))
env[i0:i0 + len(rms)] = rms[: N - i0]
habla = np.convolve((env > 0.02).astype(np.float32), np.ones(int(0.6 * SR)) / int(0.6 * SR), mode="same")
alto, bajo = (-13, -26) if not mus else (mus.get("db", -20) + 6, mus.get("db", -20) - 4)
gan = 10 ** ((alto + (bajo - alto) * np.clip(habla * 1.5, 0, 1)) / 20)
t = np.arange(N) / SR
gan *= np.clip(t / 1.2, 0, 1) * np.clip((T - t) / 3.0, 0, 1)
mix += fondo * gan[:, None]

sf.write(os.path.join(R, "mezcla_cruda.wav"), mix, SR, subtype="FLOAT")
subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", os.path.join(R, "mezcla_cruda.wav"), "-af", "loudnorm=I=-14:TP=-1.5:LRA=11",
                "-ar", "48000", os.path.join(R, "mezcla.wav")], check=True)
print(f"mezcla lista: {T:.1f} s, {len(cues)} efectos")
