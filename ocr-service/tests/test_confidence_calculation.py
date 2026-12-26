"""F24: independent confidence formula and malformed confidence exclusion."""

import pytest

from services.confidence_calculation import calculate_confidence


@pytest.mark.parametrize(
    "scores,expected",
    [
        ([80, 90, 100], 90.0),
        (["85.2", "91.4", -1, None, "garbage", "nan", "inf", 101, -5, True], 88.3),
        ([0, 100], 50.0),
        ([83.3333, 83.3333], 83.33),
        ([-1, "NaN", None], 0.0),
        ([], 0.0),
    ],
)
def test_mean_of_valid_confidences(scores, expected):
    assert calculate_confidence(scores) == expected
