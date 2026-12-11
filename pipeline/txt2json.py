"""Convierte work/<tema>/q.txt (página|enunciado|CORRECTA|f1|f2|f3|f4|explicación) a JSON de tema.
Uso: python3 pipeline/txt2json.py work/<tema>/q.txt <topicId> data/<asig>/<topicId>.json"""
import json, sys
src, tid, out = sys.argv[1:4]
qs = []
for n, line in enumerate(open(src, encoding="utf-8"), 1):
    if not line.strip() or line.startswith("#"):
        continue
    f = line.rstrip("\n").split("|")
    if len(f) != 8:
        sys.exit(f"línea {n}: {len(f)} campos")
    qs.append({"page": int(f[0]), "stem": f[1], "options": f[2:7], "answer": 0, "explanation": f[7]})
json.dump({"topicId": tid, "questions": qs}, open(out, "w", encoding="utf-8"), ensure_ascii=False)
print(len(qs), "preguntas")
