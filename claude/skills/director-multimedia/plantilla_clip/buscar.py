import json
import os
import sys

base = os.path.dirname(os.path.abspath(__file__))
e = json.load(open(os.path.join(base, "edl.json"), encoding="utf-8-sig"))
P = e["palabras"]
desde = float(sys.argv[2]) if len(sys.argv) > 2 else 0
claves = sys.argv[1].split(",")
for c in claves:
    hits = [w for w in P if c.lower() in w["word"].lower() and w["start"] >= desde]
    print(c, "->", ", ".join(f"{w['word']}@{w['start']:.2f}-{w['end']:.2f}" for w in hits[:6]))
