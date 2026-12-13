"""Valida el JSON de un tema y asigna ids estables.

Uso: python3 pipeline/validate.py data/<asignatura>/<tema>.json --pages N
Sale con 0 (y reescribe el archivo con ids) o con 1 imprimiendo los errores.
"""
import argparse
import hashlib
import json
import re
import sys

FORBIDDEN = ("todas las anteriores", "ninguna de las anteriores")
# Opciones globales permitidas (como en el examen): al final; si van las dos, «todas» antes que «ninguna».
GLOBAL = ("todas las respuestas son correctas", "ninguna respuesta es correcta")


def normalize(s: str) -> str:
    return re.sub(r"\s+", " ", s or "").strip().lower()


def make_id(topic_id: str, stem: str, correct: str) -> str:
    h = hashlib.sha1((normalize(stem) + "|" + normalize(correct)).encode("utf-8")).hexdigest()
    return f"{topic_id}-{h[:10]}"


def validate_topic(data: dict, pages: int) -> tuple[list[str], dict]:
    errors: list[str] = []
    topic_id = data.get("topicId")
    if not topic_id or not re.fullmatch(r"[a-z0-9-]+", topic_id):
        errors.append("topicId ausente o inválido")
        topic_id = topic_id or "x"
    out = {"topicId": topic_id, "questions": []}
    seen: dict[str, int] = {}
    for i, q in enumerate(data.get("questions", [])):
        where = f"pregunta {i + 1}"
        opts = q.get("options")
        if not isinstance(opts, list) or len(opts) != 5 or not all(isinstance(o, str) and o.strip() for o in opts):
            errors.append(f"{where}: debe tener 5 opciones no vacías")
            continue
        norm = [normalize(o) for o in opts]
        if len(set(norm)) != 5:
            errors.append(f"{where}: opciones repetidas")
        if any(f in o for o in norm for f in FORBIDDEN):
            errors.append(f"{where}: opción prohibida (todas/ninguna de las anteriores)")
        g = [(k, o) for k, o in enumerate(norm) if o in GLOBAL]
        # Una sola: en la E. Las dos: «todas» en la D y «ninguna» en la E.
        if g and g not in ([(4, GLOBAL[0])], [(4, GLOBAL[1])], [(3, GLOBAL[0]), (4, GLOBAL[1])]):
            errors.append(f"{where}: «todas»/«ninguna» deben ir al final (D «todas», E «ninguna»)")
        ans = q.get("answer")
        if not isinstance(ans, int) or isinstance(ans, bool) or not 0 <= ans <= 4:
            errors.append(f"{where}: answer debe ser 0-4")
            continue
        page = q.get("page")
        if not isinstance(page, int) or isinstance(page, bool) or not 1 <= page <= pages:
            errors.append(f"{where}: página fuera de rango (1-{pages})")
        if not normalize(q.get("stem", "")):
            errors.append(f"{where}: enunciado vacío")
        if not normalize(q.get("explanation", "")):
            errors.append(f"{where}: explicación vacía")
        qid = make_id(topic_id, q.get("stem", ""), opts[ans])
        if qid in seen:
            errors.append(f"{where}: duplicada de la pregunta {seen[qid] + 1}")
        seen[qid] = i
        out["questions"].append({
            "id": qid, "page": page, "stem": q.get("stem", "").strip(),
            "options": [o.strip() for o in opts], "answer": ans,
            "explanation": q.get("explanation", "").strip(),
        })
    if not out["questions"] and not errors:
        errors.append("el tema no tiene preguntas")
    return errors, out


def main(argv=None) -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("path")
    ap.add_argument("--pages", type=int, required=True)
    a = ap.parse_args(argv)
    with open(a.path, encoding="utf-8") as f:
        data = json.load(f)
    errors, out = validate_topic(data, a.pages)
    if errors:
        print("\n".join(errors))
        return 1
    with open(a.path, "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, indent=1)
    print(f"OK: {len(out['questions'])} preguntas")
    return 0


if __name__ == "__main__":
    sys.exit(main())
