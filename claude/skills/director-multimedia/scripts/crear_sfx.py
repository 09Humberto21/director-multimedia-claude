"""Biblioteca de efectos de sonido 100 % propia (sintetizada aquí, sin derechos de autor de terceros).

Crea en <carpeta de trabajo>\\Biblioteca\\SFX los 8 efectos principales y en \\micro los 6 micro efectos.
Todo afinado en Re mayor para combinar con el pad. 48 kHz, estéreo, 24 bits.

Uso: python crear_sfx.py            (usa "raiz" de config.json)
     python crear_sfx.py C:\\otra\\carpeta
"""
import json
import os
import sys
import wave

import numpy as np

SR = 48000
rng = np.random.default_rng(7)

if len(sys.argv) > 1:
    DESTINO = sys.argv[1]
else:
    cfg = json.load(open(os.environ.get("DM_CONFIG") or os.path.expanduser(r"~\.claude\skills\director-multimedia\config.json"), encoding="utf-8-sig"))
    DESTINO = os.path.join(cfg["raiz"], "Biblioteca", "SFX")
MICRO = os.path.join(DESTINO, "micro")
os.makedirs(MICRO, exist_ok=True)


# ───────── utilidades ─────────
def t_(dur):
    return np.arange(int(dur * SR)) / SR


def banda(x, lo, hi):
    X = np.fft.rfft(x)
    f = np.fft.rfftfreq(len(x), 1 / SR)
    suave = np.clip((f - lo) / (lo * 0.3 + 1), 0, 1) * np.clip((hi - f) / (hi * 0.3 + 1), 0, 1)
    return np.fft.irfft(X * suave, len(x))


def pasabajos_variable(x, cortes):
    y = np.zeros_like(x)
    acc = 0.0
    a = 1 - np.exp(-2 * np.pi * np.asarray(cortes) / SR)
    a = np.broadcast_to(a, x.shape)
    for i in range(len(x)):
        acc += a[i] * (x[i] - acc)
        y[i] = acc
    return y


