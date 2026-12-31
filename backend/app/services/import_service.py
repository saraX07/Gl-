import csv
import html
import io
import json
from uuid import UUID

import httpx
from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.question import Choice, DifficultyLevel, Question
from app.schemas.quiz import ChoiceIn, ImportReportOut, ImportRowError, QuestionIn
from app.services.quiz_service import get_quiz_for_teacher

DIFFICULTY_MAP = {
    "easy": DifficultyLevel.EASY,
    "facile": DifficultyLevel.EASY,
    "medium": DifficultyLevel.MEDIUM,
    "moyen": DifficultyLevel.MEDIUM,
    "moyenne": DifficultyLevel.MEDIUM,
    "hard": DifficultyLevel.HARD,
    "difficile": DifficultyLevel.HARD,
}


def normalize_difficulty(raw_value: str | None) -> DifficultyLevel | None:
    if not raw_value:
        return None
    return DIFFICULTY_MAP.get(str(raw_value).strip().lower())


def _resolve_correct_index(correct_raw: str, options: list[str]) -> int | None:
    val = correct_raw.strip()
    if not val:
        return None

    letter_map = {"a": 0, "b": 1, "c": 2, "d": 3, "e": 4, "f": 5}
    low = val.lower()
    if low in letter_map and letter_map[low] < len(options):
        return letter_map[low]

    if val.isdigit():
        idx = int(val) - 1
        if 0 <= idx < len(options):
            return idx

    for idx, opt in enumerate(options):
        if opt.strip().lower() == low:
            return idx
    return None


def parse_dirty_csv(content: str) -> tuple[list[QuestionIn], ImportReportOut]:
    """Parse et nettoie un fichier CSV potentiellement 'sale' en mémoire."""
    cleaned = content.lstrip("\ufeff").strip()
    if not cleaned:
        return [], ImportReportOut(
            total_rows=0,
            imported_count=0,
            rejected_count=0,
            errors=[ImportRowError(row_number=0, reason="Fichier CSV vide.")],
        )

    sample = cleaned[:1024]
    delimiter = ";" if sample.count(";") > sample.count(",") else ","
    reader = csv.DictReader(io.StringIO(cleaned), delimiter=delimiter)

    if not reader.fieldnames:
        return [], ImportReportOut(
            total_rows=0,
            imported_count=0,
            rejected_count=0,
            errors=[ImportRowError(row_number=0, reason="En-têtes CSV manquants.")],
        )

    # Normalisation des noms de colonnes
    reader.fieldnames = [f.strip().lower() for f in reader.fieldnames]

    valid_questions: list[QuestionIn] = []
    errors: list[ImportRowError] = []
    total_rows = 0

    for row_num, raw_row in enumerate(reader, start=2):
        row = {
            (k.strip().lower() if k else ""): (v.strip() if v else "")
            for k, v in raw_row.items()
        }
        if not any(row.values()):
            continue

        total_rows += 1
        prompt = row.get("prompt") or row.get("question") or row.get("enonce") or ""
        diff_raw = row.get("difficulty") or row.get("difficulte") or ""
        correct_raw = row.get("correct") or row.get("reponse") or ""

        options = [
            row.get(col, "")
            for col in (
                "choice_a",
                "choice_b",
                "choice_c",
                "choice_d",
                "a",
                "b",
                "c",
                "d",
            )
            if row.get(col, "")
        ]

        preview = prompt[:60] or str(list(row.values())[:3])

        if len(prompt) < 3:
            errors.append(
                ImportRowError(
                    row_number=row_num,
                    reason="Énoncé manquant ou trop court (< 3 caractères).",
                    raw_preview=preview,
                )
            )
            continue

        difficulty = normalize_difficulty(diff_raw)
        if difficulty is None:
            errors.append(
                ImportRowError(
                    row_number=row_num,
                    reason=f"Difficulté invalide ('{diff_raw}'). Attendu : facile/moyen/difficile.",
                    raw_preview=preview,
                )
            )
            continue

        if len(options) < 2:
            errors.append(
                ImportRowError(
                    row_number=row_num,
                    reason="Il faut au moins 2 propositions de réponse.",
                    raw_preview=preview,
                )
            )
            continue

        correct_idx = _resolve_correct_index(correct_raw, options)
        if correct_idx is None:
            errors.append(
                ImportRowError(
                    row_number=row_num,
                    reason=f"Bonne réponse introuvable ou invalide ('{correct_raw}').",
                    raw_preview=preview,
                )
            )
            continue

        choices = [
            ChoiceIn(label=opt, is_correct=(idx == correct_idx))
            for idx, opt in enumerate(options)
        ]
        explanation = (
            row.get("explanation") or row.get("explication") or ""
        ).strip() or None
        points_raw = (row.get("points") or row.get("score") or "").strip()
        points_val: float | None = None
        if points_raw:
            try:
                parsed_pts = float(points_raw.replace(",", "."))
                if parsed_pts <= 0:
                    raise ValueError("<= 0")
                points_val = parsed_pts
            except ValueError:
                errors.append(
                    ImportRowError(
                        row_number=row_num,
                        reason=f"Points invalides ('{points_raw}'). Attendu : nombre positif.",
                        raw_preview=preview,
                    )
                )
                continue
        valid_questions.append(
            QuestionIn(
                prompt=prompt,
                difficulty=difficulty,
                points=points_val,
                explanation=explanation,
                choices=choices,
            )
        )

    report = ImportReportOut(
        total_rows=total_rows,
        imported_count=len(valid_questions),
        rejected_count=len(errors),
        errors=errors,
    )
    return valid_questions, report


