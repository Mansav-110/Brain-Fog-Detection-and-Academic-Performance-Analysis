from collections import Counter
import re

import numpy as np
from imblearn.over_sampling import RandomOverSampler
from imblearn.pipeline import Pipeline as ImbalancedPipeline
from sklearn.ensemble import RandomForestClassifier, RandomForestRegressor
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import balanced_accuracy_score, confusion_matrix, f1_score, precision_score, recall_score, roc_auc_score
from sklearn.model_selection import GridSearchCV, StratifiedKFold
from sklearn.preprocessing import StandardScaler
from sklearn.svm import SVC

from .models import StudentRecord


FEATURES = (
    "sleep_hours",
    "screen_time",
    "study_hours",
    "physical_activity",
    "stress_level",
    "focus_level",
    "social_media_usage",
    "attendance",
)
FEATURE_LABELS = {
    "sleep_hours": "Sleep hours",
    "screen_time": "Screen time",
    "study_hours": "Study hours",
    "physical_activity": "Physical activity",
    "stress_level": "Stress level",
    "focus_level": "Focus level",
    "social_media_usage": "Social-media usage",
    "attendance": "Attendance",
}
LABELLED_SOURCES = {"survey-labeled", "survey-scored"}
LEVEL_ORDER = ("Low", "Medium", "High")
OUTER_FOLDS = 5
INNER_FOLDS = 3


def _normalise(value):
    return re.sub(r"[^a-z0-9]", "", str(value).lower())


def _number(value, default=0.0):
    try:
        return float(value)
    except (TypeError, ValueError):
        return default


def _value(item, field):
    if isinstance(item, dict):
        values = {_normalise(key): value for key, value in item.items()}
        return _number(values.get(_normalise(field), 0))
    return _number(getattr(item, field, 0))


def feature_matrix(records_or_payloads):
    return np.array([[ _value(item, field) for field in FEATURES ] for item in records_or_payloads], dtype=float)


def eligible_records(records):
    return [record for record in records if record.source in LABELLED_SOURCES]


def readiness(records):
    labelled = eligible_records(records)
    counts = Counter(record.brain_fog_level for record in labelled)
    present_classes = [level for level in LEVEL_ORDER if counts[level] > 0]
    result = {
        "trainableRecords": len(labelled),
        "classCounts": {level: counts[level] for level in LEVEL_ORDER},
        "classCount": len(present_classes),
        "message": None,
    }
    if len(labelled) < 30:
        result["message"] = "Add at least 30 labelled survey records before evaluating ML models."
    elif len(present_classes) < 2:
        result["message"] = "Your labelled data has only one brain-fog level. Add records from at least two levels before evaluating models."
    elif min(counts[level] for level in present_classes) < OUTER_FOLDS:
        result["message"] = "Each brain-fog level needs at least five records for stratified 5-fold cross-validation."
    return result


def _classification_pipeline(model, use_scaler):
    """Balance only the training section of each CV fold, preventing leakage."""
    steps = []
    if use_scaler:
        steps.append(("scaler", StandardScaler()))
    steps.extend(
        [
            ("resample", RandomOverSampler(random_state=42)),
            ("model", model),
        ]
    )
    return ImbalancedPipeline(steps)


def _display_params(params):
    return {key.removeprefix("model__"): value for key, value in params.items()}


def _roc_scores(estimator, x):
    """Use probabilities where available, otherwise use an SVM decision score."""
    if hasattr(estimator, "predict_proba"):
        return estimator.predict_proba(x)
    return estimator.decision_function(x)


def _multiclass_roc_auc(y, scores, labels):
    """Macro one-vs-rest ROC-AUC without requiring calibrated SVM probabilities."""
    if len(labels) == 2:
        positive = labels[1]
        return roc_auc_score(y == positive, scores[:, 1])
    return float(np.mean([
        roc_auc_score(y == label, scores[:, index])
        for index, label in enumerate(labels)
    ]))


