import unittest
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
        result = build_recommendations({"products": [{"name": "Tea", "stock": 2, "reorder_level": 5, "units_sold": 10}]})
        self.assertEqual(result[0]["type"], "restock")

    def test_empty_inventory(self):
        result = build_recommendations({"products": []})
        self.assertEqual(result[0]["type"], "healthy_inventory")

if __name__ == "__main__":
    unittest.main()