def parse_dirty_json(content: str) -> tuple[list[QuestionIn], ImportReportOut]:
    """Parse et nettoie un fichier JSON potentiellement 'sale' en mémoire."""
    try:
        data = json.loads(content)
    except json.JSONDecodeError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"JSON invalide : {exc.msg}",
        )

    if not isinstance(data, list):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Le fichier JSON doit contenir une liste de questions.",
        )

    valid_questions: list[QuestionIn] = []
    errors: list[ImportRowError] = []

    for idx, item in enumerate(data, start=1):
        if not isinstance(item, dict):
            errors.append(
                ImportRowError(
                    row_number=idx,
                    reason="Élément non valide (objet JSON attendu).",
                    raw_preview=str(item)[:60],
                )
            )
            continue

        prompt = str(item.get("prompt") or item.get("question") or "").strip()
        diff_raw = str(item.get("difficulty") or item.get("difficulte") or "").strip()
        difficulty = normalize_difficulty(diff_raw)
        preview = prompt[:60]

        if len(prompt) < 3:
            errors.append(
                ImportRowError(
                    row_number=idx,
                    reason="Énoncé manquant ou trop court.",
                    raw_preview=preview,
                )
            )
            continue

        if difficulty is None:
            errors.append(
                ImportRowError(
                    row_number=idx,
                    reason=f"Difficulté invalide ('{diff_raw}').",
                    raw_preview=preview,
                )
            )
            continue

        raw_choices = item.get("choices") or []
        if not isinstance(raw_choices, list) or len(raw_choices) < 2:
            errors.append(
                ImportRowError(
                    row_number=idx,
                    reason="Au moins 2 propositions attendues dans 'choices'.",
                    raw_preview=preview,
                )
            )
            continue

        choices: list[ChoiceIn] = []
        valid_item = True
        if all(isinstance(c, dict) for c in raw_choices):
            for c in raw_choices:
                label = str(c.get("label") or "").strip()
                if not label:
                    valid_item = False
                    break
                choices.append(
                    ChoiceIn(label=label, is_correct=bool(c.get("is_correct", False)))
                )
        else:
            options = [str(c).strip() for c in raw_choices if str(c).strip()]
            correct_raw = str(item.get("correct") or "").strip()
            correct_idx = _resolve_correct_index(correct_raw, options)
            if len(options) < 2 or correct_idx is None:
                valid_item = False
            else:
                choices = [
                    ChoiceIn(label=opt, is_correct=(i == correct_idx))
                    for i, opt in enumerate(options)
                ]

        if not valid_item or sum(1 for c in choices if c.is_correct) != 1:
            errors.append(
                ImportRowError(
                    row_number=idx,
                    reason="Propositions invalides ou absence d'une unique bonne réponse.",
                    raw_preview=preview,
                )
            )
            continue

        explanation = (
            str(item.get("explanation") or item.get("explication") or "").strip()
            or None
        )
        points_raw = item.get("points")
        points_val: float | None = None
        if points_raw is not None and str(points_raw).strip() != "":
            try:
                parsed_pts = float(str(points_raw).replace(",", "."))
                if parsed_pts <= 0:
                    raise ValueError("<= 0")
                points_val = parsed_pts
            except ValueError:
                errors.append(
                    ImportRowError(
                        row_number=idx,
                        reason=f"Points invalides ('{points_raw}'). Attendu : nombre positif.",
                        raw_preview=preview,
                    )
                )
                continue
        valid_questions.append(
            QuestionIn(
                prompt=prompt,
                difficulty=difficulty,
                points=points_val,
                explanation=explanation,
                choices=choices,
            )
        )

    report = ImportReportOut(
        total_rows=len(data),
        imported_count=len(valid_questions),
        rejected_count=len(errors),
        errors=errors,
    )
    return valid_questions, report


def import_questions_to_quiz(
    db: Session,
    quiz_id: UUID,
    teacher_id: UUID,
    filename: str,
    raw_bytes: bytes,
) -> ImportReportOut:
    quiz = get_quiz_for_teacher(db, quiz_id, teacher_id)

    try:
        content = raw_bytes.decode("utf-8")
    except UnicodeDecodeError:
        content = raw_bytes.decode("latin-1")

    lower_name = filename.lower()
    if lower_name.endswith(".json"):
        questions_in, report = parse_dirty_json(content)
    elif lower_name.endswith(".csv"):
        questions_in, report = parse_dirty_csv(content)
    else:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Format non supporté. Envoyez un fichier .csv ou .json.",
        )

    default_points = float(quiz.points_correct or 2.0)
    for q_in in questions_in:
        question = Question(
            question_text=q_in.prompt,
            difficulty=q_in.difficulty.value.lower(),
            points=float(q_in.points) if q_in.points is not None else default_points,
            explanation=q_in.explanation,
        )
        for c_in in q_in.choices:
            question.choices.append(
                Choice(choice_text=c_in.label, is_correct=c_in.is_correct)
            )
        quiz.questions.append(question)

    if questions_in:
        db.commit()

    return report


