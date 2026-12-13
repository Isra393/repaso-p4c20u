"""Convierte work/<tema>/q.txt (página|enunciado|CORRECTA|f1|f2|f3|f4|explicación) a JSON de tema.
Las opciones «Todas las respuestas son correctas» y «Ninguna respuesta es correcta» pueden ir
en cualquier posición del txt: se colocan al final, como en el examen.
Uso: python3 pipeline/txt2json.py work/<tema>/q.txt <topicId> data/<asig>/<topicId>.json"""
import json, sys

GLOBAL = ("Todas las respuestas son correctas", "Ninguna respuesta es correcta")


def parse_line(line: str) -> dict:
    f = line.rstrip("\n").split("|")
    if len(f) != 8:
        raise ValueError(f"{len(f)} campos")
    opts = f[2:7]
    correct = opts[0]
    opts = [o for o in opts if o not in GLOBAL] + [o for o in opts if o in GLOBAL]
    return {"page": int(f[0]), "stem": f[1], "options": opts, "answer": opts.index(correct), "explanation": f[7]}


if __name__ == "__main__":
    src, tid, out = sys.argv[1:4]
    qs = []
    for n, line in enumerate(open(src, encoding="utf-8"), 1):
        if not line.strip() or line.startswith("#"):
            continue
        try:
            qs.append(parse_line(line))
        except ValueError as e:
            sys.exit(f"línea {n}: {e}")
    json.dump({"topicId": tid, "questions": qs}, open(out, "w", encoding="utf-8"), ensure_ascii=False)
    print(len(qs), "preguntas")
