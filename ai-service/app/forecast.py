from datetime import date, timedelta


def forecast_sales(history, periods=7):
    """
    Forecast daily sales using a simple linear trend.

    history format:
    [
        {"date": "2026-12-01", "revenue": 1500.00},
        {"date": "2026-12-02", "revenue": 1800.00}
    ]
    """

    if not isinstance(history, list) or not history:
        raise ValueError("Sales history must contain at least one record")

    if not isinstance(periods, int) or not 1 <= periods <= 30:
        raise ValueError("periods must be between 1 and 30")

    records = []

    for item in history:
        try:
            day = date.fromisoformat(item["date"])
            revenue = float(item["revenue"])

            if revenue < 0:
                raise ValueError("Revenue cannot be negative")

            records.append((day, revenue))
        except (KeyError, TypeError, ValueError) as exc:
            raise ValueError("Each record needs a valid date and revenue") from exc

    records.sort(key=lambda item: item[0])

    # Combine records that have the same date.
    daily_sales = {}
    for day, revenue in records:
        daily_sales[day] = daily_sales.get(day, 0.0) + revenue

    dates = sorted(daily_sales)
    values = [daily_sales[day] for day in dates]

    start_date = dates[0]
    x_values = [(day - start_date).days for day in dates]
    count = len(values)

    # With one observation, use that value as a simple baseline.
    if count == 1:
        slope = 0.0
        intercept = values[0]
        model = "last_value_baseline"
    else:
        mean_x = sum(x_values) / count
        mean_y = sum(values) / count

        denominator = sum((x - mean_x) ** 2 for x in x_values)

        if denominator == 0:
            slope = 0.0
        else:
            slope = sum(
                (x - mean_x) * (y - mean_y)
                for x, y in zip(x_values, values)
            ) / denominator

        intercept = mean_y - slope * mean_x
        model = "linear_trend_baseline"

    last_date = dates[-1]
    last_x = (last_date - start_date).days

    forecasts = []

    for step in range(1, periods + 1):
        forecast_date = last_date + timedelta(days=step)
        x = last_x + step
        predicted_revenue = max(0.0, intercept + slope * x)

        forecasts.append({
            "date": forecast_date.isoformat(),
            "predicted_revenue": round(predicted_revenue, 2)
        })

    return {
        "model": model,
        "historical_days": len(dates),
        "forecast_days": periods,
        "forecast": forecasts,
        "total_predicted_revenue": round(
            sum(item["predicted_revenue"] for item in forecasts), 2
        )
    }
