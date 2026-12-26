"""F24: average actual Tesseract word-level confidence estimates, not safety."""

import math
from collections.abc import Iterable


def calculate_confidence(values: Iterable[object]) -> float:
    """Unweighted arithmetic mean of finite valid 0–100 word confidences.

    Tesseract uses -1 for levels that are not recognized words; malformed,
    nonfinite, and out-of-range values are excluded. No valid values means 0.
    """
    scores = []
    for value in values:
        if isinstance(value, bool):
            continue
        try:
            score = float(str(value))
        except (TypeError, ValueError):
            continue
        if math.isfinite(score) and 0 <= score <= 100:
            scores.append(score)
    return round(math.fsum(scores) / len(scores), 2) if scores else 0.0
