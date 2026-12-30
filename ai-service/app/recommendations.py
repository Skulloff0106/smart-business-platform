def build_recommendations(payload):
    """Return deterministic, explainable inventory recommendations.

    Input: {"products": [{"name": str, "stock": number,
             "reorder_level": number, "units_sold": number}]}.
    """
    if not isinstance(payload, dict):
        raise ValueError("Request body must be a JSON object")
    products = payload.get("products", [])
    if not isinstance(products, list):
        raise ValueError("products must be a list")

    recommendations = []
    for product in products:
        if not isinstance(product, dict):
            raise ValueError("Each product must be an object")
        name = product.get("name")
        stock = product.get("stock")
        reorder_level = product.get("reorder_level", 0)
        units_sold = product.get("units_sold", 0)
        if not isinstance(name, str) or not name.strip():
            raise ValueError("Each product needs a name")
        try:
            stock = float(stock)
            reorder_level = float(reorder_level)
            units_sold = float(units_sold)
        except (TypeError, ValueError):
            raise ValueError("Stock, reorder_level and units_sold must be numeric")
        if min(stock, reorder_level, units_sold) < 0:
            raise ValueError("Product metrics cannot be negative")
        if stock <= reorder_level:
            recommendations.append({
                "type": "restock",
                "priority": "high" if stock == 0 else "medium",
                "message": f"Restock {name.strip()}: stock is {stock:g}, reorder level is {reorder_level:g}."
            })
        elif units_sold > 0 and stock < units_sold:
            recommendations.append({
                "type": "monitor",
                "priority": "medium",
                "message": f"Monitor {name.strip()}: current stock is below recorded units sold."
            })
    if not recommendations:
        recommendations.append({
            "type": "healthy_inventory",
            "priority": "low",
            "message": "No immediate reorder alerts were found in the supplied product data."
        })
    return recommendations
