"""Normalise the project's Google Forms CSV export without retaining PII."""

from __future__ import annotations


FREQUENCY = {"never": 0, "rarely": 1, "often": 2, "always": 3}
STUDY_HOURS = {"less than 2": 1.5, "3-4": 3.5, "4-5": 4.5, "6-7": 6.5}
SLEEP_HOURS = {"less than 4": 3.5, "5-6": 5.5, "6-8": 7.0, "more than 8": 8.5}
SCREEN_HOURS = {"less than 1 hour": 0.5, "1-3 hours": 2.0, "3-5 hours": 4.0, "more than 5 hours": 6.0}
ACTIVITY_SESSIONS = {"never": 0, "once a week": 1, "2-3 times per week": 2.5, "daily": 5}
ACADEMIC_PERFORMANCE = {"below 50": 45, "50-60": 55, "60-70": 65, "70-80": 75, "above 85": 90}


def _text(value) -> str:
    return str(value or "").strip()


def _lookup(row: dict, *prefixes: str) -> str:
    for prefix in prefixes:
        for header, value in row.items():
            if header.lower().strip().startswith(prefix.lower()):
                return _text(value)
    return ""


def _normalise(value: str) -> str:
    return value.lower().replace(" ", "")


def _scale(value: str, mapping: dict[str, float]) -> float | None:
    normalized = _normalise(value)
    for key, mapped in mapping.items():
        if _normalise(key) == normalized:
            return mapped
    return None


def _likert_zero_to_four(value: str) -> float | None:
    try:
        score = int(_text(value))
    except ValueError:
        return None
    return float(score - 1) if 1 <= score <= 5 else None


def _brain_fog_level(score: float) -> str:
    if score < 1:
        return "Low"
    if score < 2:
        return "Medium"
    return "High"


def is_project_google_form(row: dict) -> bool:
    return any(header.startswith("Average sleep duration per night") for header in row)


def transform_project_google_form_row(row: dict, index: int) -> dict | None:
    """Return one model-ready, anonymised row, or None when core fields are missing."""
    study_hours = _scale(_lookup(row, "Average working or study hours per day"), STUDY_HOURS)
    sleep_hours = _scale(_lookup(row, "Average sleep duration per night"), SLEEP_HOURS)
    screen_time = _scale(_lookup(row, "Average daily screen time"), SCREEN_HOURS)
    physical_activity = _scale(_lookup(row, "How often do you exercise"), ACTIVITY_SESSIONS)
    stress_level = _likert_zero_to_four(_lookup(row, "How would you rate your overall stress level"))
    focus_level = _likert_zero_to_four(_lookup(row, "Focus level in class"))
    social_media_usage = _likert_zero_to_four(_lookup(row, "Overall, how would you rate your social media addiction"))
    academic_performance = _scale(_lookup(row, "Academic Performance"), ACADEMIC_PERFORMANCE)

    symptoms = [
        _scale(_lookup(row, "Difficulty in concentrating or focusing"), FREQUENCY),
        _scale(_lookup(row, "Feeling mentally slow or foggy"), FREQUENCY),
        _scale(_lookup(row, "Trouble remembering recent information"), FREQUENCY),
        _scale(_lookup(row, "Making frequent small mistakes"), FREQUENCY),
        _scale(_lookup(row, "Do you feel confused during routine tasks"), FREQUENCY),
        _scale(_lookup(row, "Needing longer time to understand"), FREQUENCY),
    ]
    required = [study_hours, sleep_hours, screen_time, stress_level, academic_performance, *symptoms]
    if any(value is None for value in required):
        return None

    brain_fog_score = round(sum(symptoms) / len(symptoms), 2)
    return {
        "Name": f"Survey-{index:03d}",
        "Age": _text(_lookup(row, "Age")) or "0",
        "Gender": _lookup(row, "Gender"),
        "Course": _lookup(row, "Which course are you pursuing"),
        "Year of Study": _lookup(row, "Current year of Studying"),
        "Study Hours": study_hours,
        "Sleep Hours": sleep_hours,
        "Screen Time": screen_time,
        "Physical Activity": physical_activity if physical_activity is not None else 0,
        "Stress Level": stress_level,
        "Focus Level": focus_level if focus_level is not None else 0,
        "Social Media Usage": social_media_usage if social_media_usage is not None else 0,
        "Concentration Difficulty": symptoms[0],
        "Mental Fatigue": symptoms[1],
        "Memory Issues": symptoms[2],
        "Academic Performance": academic_performance,
        "Brain Fog Score": brain_fog_score,
        "Brain Fog Level": _brain_fog_level(brain_fog_score),
    }