def reverb(m, dur=1.6, mezcla=0.25, brillo=5000):
    ir_t = t_(dur)
    ir = banda(rng.standard_normal(len(ir_t)), 150, brillo) * np.exp(-ir_t / (dur / 5))
    ir /= np.abs(ir).sum() ** 0.5 * 8
    n = len(m) + len(ir)
    hum = np.fft.irfft(np.fft.rfft(m, n) * np.fft.rfft(ir, n), n)[: len(m) + len(ir) // 2]
    seco = np.concatenate([m, np.zeros(len(hum) - len(m))])
    return seco * (1 - mezcla) + hum / (np.abs(hum).max() + 1e-9) * np.abs(m).max() * mezcla


def estereo(m, retardo_ms=0.0, pan=None):
    d = int(retardo_ms * SR / 1000)
    l = m.copy()
    r = np.concatenate([np.zeros(d), m[: len(m) - d]]) if d else m.copy()
    if pan is not None:
        l = l * np.sqrt((1 - pan) / 2) * 1.41
        r = r * np.sqrt((1 + pan) / 2) * 1.41
    return np.stack([l, r], axis=1)


def guardar(carpeta, nombre, x, pico_db):
    if x.ndim == 1:
        x = estereo(x)
    x = x - x.mean(axis=0)
    n = int(0.004 * SR)
    x[-n:] *= np.linspace(1, 0, n)[:, None]
    x = x / (np.abs(x).max() + 1e-9) * 10 ** (pico_db / 20)
    ent = np.clip(np.round(x * 8388607), -8388608, 8388607).astype("<i4")
    with wave.open(os.path.join(carpeta, nombre), "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(3)
        w.setframerate(SR)
        w.writeframes(ent.view(np.uint8).reshape(-1, 4)[:, :3].tobytes())
    print(f"{nombre:34s} {len(x) / SR:5.2f} s")


def campanas(t, notas, paso=0.035, tau=0.3):
    m = np.zeros_like(t)
    for k, fr in enumerate(notas):
        ret = k * paso
        tt = np.clip(t - ret, 0, None)
        on = (t >= ret).astype(float)
        amp = 1 / (1 + 0.25 * k)
        m += amp * on * np.sin(2 * np.pi * fr * tt) * np.exp(-tt / (tau * (1 - 0.1 * k))) * np.minimum(1, tt / 0.003)
        m += 0.12 * amp * on * np.sin(2 * np.pi * fr * 2.76 * tt) * np.exp(-tt / (tau * 0.4))
    return m


D = {"D2": 73.42, "D3": 146.83, "F#3": 185.0, "A3": 220.0, "D4": 293.66, "F#4": 369.99, "A4": 440.0,
     "D5": 587.33, "F#5": 739.99, "A5": 880.0, "D6": 1174.66, "A6": 1760.0, "D7": 2349.32, "F#7": 2959.96}

# ═════════ 8 efectos principales ═════════
# 01 caída sub-grave
t = t_(2.4)
f = 32 + 60 * np.exp(-t / 0.35)
m = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.9) * np.minimum(1, t / 0.01)
m += banda(rng.standard_normal(len(t)), 40, 400) * np.exp(-t / 0.4) * 0.15
guardar(DESTINO, "01_cinematic_sub_drop.wav", reverb(m, 1.5, 0.15, 1200), -3)

# 02 whoosh de transición
t = t_(0.6)
env = np.sin(np.pi * np.clip(t / 0.6, 0, 1) ** 0.8) ** 2
cortes = 300 + 5500 * np.sin(np.pi * np.clip(t / 0.6, 0, 1) ** 0.7)
ruido = rng.standard_normal(len(t))
m = pasabajos_variable(ruido, cortes) - pasabajos_variable(ruido, cortes * 0.2)
guardar(DESTINO, "02_whoosh_fast_transition.wav", estereo(m * env, 0.4, np.linspace(-0.7, 0.7, len(t))), -4)

# 03 subida atmosférica (3 s, termina justo antes del golpe)
t = t_(3.0)
k = t / 3.0
ruido = rng.standard_normal(len(t))
m = (pasabajos_variable(ruido, 300 + 7000 * k ** 2) - pasabajos_variable(ruido, 80 + 600 * k)) * k ** 2.2 * 0.8
fr = D["D3"] * 2 ** (2 * k ** 1.6)
fase = 2 * np.pi * np.cumsum(fr) / SR
m += (np.sin(fase) + 0.4 * np.sin(2 * fase) + 0.2 * np.sin(3 * fase)) * k ** 2.5 * 0.35
m[-int(0.03 * SR):] *= np.linspace(1, 0, int(0.03 * SR))
guardar(DESTINO, "03_holy_riser_swell.wav", estereo(reverb(m, 1.0, 0.2), 0.6), -4)

# 04 impacto épico (boom)
t = t_(2.6)
f = 38 + 85 * np.exp(-t / 0.05)
m = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.55)
m += np.sin(2 * np.pi * 46 * t) * np.exp(-t / 1.1) * 0.5
golpe = np.zeros_like(t)
golpe[: int(0.025 * SR)] = rng.standard_normal(int(0.025 * SR))
m += banda(golpe, 200, 6000) * np.exp(-t / 0.02) * 0.6
guardar(DESTINO, "04_kingdom_boom_impact.wav", estereo(reverb(m, 2.2, 0.3, 2500), 0.3), -2)

# 05 brillo celestial (versículos)
t = t_(2.4)
m = campanas(t, [D["D6"], D["A6"], D["D7"], D["F#7"], D["A5"] * 4], paso=0.06, tau=0.6)
m += banda(rng.standard_normal(len(t)), 6000, 15000) * np.exp(-t / 0.5) * 0.06
guardar(DESTINO, "05_soft_shimmer_reveal.wav", estereo(reverb(m, 2.0, 0.35, 9000), 0.5), -6)

# 06 obturador de cámara
t = t_(0.22)
m = np.zeros_like(t)
for ini, amp in ((0.0, 1.0), (0.075, 0.7)):
    i0 = int(ini * SR)
    n = int(0.012 * SR)
    m[i0: i0 + n] += rng.standard_normal(n) * amp * np.exp(-np.arange(n) / (0.003 * SR))
    tt = np.clip(t - ini, 0, None)
    m += amp * 0.3 * (t >= ini) * np.sin(2 * np.pi * 1900 * tt) * np.exp(-tt / 0.008)
guardar(DESTINO, "06_camera_shutter_flash.wav", banda(m, 900, 10000), -5)

# 07 pad cálido de adoración en Re mayor (15 s, loop sin cortes)
LARGO, CRUCE = 15.0, 2.0
t = t_(LARGO + CRUCE)
m = np.zeros_like(t)
for nota in ("D3", "F#3", "A3", "D4", "A4", "D2"):
    for det in (-0.006, 0.0, 0.0065):
        f0 = D[nota] * (1 + det)
        for h in range(1, 14):
            if f0 * h > 2600:
                break
            amp = (1 / h) * np.exp(-f0 * h / 1100) * (0.6 if nota == "D2" else 1)
            m += amp * np.sin(2 * np.pi * f0 * h * t + rng.uniform(0, 6.28))
