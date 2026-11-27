"""Chuyển ngân hàng đề YAML (định dạng skill exam-latex-word) sang dữ liệu cho website.

Sinh 2 file cạnh file YAML:
  <ten>.extest.tex : mã ex_test, dán vào trang "Nhập từ LaTeX" của gia sư.
  <ten>.web.json   : { exam: {...}, questions: [QuestionInput...] } cho scripts/seed-exam.mjs.

Cách dùng:
  python scripts/yaml_to_web.py exams/phuong-trinh-mat-cau.yaml --topic "Phương trình mặt cầu" --duration 60
"""
from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path

import yaml

LEVEL = {"NB": 1, "TH": 2, "VD": 3, "VDC": 4}
POINTS = {"mcq": 0.25, "tf": 1.0, "short": 0.5}
SHORT_RE = re.compile(r"^-?[0-9]+(,[0-9]+)?$")


def short_answer(v) -> str:
    s = str(v).strip().replace(".", ",").replace(" ", "")
    if not SHORT_RE.match(s) or len(s) > 4:
        raise ValueError(f"Đáp án trả lời ngắn '{s}' không điền được vào 4 ô")
    return s


def convert(path: Path, topic: str, tags: list[str], duration: int | None):
    data = yaml.safe_load(path.read_text(encoding="utf-8"))
    questions, refs = [], []
    for sec in data["sections"]:
        kind = sec["type"]
        for q in sec["questions"]:
            level = LEVEL.get(str(q.get("level", "TH")).upper(), 2)
            base = {
                "content": q["text"].strip(),
                "solution": str(q.get("solution", "")).strip(),
                "topic": topic,
                "level": level,
                "tags": tags,
                "figures": {},
            }
            if kind == "mcq":
                if len(q["choices"]) != 4:
                    raise ValueError(f"{q['id']}: cần đúng 4 phương án")
                item = {**base, "type": "mcq", "options": [str(c) for c in q["choices"]],
                        "answer": {"type": "mcq", "value": str(q["answer"]).strip().upper()}}
            elif kind == "truefalse":
                st = q["statements"]
                if len(st) != 4:
                    raise ValueError(f"{q['id']}: cần đúng 4 mệnh đề")
                item = {**base, "type": "tf", "options": [str(s["text"]) for s in st],
                        "answer": {"type": "tf", "value": [bool(s["answer"]) for s in st]}}
            elif kind == "short":
                item = {**base, "type": "short", "options": [],
                        "answer": {"type": "short", "value": short_answer(q["answer"])}}
            else:
                continue  # bỏ qua tự luận: website chưa chấm tự luận
            questions.append(item)
            refs.append(POINTS[item["type"]])
    exam_meta = data.get("exam", {})
    exam = {
        "title": str(exam_meta.get("title", path.stem)).strip(),
        "description": f"{exam_meta.get('subject', '')}. {len(questions)} câu: trắc nghiệm, đúng/sai, trả lời ngắn.".strip(". "),
        "durationMin": duration,
        "points": refs,
    }
    return exam, questions


def to_extest(q: dict) -> str:
    """Giống toExTest trong shared/src/latex.ts."""
    lines = [f"\\begin{{ex}}%[Mức độ: {q['level']}] [chủ đề: {q['topic']}]", q["content"]]
    a = q["answer"]
    if a["type"] == "mcq":
        k = "ABCD".index(a["value"])
        lines.append("\\choice")
        lines += [f"{{{'\\True ' if i == k else ''}{o}}}" for i, o in enumerate(q["options"])]
    elif a["type"] == "tf":
        lines.append("\\choiceTF")
        lines += [f"{{{'\\True ' if a['value'][i] else ''}{o}}}" for i, o in enumerate(q["options"])]
    else:
        lines.append(f"\\shortans{{{a['value']}}}")
    if q["solution"]:
        lines.append(f"\\loigiai{{{q['solution']}}}")
    lines.append("\\end{ex}")
    return "\n".join(lines)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("yaml", type=Path)
    ap.add_argument("--topic", required=True)
    ap.add_argument("--tags", default="")
    ap.add_argument("--duration", type=int, default=None)
    args = ap.parse_args()
    tags = [t.strip() for t in args.tags.split(",") if t.strip()]
    exam, questions = convert(args.yaml, args.topic, tags, args.duration)
    stem = args.yaml.with_suffix("")
    tex = "% Dán toàn bộ nội dung này vào trang Gia sư > Câu hỏi > Nhập từ LaTeX\n\n" + "\n\n".join(to_extest(q) for q in questions) + "\n"
    Path(f"{stem}.extest.tex").write_text(tex, encoding="utf-8", newline="\n")
    Path(f"{stem}.web.json").write_text(json.dumps({"exam": exam, "questions": questions}, ensure_ascii=False, indent=2), encoding="utf-8", newline="\n")
    counts = {t: sum(1 for q in questions if q["type"] == t) for t in ("mcq", "tf", "short")}
    sys.stdout.reconfigure(encoding="utf-8")
    print(f"OK: {len(questions)} câu {counts}, tổng điểm {sum(exam['points']):g}")
    print(f"  {stem}.extest.tex\n  {stem}.web.json")


if __name__ == "__main__":
    main()
