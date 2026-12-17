
import pandas as pd
import numpy as np
from pathlib import Path


# --------------------------------------------------
# CONFIGURATION
# --------------------------------------------------

DATA_PATH = (
    Path(__file__).resolve().parent.parent
    / "data"
    / "sales_daily.csv"
)

OUTPUT_PATH = (
    Path(__file__).resolve().parent.parent
    / "data"
    / "sales_forecast.csv"
)

FORECAST_DAYS = 7
TEST_DAYS = 30
WEEKLY_LAGS = 4


# --------------------------------------------------
# LOAD AND PREPARE DATA
# --------------------------------------------------

def load_sales_data():
    """Load and validate sales data."""

    if not DATA_PATH.exists():
        raise FileNotFoundError(
            f"Sales dataset not found: {DATA_PATH}"
        )

    df = pd.read_csv(DATA_PATH)

    required_columns = ["date", "total_sales"]

    for column in required_columns:
        if column not in df.columns:
            raise ValueError(
                f"Missing required column: {column}"
            )

    df["date"] = pd.to_datetime(
        df["date"], errors="coerce"
    )

    df["total_sales"] = pd.to_numeric(
        df["total_sales"], errors="coerce"
    )

    df = df.dropna(
        subset=["date", "total_sales"]
    )

    df = df[df["total_sales"] >= 0]

    if df.empty:
        raise ValueError("No valid sales records found.")

    return df


def prepare_daily_sales(df):
    """Aggregate product sales into daily total sales."""

    daily = (
        df.groupby("date")["total_sales"]
        .sum()
        .sort_index()
        .asfreq("D")
    )

    # Fill missing dates using time interpolation
    daily = daily.interpolate(
        method="time"
    ).ffill().bfill()

    result = daily.reset_index()

    result.columns = [
        "date",
        "total_sales"
    ]

    return result


# --------------------------------------------------
# FORECASTING ENGINE
# --------------------------------------------------

def calculate_trend(history):
    """Calculate a stable recent sales trend."""

    values = history["total_sales"].to_numpy(
        dtype=float
    )

    if len(values) < 14:
        return 1.0

    recent_average = np.mean(values[-7:])
    previous_average = np.mean(values[-14:-7])

    if previous_average <= 0:
        return 1.0

    trend = recent_average / previous_average

    # Prevent excessive trend changes
    return float(np.clip(trend, 0.90, 1.10))


def forecast_one_day(history, forecast_date):
    """Forecast one day using weekly seasonality and trend."""

    history = history.sort_values("date")

    values = history["total_sales"].to_numpy(
        dtype=float
    )

    same_weekday = history[
        history["date"].dt.day_of_week
        == forecast_date.day_of_week
    ]["total_sales"].to_numpy(dtype=float)

    if len(same_weekday) > 0:
        seasonal_values = same_weekday[-WEEKLY_LAGS:]
        weekly_prediction = np.mean(seasonal_values)
    else:
        weekly_prediction = np.mean(values[-7:])

    recent_prediction = np.mean(values[-7:])

    # Combine weekly pattern and recent trend
    prediction = (
        0.75 * weekly_prediction
        + 0.25 * recent_prediction
    )

    trend = calculate_trend(history)

    prediction *= trend

    # Avoid unrealistic negative predictions
    prediction = max(0.0, prediction)

    return float(prediction)


def generate_forecast(history, days):
    """Generate multiple future daily predictions."""

    working_history = history.copy()

    future_dates = pd.date_range(
        start=working_history["date"].max()
        + pd.Timedelta(days=1),
        periods=days,
        freq="D"
    )

    forecasts = []

    for forecast_date in future_dates:

        prediction = forecast_one_day(
            working_history,
            forecast_date
        )

        forecasts.append({
            "date": forecast_date,
            "predicted_sales": round(prediction, 2)
        })

        # Append forecast to history for next prediction
        working_history = pd.concat(
            [
                working_history,
                pd.DataFrame({
                    "date": [forecast_date],
                    "total_sales": [prediction]
                })
            ],
            ignore_index=True
        )

    return pd.DataFrame(forecasts)


# --------------------------------------------------
# MODEL EVALUATION
# --------------------------------------------------

def evaluate_forecast(data):
    """Evaluate predictions using chronological backtesting."""

    if len(data) <= TEST_DAYS + 28:
        raise ValueError(
            "Not enough historical data for evaluation."
        )

    split_index = len(data) - TEST_DAYS

    training_data = data.iloc[:split_index].copy()
    testing_data = data.iloc[split_index:].copy()

    # Forecast the entire test period without using
    # actual test values in subsequent predictions.
    predictions = generate_forecast(
        training_data,
        TEST_DAYS
    )["predicted_sales"].to_numpy()

    actual = testing_data["total_sales"].to_numpy()

    mae = np.mean(np.abs(actual - predictions))

    rmse = np.sqrt(
        np.mean((actual - predictions) ** 2)
    )

    nonzero_actual = actual != 0

    if np.any(nonzero_actual):
        mape = np.mean(
            np.abs(
                (
                    actual[nonzero_actual]
                    - predictions[nonzero_actual]
                )
                / actual[nonzero_actual]
            )
        ) * 100
    else:
        mape = float("nan")

    return {
        "training_records": len(training_data),
        "testing_records": len(testing_data),
        "mae": mae,
        "rmse": rmse,
        "mape": mape
    }


# --------------------------------------------------
# MAIN FORECAST FUNCTION
# --------------------------------------------------

def forecast_next_7_days():
    """Evaluate model and forecast the next seven days."""

    print("\nLOADING SALES DATA")
    print("------------------")

    raw_data = load_sales_data()
    daily_data = prepare_daily_sales(raw_data)

    print("Total records:", len(raw_data))
    print("Daily records:", len(daily_data))
    print("Products:", raw_data["product_id"].nunique()
          if "product_id" in raw_data.columns else "Unknown")

    # Evaluate model
    metrics = evaluate_forecast(daily_data)

    print("\nFORECAST MODEL EVALUATION")
    print("-------------------------")
    print("Training records:", metrics["training_records"])
    print("Testing records:", metrics["testing_records"])
    print(f"MAE: {metrics['mae']:.2f}")
    print(f"RMSE: {metrics['rmse']:.2f}")
    print(f"MAPE: {metrics['mape']:.2f}%")

    # Generate future forecast
    forecast_df = generate_forecast(
        daily_data,
        FORECAST_DAYS
    )

    print("\nNEXT 7 DAYS SALES FORECAST")
    print("--------------------------")

    print(
        forecast_df.to_string(index=False)
    )

    # Save predictions
    forecast_df.to_csv(
        OUTPUT_PATH,
        index=False
    )

    print("\nForecast saved successfully!")
    print("Output file:", OUTPUT_PATH)

    return forecast_df


# --------------------------------------------------
# EXECUTION
# --------------------------------------------------

if __name__ == "__main__":
    forecast_next_7_days()
