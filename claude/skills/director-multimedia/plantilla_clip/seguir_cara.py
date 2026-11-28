"""Seguimiento de la cara para predicadores que caminan (cámara digital que los acompaña).

Lee render/base.mp4 (ya cortado), detecta a la persona con MediaPipe Selfie Segmenter y estima el centro
de la cabeza: la parte más alta de la silueta (el público sentado queda más abajo).
Suaviza el recorrido para que la cámara se mueva como un operador (sin temblores ni saltos) y escribe
remotion/src/cara_pista.json -> {"fps": 30, "x": [...], "y": [...]} con un valor por fotograma.
Main.tsx la usa en lugar de guion.cara cuando existe. Uso: python seguir_cara.py [cada_n=3]
"""
import json
import os
import sys

import cv2
import mediapipe as mp
import numpy as np

BASE = os.path.dirname(os.path.abspath(__file__))
VIDEO = os.path.join(BASE, "render", "base.mp4")
MODELO = os.path.join(BASE, "modelos", "selfie_segmenter.tflite")
SALIDA = os.path.join(BASE, "remotion", "src", "cara_pista.json")
CADA = int(sys.argv[1]) if len(sys.argv) > 1 else 3
ANCHO = 360  # se analiza en pequeño: es rápido y suficiente

seg = mp.tasks.vision.ImageSegmenter.create_from_options(mp.tasks.vision.ImageSegmenterOptions(
    base_options=mp.tasks.BaseOptions(model_asset_path=MODELO),
    running_mode=mp.tasks.vision.RunningMode.VIDEO, output_confidence_masks=True))
cap = cv2.VideoCapture(VIDEO)
W, H = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH)), int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
N = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
esc = W / ANCHO
alto = int(H / esc)
puntos = {}
f = 0
while True:
    ok = cap.grab()
    if not ok:
        break
    if f % CADA == 0:
        ok, bgr = cap.retrieve()
        if ok:
            peq = cv2.resize(bgr, (ANCHO, alto), interpolation=cv2.INTER_AREA)
            m = seg.segment_for_video(mp.Image(image_format=mp.ImageFormat.SRGB, data=cv2.cvtColor(peq, cv2.COLOR_BGR2RGB)),
                                      int(f * 1000 / 30)).confidence_masks[0].numpy_view()
            if m.ndim == 3:
                m = m[..., 0]
            b = m > 0.5
            # la silueta conectada más grande (el predicador)
            n, lab, stats, _ = cv2.connectedComponentsWithStats(b.astype(np.uint8), 8)
            if n > 1:
                k = 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA]))
                persona = lab == k
                filas = np.where(persona.sum(axis=1) >= 4)[0]
                if len(filas):
                    top = filas[0]
                    alto_p = filas[-1] - top
                    cabeza = persona[top: top + max(6, int(alto_p * 0.10))]
                    xs = np.where(cabeza.any(axis=0))[0]
                    if len(xs):
                        cx = xs.mean() * esc
                        cy = (top + max(4, alto_p * 0.06)) * esc
                        puntos[f] = (cx, cy)
    f += 1
N = max(N, f)

if not puntos:
    raise SystemExit("no encontré a la persona; usa guion.cara fijo")
ks = np.array(sorted(puntos))
xs = np.interp(np.arange(N), ks, [puntos[k][0] for k in ks])
ys = np.interp(np.arange(N), ks, [puntos[k][1] for k in ks])


def suavizar(v, seg_vent=0.7, max_vel=260.0):
    # mediana (quita saltos) + media móvil (suaviza) + límite de velocidad (px por segundo)
    r = int(30 * seg_vent) | 1
    pad = np.pad(v, r // 2, mode="edge")
    med = np.array([np.median(pad[i:i + r]) for i in range(len(v))])
    ker = np.ones(r) / r
    lis = np.convolve(np.pad(med, r // 2, mode="edge"), ker, mode="valid")
    out = lis.copy()
    paso = max_vel / 30
    for i in range(1, len(out)):
        out[i] = out[i - 1] + np.clip(lis[i] - out[i - 1], -paso, paso)
    return out


xs, ys = suavizar(xs), suavizar(ys, 1.0, 120.0)
json.dump({"fps": 30, "x": [round(float(v), 1) for v in xs], "y": [round(float(v), 1) for v in ys]}, open(SALIDA, "w"))
print(f"ok: {len(ks)} muestras -> {N} fotogramas | x {xs.min():.0f}-{xs.max():.0f} | y {ys.min():.0f}-{ys.max():.0f}")
