"""Paso 6 — Mezcla de audio. La VOZ entra intacta.

Música propia (Flow Music u otra con derechos): en guion.json
  "musica": {"archivo": "render/flow_audio/M01.wav", "a": 0, "desde": 0, "lufs": -27, "fade_in": 1.5, "fade_out": 3, "ducking": true}
reemplaza al pad en la versión con música (exportar.py la llama _CON_MUSICA). La música baja sola cuando hay voz.

Efectos: cada elemento de guion.json puede traer "sfx": [{"tipo": "whoosh", "vol": 0.3, "t": opcional}]
(si no hay "t" se usa el "a" del elemento), más la lista "sfx_extra": [[t, tipo, vol], ...].
Versiones: render/mezcla_con_pad.wav (pad cálido muy bajo) y render/mezcla_para_tendencia.wav (sin música).
Ganancia general uniforme de -2.5 dB a toda la mezcla para que voz + efectos no saturen.
"""
import json
import os
import json as _json
CFG = _json.load(open(os.environ.get("DM_CONFIG") or os.path.expanduser(r"~\.claude\skills\director-multimedia\config.json"), encoding="utf-8-sig"))
RAIZ = CFG["raiz"]
import subprocess

BASE = os.path.dirname(os.path.abspath(__file__))
R = os.path.join(BASE, "render")
SFX = os.path.join(RAIZ, "Biblioteca", "SFX")
F = {
    "drop": "01_cinematic_sub_drop.wav", "whoosh": "02_whoosh_fast_transition.wav",
    "riser": "03_holy_riser_swell.wav", "boom": "04_kingdom_boom_impact.wav",
    "shimmer": "05_soft_shimmer_reveal.wav", "shutter": "06_camera_shutter_flash.wav",
    "pulso": "08_heartbeat_tension_pulse.wav",
    # micro efectos propios (Biblioteca\SFX\micro, sin derechos de terceros)
    "pop": r"micro\m_pop.wav", "tick": r"micro\m_tick.wav", "brillo": r"micro\m_brillo.wav",
    "aire": r"micro\m_aire.wav", "papel": r"micro\m_papel.wav", "cristal": r"micro\m_cristal.wav",
}
guion = json.load(open(os.path.join(BASE, "remotion", "src", "guion.json"), encoding="utf-8-sig"))
DUR = json.load(open(os.path.join(BASE, "edl.json"), encoding="utf-8-sig"))["duracion"] + guion.get("extra_final", 0)

eventos = [tuple(e) for e in guion.get("sfx_extra", [])]
for el in guion["elementos"]:
    for s in el.get("sfx", []):
        eventos.append((s.get("t", el.get("a", el.get("at", 0))), s["tipo"], s.get("vol", 0.3)))


# ── Micro efectos automáticos ("micro_auto": true en guion.json) ──
# brillo en las palabras con acento, aire en las palabras en cursiva, y detalles en gráficos.
def _norm(s):
    s = guion.get("correcciones", {}).get(s, s)
    return "".join(c for c in s.lower() if c.isalnum() or c in "áéíóúüñ")


if guion.get("micro_auto"):
    subs = guion.get("subtitulos", {})
    ocultos = [(e["a"], e["b"]) for e in guion["elementos"] if e["tipo"] in ("palabra_detras", "golpe")] + [tuple(x) for x in subs.get("ocultar", [])]
    acentos = subs.get("acentos", [])
    serif = {_norm(w) for w in subs.get("serif", [])}
    ultimo = -9.0
    palabras = json.load(open(os.path.join(BASE, "edl.json"), encoding="utf-8-sig"))["palabras"]
    for w in palabras:
        t0, n = w["start"], _norm(w["word"])
        if any(a <= t0 < b for a, b in ocultos) or t0 - ultimo < 2.2:
            continue
        if any(_norm(a["w"]) == n and ("t" not in a or abs(a["t"] - t0) < 1.5) for a in acentos):
            eventos.append((max(0, t0 - 0.03), "brillo", 0.16))
            ultimo = t0
        elif n in serif:
            eventos.append((max(0, t0 - 0.18), "aire", 0.2))
            ultimo = t0
    for e in guion["elementos"]:
        tipo = e["tipo"]
        if tipo == "collage_papel":
            eventos += [(f["at"] - 0.05, "papel", 0.4) for f in e["fotos"]]
        elif tipo == "etiquetas":
            eventos += [(it["at"] + 0.05, "pop", 0.22) for it in e["items"]]
        elif tipo == "palabras_flotantes":
            eventos += [(it["at"] - 0.02, "pop", 0.18) for it in e["items"]]
        elif tipo == "tarjetas":
            eventos += [(it["at"], "papel", 0.3) for it in e["items"]]
        elif tipo == "cuenta_chip":
            eventos.append((e["a"] + 0.05, "cristal", 0.22))
            eventos += [(b - 0.05, "cristal", 0.18) for a, b in e.get("ocultar", [])]
        elif tipo == "cuenta_tarjeta":
            eventos.append((e["a"] + 0.1, "cristal", 0.25))
            eventos += [(e["a"] + 0.47 + i * 0.16, "tick", 0.22) for i in range(4)]
        elif tipo == "final":
            eventos += [(e["a"] + 0.2, "aire", 0.22), (e["a"] + 0.5, "cristal", 0.25), (e["a"] + 0.9, "pop", 0.18)]
        elif tipo == "nombre":
            eventos.append((e.get("sub_at", e["a"] + 1), "pop", 0.2))
        elif tipo == "calendario" and e.get("etiqueta"):
            eventos.append((e["etiqueta"]["at"], "papel", 0.3))