m *= 1 + 0.12 * np.sin(2 * np.pi * 0.11 * t)
n = int(CRUCE * SR)
cuerpo = m[: int(LARGO * SR)].copy()
rampa = np.linspace(0, 1, n)
cuerpo[:n] = cuerpo[:n] * rampa + m[int(LARGO * SR): int(LARGO * SR) + n] * (1 - rampa)
izq = cuerpo
der = np.roll(cuerpo, int(0.011 * SR))
x = np.stack([izq, der], axis=1)
guardar(DESTINO, "07_warm_worship_pad_loop.wav", x, -6)

# 08 pulso de tensión (latido)
t = t_(4.2)
m = np.zeros_like(t)
for b in range(5):
    for ret, amp in ((0.0, 1.0), (0.24, 0.65)):
        ini = 0.15 + b * 0.82 + ret
        tt = np.clip(t - ini, 0, None)
        m += (t >= ini) * amp * (0.55 + 0.11 * b) * np.sin(2 * np.pi * (52 + 30 * np.exp(-tt / 0.03)) * tt) * np.exp(-tt / 0.09)
guardar(DESTINO, "08_heartbeat_tension_pulse.wav", reverb(m, 0.8, 0.12, 800), -4)

# ═════════ 6 micro efectos (detalles) ═════════
t = t_(0.16)
f = 520 + 680 * np.exp(-t / 0.012)
fase = 2 * np.pi * np.cumsum(f) / SR
m = np.sin(fase) * np.exp(-t / 0.035) + 0.18 * np.sin(2 * fase) * np.exp(-t / 0.02)
m[: int(0.003 * SR)] += banda(rng.standard_normal(int(0.003 * SR)), 2500, 9000) * 0.25
guardar(MICRO, "m_pop.wav", estereo(m * np.minimum(1, t / 0.002), 0.25), -9)

t = t_(0.07)
m = np.sin(2 * np.pi * 2350 * t) * np.exp(-t / 0.012) * 0.6
r = np.zeros_like(t)
r[: int(0.004 * SR)] = rng.standard_normal(int(0.004 * SR))
m += banda(r, 2000, 7000) * np.exp(-t / 0.006)
guardar(MICRO, "m_tick.wav", estereo(m, 0.15), -11)

t = t_(1.0)
m = campanas(t, [D["D6"], D["A6"], D["D7"], D["F#7"]], paso=0.035, tau=0.3)
m += banda(rng.standard_normal(len(t)), 6000, 14000) * np.exp(-t / 0.25) * 0.08
guardar(MICRO, "m_brillo.wav", estereo(m, 0.4, np.sin(2 * np.pi * 0.9 * t) * 0.35), -10)

t = t_(0.5)
env = np.sin(np.pi * np.clip(t / 0.5, 0, 1)) ** 2
cortes = 500 + 3200 * np.sin(np.pi * np.clip(t / 0.5, 0, 1)) ** 1.5
ruido = rng.standard_normal(len(t))
m = pasabajos_variable(ruido, cortes) - pasabajos_variable(ruido, cortes * 0.25)
m = pasabajos_variable(m, cortes * 1.6)
guardar(MICRO, "m_aire.wav", estereo(m * env, 0.3, np.linspace(-0.6, 0.6, len(t))), -12)

t = t_(0.3)
m = np.zeros_like(t)
for _ in range(14):
    i0 = int(rng.uniform(0, 0.14) * SR)
    n = int(rng.uniform(0.002, 0.007) * SR)
    m[i0: i0 + n] += rng.standard_normal(n) * rng.uniform(0.3, 1.0) * np.hanning(n)
m = banda(m, 1500, 11000)
tt = np.clip(t - 0.13, 0, None)
m += 0.9 * (t >= 0.13) * np.sin(2 * np.pi * 140 * tt) * np.exp(-tt / 0.035)
guardar(MICRO, "m_papel.wav", estereo(m, 0.2), -9)

t = t_(1.2)
m = np.zeros_like(t)
for fr, tau, amp in [(D["D7"], 0.5, 1.0), (3520.0, 0.38, 0.6), (5120.0, 0.18, 0.25), (D["D6"], 0.6, 0.35)]:
    m += amp * np.sin(2 * np.pi * fr * t + rng.uniform(0, 6)) * np.exp(-t / tau)
m *= np.minimum(1, t / 0.006)
guardar(MICRO, "m_cristal.wav", estereo(m, 0.6, np.sin(2 * np.pi * 0.6 * t) * 0.3), -11)
print("listo en", DESTINO)
