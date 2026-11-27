"""Transcripción local palabra por palabra con Faster-Whisper (sin internet ni costo de API).

Uso:
  python transcribir.py VIDEO.mp4 --output transcript.json [--model medium] [--idioma es]

Salida: {"language", "duration", "model", "segments": [{"start", "end", "text", "words": [{"word", "start", "end"}]}]}
La primera vez descarga el modelo de Whisper elegido (~1.5 GB el "medium").
"""
import argparse
import json
import time

from faster_whisper import WhisperModel


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("input")
    ap.add_argument("--output", required=True)
    ap.add_argument("--model", default="medium", help="tiny, base, small, medium, large-v3")
    ap.add_argument("--idioma", default="es")
    ap.add_argument("--device", default="auto", choices=["auto", "cpu", "cuda"])
    a = ap.parse_args()

    device = a.device
    if device == "auto":
        try:
            import ctranslate2
            device = "cuda" if ctranslate2.get_cuda_device_count() > 0 else "cpu"
        except Exception:
            device = "cpu"
    compute = "float16" if device == "cuda" else "int8"
    print(f"Whisper {a.model} en {device} ({compute})…")
    t0 = time.time()
    model = WhisperModel(a.model, device=device, compute_type=compute)
    segs, info = model.transcribe(a.input, language=a.idioma, beam_size=5, word_timestamps=True,
                                  vad_filter=True, vad_parameters=dict(min_silence_duration_ms=400))
    out = []
    for s in segs:
        words = [{"word": w.word.strip(), "start": round(w.start, 3), "end": round(w.end, 3)} for w in (s.words or []) if w.word.strip()]
        out.append({"start": round(s.start, 3), "end": round(s.end, 3), "text": s.text.strip(), "words": words})
        print(f"  [{s.start:7.2f}] {s.text.strip()[:90]}")
    res = {"language": info.language, "duration": round(info.duration, 3), "model": a.model,
           "transcription_time_sec": round(time.time() - t0, 1), "segments": out}
    json.dump(res, open(a.output, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print(f"ok: {sum(len(s['words']) for s in out)} palabras en {res['transcription_time_sec']} s -> {a.output}")


if __name__ == "__main__":
    main()
