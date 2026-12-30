from datetime import date
import math
from statistics import median


MIN_HISTORY_DAYS = 5
MAX_HISTORY_DAYS = 365
MODIFIED_Z_SCORE_THRESHOLD = 3.5
ZERO_MAD_RELATIVE_THRESHOLD = 0.5


def detect_sales_anomalies(history):
    """
    Detect unusually high or low daily revenue using a robust median/MAD baseline.

    Input:
        [
            {"date": "2026-12-01", "revenue": 1500.00},
            ...
        ]

    Duplicate dates are combined before analysis. At least five distinct dates
    are required. If the median absolute deviation is zero, a 50% deviation from
    a positive median is used as a conservative fallback. A zero median does not
    provide a meaningful positive-sales baseline, so no anomalies are asserted.
    """
    if not isinstance(history, list):
        raise ValueError("Sales history must be a list")

    daily_sales = {}

    for item in history:
        if not isinstance(item, dict):
            raise ValueError("Each history record must be an object")

        try:
            day = date.fromisoformat(item["date"])
            revenue = float(item["revenue"])
        except (KeyError, TypeError, ValueError) as exc:
            raise ValueError("Each record needs a valid date and revenue") from exc

        if not math.isfinite(revenue) or revenue < 0:
            raise ValueError("Revenue must be a finite, non-negative number")

        key = day.isoformat()
        daily_sales[key] = daily_sales.get(key, 0.0) + revenue

    if len(daily_sales) < MIN_HISTORY_DAYS:
        raise ValueError(
            f"At least {MIN_HISTORY_DAYS} distinct days of sales history are required"
        )

    if len(daily_sales) > MAX_HISTORY_DAYS:
        raise ValueError(
            f"Sales history cannot exceed {MAX_HISTORY_DAYS} distinct days"
        )

    ordered = [
        {"date": day, "revenue": round(revenue, 2)}
        for day, revenue in sorted(daily_sales.items())
    ]
    values = [item["revenue"] for item in ordered]
    baseline = median(values)
    absolute_deviations = [abs(value - baseline) for value in values]
    mad = median(absolute_deviations)

    anomalies = []

    if mad > 0:
        method = "median_absolute_deviation"
        for item in ordered:
            score = 0.6745 * (item["revenue"] - baseline) / mad
            if abs(score) <= MODIFIED_Z_SCORE_THRESHOLD:
                continue

            difference = item["revenue"] - baseline
            anomalies.append(_format_anomaly(
                item, baseline, difference, score, method
            ))
    elif baseline > 0:
        method = "median_percentage_deviation_fallback"
        threshold = max(baseline * ZERO_MAD_RELATIVE_THRESHOLD, 1.0)

        for item in ordered:
            difference = item["revenue"] - baseline
            if abs(difference) <= threshold:
                continue

            score = difference / threshold
            anomalies.append(_format_anomaly(
                item, baseline, difference, score, method
            ))
    else:
        method = "insufficient_positive_baseline"

    return {
        "method": method,
        "observations": len(ordered),
        "baseline_revenue": round(baseline, 2),
        "anomaly_count": len(anomalies),
        "anomalies": anomalies,
        "note": (
            "Anomalies are statistical outliers relative to the supplied daily "
            "revenue history; they should be reviewed before business action."
        )
    }


def _format_anomaly(item, baseline, difference, score, method):
    direction = "spike" if difference > 0 else "drop"
    severity = "high" if abs(score) >= 7 else "medium"

    return {
        "date": item["date"],
        "revenue": round(item["revenue"], 2),
        "baseline_revenue": round(baseline, 2),
        "deviation": round(difference, 2),
        "score": round(score, 2),
        "type": f"revenue_{direction}",
        "severity": severity,
        "method": method
    }
