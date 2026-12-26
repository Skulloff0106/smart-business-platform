import unittest

from app.anomaly_detection import detect_sales_anomalies
from app.forecast import forecast_sales
from app.recommendations import build_recommendations


class ForecastTests(unittest.TestCase):
    def test_single_day_baseline(self):
        result = forecast_sales([{"date": "2026-01-01", "revenue": 100}], 2)
        self.assertEqual(result["model"], "last_value_baseline")
        self.assertEqual(len(result["forecast"]), 2)
        self.assertEqual(result["forecast"][0]["predicted_revenue"], 100)

    def test_rejects_empty_history(self):
        with self.assertRaises(ValueError):
            forecast_sales([], 7)


class RecommendationTests(unittest.TestCase):
    def test_low_stock_recommendation(self):
        result = build_recommendations({
            "products": [{
                "name": "Tea",
                "stock": 2,
                "reorder_level": 5,
                "units_sold": 10
            }]
        })
        self.assertEqual(result[0]["type"], "restock")

    def test_empty_inventory(self):
        result = build_recommendations({"products": []})
        self.assertEqual(result[0]["type"], "healthy_inventory")


class SalesAnomalyTests(unittest.TestCase):
    def test_detects_revenue_spike(self):
        history = [
            {"date": "2026-01-01", "revenue": 100},
            {"date": "2026-01-02", "revenue": 105},
            {"date": "2026-01-03", "revenue": 98},
            {"date": "2026-01-04", "revenue": 102},
            {"date": "2026-01-05", "revenue": 101},
            {"date": "2026-01-06", "revenue": 1000},
        ]

        result = detect_sales_anomalies(history)

        self.assertEqual(result["anomaly_count"], 1)
        self.assertEqual(result["anomalies"][0]["date"], "2026-01-06")
        self.assertEqual(result["anomalies"][0]["type"], "revenue_spike")
        self.assertEqual(result["anomalies"][0]["severity"], "high")

    def test_detects_revenue_drop(self):
        history = [
            {"date": "2026-01-01", "revenue": 100},
            {"date": "2026-01-02", "revenue": 105},
            {"date": "2026-01-03", "revenue": 98},
            {"date": "2026-01-04", "revenue": 102},
            {"date": "2026-01-05", "revenue": 101},
            {"date": "2026-01-06", "revenue": 0},
        ]

        result = detect_sales_anomalies(history)

        self.assertEqual(result["anomaly_count"], 1)
        self.assertEqual(result["anomalies"][0]["type"], "revenue_drop")

    def test_constant_sales_have_no_anomalies(self):
        history = [
            {"date": f"2026-01-{day:02d}", "revenue": 100}
            for day in range(1, 7)
        ]

        result = detect_sales_anomalies(history)

        self.assertEqual(result["anomaly_count"], 0)

    def test_requires_five_distinct_days(self):
        history = [
            {"date": "2026-01-01", "revenue": 100},
            {"date": "2026-01-02", "revenue": 100},
            {"date": "2026-01-03", "revenue": 100},
            {"date": "2026-01-04", "revenue": 100},
        ]

        with self.assertRaises(ValueError):
            detect_sales_anomalies(history)

    def test_rejects_negative_revenue(self):
        history = [
            {"date": f"2026-01-{day:02d}", "revenue": 100}
            for day in range(1, 6)
        ]
        history[-1]["revenue"] = -1

        with self.assertRaises(ValueError):
            detect_sales_anomalies(history)

    def test_combines_duplicate_dates(self):
        history = [
            {"date": "2026-01-01", "revenue": 40},
            {"date": "2026-01-01", "revenue": 60},
            {"date": "2026-01-02", "revenue": 100},
            {"date": "2026-01-03", "revenue": 100},
            {"date": "2026-01-04", "revenue": 100},
            {"date": "2026-01-05", "revenue": 100},
        ]

        result = detect_sales_anomalies(history)

        self.assertEqual(result["observations"], 5)
        self.assertEqual(result["baseline_revenue"], 100)

    def test_zero_revenue_baseline_is_not_misreported_as_anomaly(self):
        history = [
            {"date": f"2026-01-{day:02d}", "revenue": 0}
            for day in range(1, 7)
        ]

        result = detect_sales_anomalies(history)

        self.assertEqual(result["method"], "insufficient_positive_baseline")
        self.assertEqual(result["anomaly_count"], 0)


if __name__ == "__main__":
    unittest.main()