def _nested_cross_validation(model_name, model, parameter_grid, x, y, labels, use_scaler):
    """Evaluate a tuned model using unseen outer folds.

    A five-fold outer split measures performance. A separate three-fold split
    inside each training fold chooses hyperparameters. Random oversampling is
    deliberately inside the pipeline, so validation data never influence the
    generated class balance or the selected model.
    """
    outer_cv = StratifiedKFold(n_splits=OUTER_FOLDS, shuffle=True, random_state=42)
    predicted = np.empty(len(y), dtype=object)
    predicted_scores = np.zeros((len(y), len(labels)), dtype=float)
    fold_balanced_accuracy_scores = []
    selected_parameters = []

    for fold_number, (train_index, validation_index) in enumerate(outer_cv.split(x, y), start=1):
        inner_cv = StratifiedKFold(
            n_splits=INNER_FOLDS,
            shuffle=True,
            random_state=42 + fold_number,
        )
        search = GridSearchCV(
            estimator=_classification_pipeline(model, use_scaler),
            param_grid=parameter_grid,
            scoring="balanced_accuracy",
            cv=inner_cv,
            n_jobs=1,
            refit=True,
            error_score="raise",
        )
        search.fit(x[train_index], y[train_index])
        fold_predictions = search.predict(x[validation_index])
        predicted[validation_index] = fold_predictions
        fold_balanced_accuracy_scores.append(
            balanced_accuracy_score(y[validation_index], fold_predictions)
        )
        scores = _roc_scores(search.best_estimator_, x[validation_index])
        for probability_index, class_label in enumerate(search.best_estimator_.named_steps["model"].classes_):
            label_index = labels.index(str(class_label))
            predicted_scores[validation_index, label_index] = scores[:, probability_index]
        selected_parameters.append(_display_params(search.best_params_))

    # The most frequently selected setting is shown as a concise, reproducible
    # summary; every reported prediction was still made on an unseen outer fold.
    best_parameter_key = Counter(
        tuple(sorted(parameters.items())) for parameters in selected_parameters
    ).most_common(1)[0][0]
    return {
        "model": model_name,
        "rocAuc": round(float(_multiclass_roc_auc(y, predicted_scores, labels)), 4),
        "balancedAccuracy": round(float(balanced_accuracy_score(y, predicted)), 4),
        "precision": round(float(precision_score(y, predicted, labels=labels, average="macro", zero_division=0)), 4),
        "recall": round(float(recall_score(y, predicted, labels=labels, average="macro", zero_division=0)), 4),
        "f1": round(float(f1_score(y, predicted, labels=labels, average="macro", zero_division=0)), 4),
        "classes": labels,
        "confusionMatrix": confusion_matrix(y, predicted, labels=labels).tolist(),
        "validationMethod": f"Nested stratified {OUTER_FOLDS}-fold CV with {INNER_FOLDS}-fold tuning",
        "resampling": "Random over-sampling inside each training fold only",
        "foldBalancedAccuracy": [round(float(score), 4) for score in fold_balanced_accuracy_scores],
        "cvMeanBalancedAccuracy": round(float(np.mean(fold_balanced_accuracy_scores)), 4),
        "cvStdBalancedAccuracy": round(float(np.std(fold_balanced_accuracy_scores, ddof=1)), 4),
        "bestParameters": dict(best_parameter_key),
    }


def train_models(records):
    status = readiness(records)
    if status["message"]:
        return {"readiness": status, "results": []}

    labelled = eligible_records(records)
    x = feature_matrix(labelled)
    y = np.array([record.brain_fog_level for record in labelled])
    labels = [level for level in LEVEL_ORDER if level in set(y)]
    models = [
        (
            "Logistic Regression",
            LogisticRegression(max_iter=2000, random_state=42),
            {"model__C": [0.1, 1.0, 10.0]},
            True,
        ),
        (
            "Support Vector Machine",
            SVC(decision_function_shape="ovr", random_state=42),
            {"model__C": [0.1, 1.0, 10.0], "model__kernel": ["linear", "rbf"], "model__gamma": ["scale", "auto"]},
            True,
        ),
        (
            "Random Forest",
            RandomForestClassifier(random_state=42),
            {"model__n_estimators": [120, 200], "model__max_depth": [5, 8, None], "model__min_samples_leaf": [1, 2]},
            False,
        ),
    ]
    results = [
        _nested_cross_validation(name, model, parameter_grid, x, y, labels, use_scaler)
        for name, model, parameter_grid, use_scaler in models
    ]
    return {"readiness": status, "results": results}