def fetch_opentdb_preview(
    amount: int = 5,
    difficulty: str | None = None,
) -> list[dict]:
    """Récupère des questions tech depuis Open Trivia DB sans les enregistrer en BDD."""
    import random

    params: dict[str, str | int] = {
        "amount": max(1, min(amount, 20)),
        "category": 18,
        "type": "multiple",
    }
    if difficulty in ("easy", "medium", "hard"):
        params["difficulty"] = difficulty

    try:
        resp = httpx.get("https://opentdb.com/api.php", params=params, timeout=8.0)
        resp.raise_for_status()
        payload = resp.json()
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Open Trivia DB est temporairement indisponible. Réessayez plus tard.",
        )

    results = payload.get("results", [])
    preview: list[dict] = []
    for idx, item in enumerate(results):
        prompt = html.unescape(item.get("question", "")).strip()
        diff = normalize_difficulty(item.get("difficulty")) or DifficultyLevel.MEDIUM
        correct = html.unescape(item.get("correct_answer", "")).strip()
        incorrects = [
            html.unescape(x).strip() for x in item.get("incorrect_answers", [])
        ]
        if not prompt or not correct or not incorrects:
            continue

        choices = [{"label": correct, "is_correct": True}] + [
            {"label": inc, "is_correct": False} for inc in incorrects
        ]
        random.shuffle(choices)
        preview.append(
            {
                "temp_id": f"otdb-{idx}-{abs(hash(prompt)) % 100000}",
                "prompt": prompt,
                "difficulty": diff.value,
                "explanation": None,
                "choices": choices,
            }
        )
    return preview


def bulk_add_questions_to_quiz(
    db: Session,
    quiz_id: UUID,
    teacher_id: UUID,
    questions_in: list[QuestionIn],
) -> ImportReportOut:
    """Ajoute en masse des questions validées (ex. sélection Open Trivia DB) dans Supabase."""
    quiz = get_quiz_for_teacher(db, quiz_id, teacher_id)
    default_points = float(quiz.points_correct or 2.0)

    for q_in in questions_in:
        question = Question(
            question_text=q_in.prompt.strip(),
            difficulty=q_in.difficulty.value.lower(),
            points=float(q_in.points) if q_in.points is not None else default_points,
            explanation=(q_in.explanation or "").strip() or None,
        )
        for c_in in q_in.choices:
            question.choices.append(
                Choice(choice_text=c_in.label.strip(), is_correct=c_in.is_correct)
            )
        quiz.questions.append(question)

    if questions_in:
        db.commit()

    return ImportReportOut(
        total_rows=len(questions_in),
        imported_count=len(questions_in),
        rejected_count=0,
        errors=[],
    )


def import_from_opentdb(
    db: Session,
    quiz_id: UUID,
    teacher_id: UUID,
    amount: int = 5,
    difficulty: str | None = None,
) -> ImportReportOut:
    """Importe des questions tech (catégorie 18 = Computer Science) depuis Open Trivia DB."""
    quiz = get_quiz_for_teacher(db, quiz_id, teacher_id)

    params: dict[str, str | int] = {
        "amount": max(1, min(amount, 20)),
        "category": 18,
        "type": "multiple",
    }
    if difficulty in ("easy", "medium", "hard"):
        params["difficulty"] = difficulty

    try:
        resp = httpx.get("https://opentdb.com/api.php", params=params, timeout=6.0)
        resp.raise_for_status()
        payload = resp.json()
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Open Trivia DB est temporairement indisponible. Réessayez plus tard.",
        )

    results = payload.get("results", [])
    if not results:
        return ImportReportOut(
            total_rows=0, imported_count=0, rejected_count=0, errors=[]
        )

    points = float(quiz.points_correct or 2.0)
    imported = 0
    for item in results:
        prompt = html.unescape(item.get("question", "")).strip()
        diff = normalize_difficulty(item.get("difficulty")) or DifficultyLevel.MEDIUM
        correct = html.unescape(item.get("correct_answer", "")).strip()
        incorrects = [
            html.unescape(x).strip() for x in item.get("incorrect_answers", [])
        ]
        if not prompt or not correct or not incorrects:
            continue

        question = Question(
            question_text=prompt,
            difficulty=diff.value.lower(),
            points=points,
        )
        question.choices.append(Choice(choice_text=correct, is_correct=True))
        for inc in incorrects:
            question.choices.append(Choice(choice_text=inc, is_correct=False))
        quiz.questions.append(question)
        imported += 1

    if imported > 0:
        db.commit()

    return ImportReportOut(
        total_rows=len(results),
        imported_count=imported,
        rejected_count=len(results) - imported,
        errors=[],
    )
