import json
import os
import sys

base = os.path.dirname(os.path.abspath(__file__))
d = json.load(open(os.path.join(base, "transcript.json"), encoding="utf-8-sig"))
modo = sys.argv[1] if len(sys.argv) > 1 else "seg"


def t(x):
    m, s = divmod(x, 60)
    return f"{int(m)}:{s:05.2f}"


if modo == "seg":
    for s in d["segments"]:
        print(f"{t(s['start'])}-{t(s['end'])} {s['text']}")
else:
    for s in d["segments"]:
        print(" ".join(f"{w['word']}[{w['start']:.2f}-{w['end']:.2f}]" for w in s["words"]))