def predict(records, payload):
    status = readiness(records)
    if status["message"]:
        return {"readiness": status, "error": status["message"]}

    labelled = eligible_records(records)
    x = feature_matrix(labelled)
    y = np.array([record.brain_fog_level for record in labelled])
    classifier = _classification_pipeline(
        RandomForestClassifier(n_estimators=250, max_depth=8, min_samples_leaf=2, random_state=42),
        use_scaler=False,
    )
    classifier.fit(x, y)
    predicted_level = str(classifier.predict(feature_matrix([payload]))[0])
    probabilities = classifier.predict_proba(feature_matrix([payload]))[0]
    confidence = float(np.max(probabilities))

    performance_records = [record for record in labelled if record.academic_performance > 0]
    academic_prediction = None
    academic_risk = "Unavailable"
    if len(performance_records) >= 30:
        performance_x = feature_matrix(performance_records)
        performance_y = np.array([record.academic_performance for record in performance_records])
        regressor = RandomForestRegressor(n_estimators=300, min_samples_leaf=2, random_state=42)
        regressor.fit(performance_x, performance_y)
        academic_prediction = round(float(regressor.predict(feature_matrix([payload]))[0]), 2)
        lower, upper = np.quantile(performance_y, [0.33, 0.67])
        academic_risk = "High" if academic_prediction <= lower else "Medium" if academic_prediction <= upper else "Low"

    reasons = []
    if _value(payload, "sleep_hours") < 6:
        reasons.append("low sleep")
    if _value(payload, "stress_level") >= 3:
        reasons.append("high stress")
    if _value(payload, "screen_time") >= 5:
        reasons.append("high screen time")
    if _value(payload, "attendance") and _value(payload, "attendance") < 75:
        reasons.append("low attendance")
    if not reasons:
        reasons.append("the overall pattern in the survey features")

    sleep_hours = _value(payload, "sleep_hours")
    screen_time = _value(payload, "screen_time")
    study_hours = _value(payload, "study_hours")
    physical_activity = _value(payload, "physical_activity")
    stress_level = _value(payload, "stress_level")
    focus_level = _value(payload, "focus_level")
    attendance = _value(payload, "attendance")
    insight_factors = []
    suggestions = []

    if sleep_hours < 6:
        insight_factors.append("sleep is below 6 hours")
        suggestions.append("Try a consistent bedtime and wake-up time, aiming for a healthier sleep duration.")
    elif sleep_hours > 10:
        insight_factors.append("sleep is unusually high")
        suggestions.append("Track sleep quality and daytime tiredness; persistent fatigue despite long sleep deserves professional advice.")
    if stress_level >= 3:
        insight_factors.append("stress is high")
        suggestions.append("Break study work into smaller tasks, schedule short recovery breaks, and speak with a trusted person if stress feels difficult to manage.")
    if screen_time >= 5:
        insight_factors.append("screen time is high")
        suggestions.append("Use a short screen-free break after each study block and reduce screen use close to bedtime.")
    if focus_level <= 1:
        insight_factors.append("focus level is low")
        suggestions.append("Study in short focused sessions, silence notifications, and begin with one small achievable task.")
    if physical_activity < 1:
        insight_factors.append("physical activity is low")
        suggestions.append("Add a comfortable walk, stretching session, or other light activity during the day.")
    if attendance and attendance < 75:
        insight_factors.append("attendance is below 75 percent")
        suggestions.append("Create a weekly catch-up plan for missed topics and contact faculty or classmates early.")
    if study_hours > 10:
        suggestions.append("Avoid very long continuous study periods; use planned breaks to protect focus and reduce mental fatigue.")

    if not insight_factors:
        insight_factors.append("no single input crossed the main support thresholds")
    if not suggestions:
        suggestions.append("Keep your current routine consistent and monitor changes in sleep, stress, focus, and academic performance.")

    ai_insights = {
        "summary": f"The screening model classified this input as {predicted_level} brain fog with a {confidence:.0%} confidence estimate.",
        "keyFactors": insight_factors,
        "suggestions": suggestions[:4],
        "disclaimer": "These are educational wellbeing suggestions, not a medical diagnosis.",
    }

    return {
        "readiness": status,
        "brainFogLevel": predicted_level,
        "confidence": round(confidence, 4),
        "predictedAcademicPerformance": academic_prediction,
        "academicRisk": academic_risk,
        "reasons": reasons,
        "aiInsights": ai_insights,
    }
