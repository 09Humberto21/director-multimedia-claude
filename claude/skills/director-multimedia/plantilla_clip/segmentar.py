"""Paso 4 — Recorte de la persona para las palabras DETRÁS (MediaPipe Selfie Segmenter, local).

Lee de remotion/src/guion.json todos los elementos "palabra_detras" y genera un WebP con
transparencia por fotograma del video base en esos rangos (con 0.1 s de margen).
"""
import json
import os

import cv2
import mediapipe as mp
import numpy as np
from PIL import Image

BASE = os.path.dirname(os.path.abspath(__file__))
VIDEO = os.path.join(BASE, "render", "base.mp4")
OUT = os.path.join(BASE, "remotion", "public", "cut")
MODELO = os.path.join(BASE, "modelos", "selfie_segmenter.tflite")
FPS = 30

guion = json.load(open(os.path.join(BASE, "remotion", "src", "guion.json"), encoding="utf-8-sig"))
rangos = [(e["a"] - 0.1, e["b"] + 0.1) for e in guion["elementos"] if e["tipo"] == "palabra_detras"]
os.makedirs(OUT, exist_ok=True)
if not rangos:
    print("sin palabras detrás")
    raise SystemExit(0)

seg = mp.tasks.vision.ImageSegmenter.create_from_options(mp.tasks.vision.ImageSegmenterOptions(
    base_options=mp.tasks.BaseOptions(model_asset_path=MODELO),
    running_mode=mp.tasks.vision.RunningMode.VIDEO,
    output_confidence_masks=True,
))
cap = cv2.VideoCapture(VIDEO)
hechos, ts = 0, 0
for (a, b) in rangos:
    f0, f1 = max(0, int(a * FPS)), int(b * FPS)
    cap.set(cv2.CAP_PROP_POS_FRAMES, f0)
    prev = None
    for f in range(f0, f1 + 1):
        ok, bgr = cap.read()
        if not ok:
            break
        rgb = cv2.cvtColor(bgr, cv2.COLOR_BGR2RGB)
        ts = max(ts + 1, int(f * 1000 / FPS))
        res = seg.segment_for_video(mp.Image(image_format=mp.ImageFormat.SRGB, data=rgb), ts)
        m = res.confidence_masks[0].numpy_view().copy()
        if m.ndim == 3:
            m = m[..., 0]
        if prev is not None:
            m = 0.6 * m + 0.4 * prev
        prev = m
        alfa = cv2.GaussianBlur(np.clip((m - 0.35) / 0.3, 0, 1), (0, 0), 1.6)
        Image.fromarray(np.dstack([rgb, (alfa * 255).astype(np.uint8)])).save(os.path.join(OUT, f"{f:05d}.webp"), quality=90)
        hechos += 1
print(f"ok: {hechos} recortes")
