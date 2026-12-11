import copy
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from validate import make_id, validate_topic  # noqa: E402

BASE_Q = {
    "page": 14,
    "stem": "¿Dónde se forma la cápsula de Bowman?",
    "options": ["Mesonefros", "Pronefros", "Metanefros", "Seno urogenital", "Cloaca"],
    "answer": 0,
    "explanation": "En el mesonefros se forman la cápsula de Bowman y el corpúsculo renal.",
}


def topic(*qs):
    return {"topicId": "urinario", "questions": [copy.deepcopy(q) for q in qs]}


def q(**kw):
    d = copy.deepcopy(BASE_Q)
    d.update(kw)
    return d


def test_valid_topic_passes():
    errors, out = validate_topic(topic(BASE_Q), pages=60)
    assert errors == []
    assert re.fullmatch(r"urinario-[0-9a-f]{10}", out["questions"][0]["id"])


def test_requires_five_options():
    errors, _ = validate_topic(topic(q(options=["a", "b", "c", "d"])), pages=60)
    assert any("5 opciones" in e for e in errors)


def test_answer_in_range():
    errors, _ = validate_topic(topic(q(answer=5)), pages=60)
    assert errors


def test_page_in_range():
    assert validate_topic(topic(q(page=0)), pages=60)[0]
    assert validate_topic(topic(q(page=61)), pages=60)[0]


def test_duplicate_options():
    errors, _ = validate_topic(topic(q(options=["Mesonefros", "mesonefros ", "Metanefros", "Seno", "Cloaca"])), pages=60)
    assert errors


def test_forbidden_options():
    errors, _ = validate_topic(topic(q(options=["Mesonefros", "Pronefros", "Metanefros", "Cloaca", "TODAS LAS ANTERIORES"])), pages=60)
    assert errors


def test_duplicate_ids():
    errors, _ = validate_topic(topic(BASE_Q, q(page=15)), pages=60)
    assert any("duplicad" in e for e in errors)


def test_id_stable():
    a = make_id("urinario", BASE_Q["stem"], "Mesonefros")
    b = make_id("urinario", "  ¿Dónde se forma la  cápsula de Bowman? ", "mesonefros")
    assert a == b


def test_empty_explanation():
    errors, _ = validate_topic(topic(q(explanation="  ")), pages=60)
    assert errors