eventos.sort()


def mezclar(con_pad, salida):
    cmd = ["ffmpeg", "-y", "-loglevel", "error", "-i", os.path.join(R, "voz_editada.wav")]
    # la voz se rellena con silencio hasta cubrir el cierre extra (si lo hay); sigue intacta
    mus = guion.get("musica") if con_pad else None
    partes = [f"[0:a]apad=whole_dur={DUR:.3f}" + (",asplit=2[voz][clave]" if mus else "[voz]")]
    etiquetas = ["[voz]"]
    for i, (t, k, vol) in enumerate(eventos, start=1):
        cmd += ["-i", F[k] if os.path.isabs(F.get(k, "")) else os.path.join(SFX, F[k])]
        ms = max(0, int(t * 1000))
        partes.append(f"[{i}:a]aformat=sample_rates=48000:channel_layouts=stereo,volume={vol},adelay={ms}|{ms}[e{i}]")
        etiquetas.append(f"[e{i}]")
    if mus:
        # Música de Flow Music: entra en "a", empieza en el segundo "desde" de la pista, y baja sola cuando hay voz (ducking)
        n = len(eventos) + 1
        cmd += ["-i", os.path.join(BASE, mus["archivo"])]
        a = float(mus.get("a", 0))
        ms = int(a * 1000)
        largo = DUR - a
        fi, fo = mus.get("fade_in", 1.5), mus.get("fade_out", 3)
        partes.append(f"[{n}:a]aformat=sample_rates=48000:channel_layouts=stereo,atrim=start={mus.get('desde', 0)},asetpts=PTS-STARTPTS,"
                      f"atrim=0:{largo:.3f},loudnorm=I={mus.get('lufs', -27)}:TP=-6:LRA=9,aresample=48000,"
                      f"afade=t=in:d={fi},afade=t=out:st={max(0, largo - fo):.3f}:d={fo},adelay={ms}|{ms}[m0]")
        if mus.get("ducking", True):
            partes.append("[m0][clave]sidechaincompress=threshold=0.025:ratio=6:attack=25:release=450:makeup=1[mus]")
        else:
            partes.append("[clave]anullsink;[m0]anull[mus]")
        etiquetas.append("[mus]")
    elif con_pad:
        n = len(eventos) + 1
        cmd += ["-stream_loop", "-1", "-i", os.path.join(SFX, "07_warm_worship_pad_loop.wav")]
        partes.append(f"[{n}:a]aformat=sample_rates=48000:channel_layouts=stereo,atrim=0:{DUR},"
                      f"loudnorm=I=-31:TP=-9:LRA=7,aresample=48000,afade=t=in:d=2,afade=t=out:st={DUR - 2.5}:d=2.5[pad]")
        etiquetas.append("[pad]")
    partes.append(f"{''.join(etiquetas)}amix=inputs={len(etiquetas)}:duration=first:normalize=0,volume=0.75,"
                  f"aformat=sample_rates=48000:channel_layouts=stereo[out]")
    cmd += ["-filter_complex", ";".join(partes), "-map", "[out]", "-c:a", "pcm_s24le", salida]
    subprocess.run(cmd, check=True)


mezclar(True, os.path.join(R, "mezcla_con_pad.wav"))
mezclar(False, os.path.join(R, "mezcla_para_tendencia.wav"))
print(f"mezclas ok ({len(eventos)} efectos)")
