"""Paso 2 — Cortes limpios por palabra (receta aprobada 2026-11-27).

Lee proyecto.json:
  "bloques": [["gancho", ini, fin], ["cuerpo", ini, fin], ...]  # tiempos del ORIGINAL, en el orden final
  "claves_cerrado": ["fe", "mil", ...]                            # palabras que piden plano cerrado
  "zoom": {"gancho": 1.7, "clave": 1.75, "a": 1.35, "b": 1.58}

Reglas: solo se corta entre palabras (timestamps de Whisper) o en silencios verdaderos >= 0.5 s;
se conservan las colas de voz (consonantes finales) leyendo la energía; todo se ajusta a la rejilla de 30 fps.
Salida: edl.json (segmentos, zoom por segmento, palabras remapeadas al tiempo final).
"""
import json
import os

BASE = os.path.dirname(os.path.abspath(__file__))
FPS = 30
UMBRAL_DB = -31.0
PAD_PRE = 0.12
PAD_POST = 0.12


def snap(t):
    return round(t * FPS) / FPS


def main():
    cfg = json.load(open(os.path.join(BASE, "proyecto.json"), encoding="utf-8-sig"))
    tr = json.load(open(os.path.join(BASE, "transcript.json"), encoding="utf-8-sig"))
    db = json.load(open(os.path.join(BASE, "energia.json"), encoding="utf-8-sig"))["db_10ms"]
    umbral = cfg.get("umbral_db", UMBRAL_DB)
    claves = {c.lower() for c in cfg.get("claves_cerrado", [])}
    zcfg = {"gancho": 1.7, "clave": 1.75, "a": 1.35, "b": 1.58, **cfg.get("zoom", {})}
    palabras = [w for s in tr["segments"] for w in s["words"]]

    def es_voz(t):
        i = int(t * 100)
        return 0 <= i < len(db) and db[i] >= umbral

    def silencio_real(a, b):
        res, t, desde = [], a, None
        while t <= b:
            if es_voz(t):
                if desde is not None and t - desde >= 0.5:
                    res.append((desde, t))
                desde = None
            elif desde is None:
                desde = t
            t = round(t + 0.01, 2)
        return res

    segmentos = []
    for etiqueta, ini, fin in cfg["bloques"]:
        ws = [w for w in palabras if ini - 0.05 <= (w["start"] + w["end"]) / 2 <= fin + 0.05]
        if not ws:
            continue
        islas = [[ws[0]["start"], ws[0]["end"]]]
        for w in ws[1:]:
            if w["start"] - islas[-1][1] >= 0.45:
                islas.append([w["start"], w["end"]])
            else:
                islas[-1][1] = w["end"]
        finas = []
        for s, e in islas:
            cur = s
            for (a, b) in silencio_real(s, e):
                finas.append([cur, a])
                cur = b
            finas.append([cur, e])
        for s, e in finas:
            k = s
            while k > s - 0.20 and es_voz(k - 0.01):
                k -= 0.01
            m = e
            while m < e + 0.25 and es_voz(m + 0.01):
                m += 0.01
            s2 = max(0.0, ini - 0.02, k - PAD_PRE + 0.04)
            e2 = m + PAD_POST
            if e2 - s2 < 0.30:
                continue
            if segmentos and segmentos[-1]["tag"] == etiqueta and snap(s2) <= segmentos[-1]["src_out"]:
                segmentos[-1]["src_out"] = snap(e2)
                continue
            segmentos.append({"tag": etiqueta, "src_in": snap(s2), "src_out": snap(e2)})

    out_t = 0.0
    palabras_out = []
    for i, seg in enumerate(segmentos):
        seg["out_in"] = round(out_t, 4)
        dur = seg["src_out"] - seg["src_in"]
        seg["out_out"] = round(out_t + dur, 4)
        texto = [w for w in palabras if seg["src_in"] <= (w["start"] + w["end"]) / 2 <= seg["src_out"]]
        seg["texto"] = " ".join(w["word"] for w in texto)
        limpio = {w["word"].lower().strip(".,¡!¿?…") for w in texto}
        if seg["tag"] == "gancho":
            seg["zoom"] = zcfg["gancho"]
        elif limpio & claves:
            seg["zoom"] = zcfg["clave"]
        else:
            seg["zoom"] = zcfg["a"] if i % 2 == 0 else zcfg["b"]
        if i > 0 and seg["zoom"] == segmentos[i - 1]["zoom"]:
            seg["zoom"] = zcfg["b"] if seg["zoom"] != zcfg["b"] else zcfg["a"]
        for w in texto:
            palabras_out.append({
                "word": w["word"],
                "start": round(w["start"] - seg["src_in"] + out_t, 3),
                "end": round(min(w["end"], seg["src_out"]) - seg["src_in"] + out_t, 3),
                "seg": i,
            })
        out_t += dur

    edl = {"fps": FPS, "duracion": round(out_t, 3), "segmentos": segmentos, "palabras": palabras_out}
    json.dump(edl, open(os.path.join(BASE, "edl.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    json.dump(edl, open(os.path.join(BASE, "remotion", "src", "edl.json"), "w", encoding="utf-8"), ensure_ascii=False)
    print(f"segmentos: {len(segmentos)} | duración final: {int(out_t // 60)}:{out_t % 60:05.2f}")
    for i, s in enumerate(segmentos):
        print(f"{i:02d} {s['out_in']:7.2f} z{s['zoom']}  src {s['src_in']:7.2f}-{s['src_out']:7.2f}  {s['texto'][:70]}")


if __name__ == "__main__":
    main()
