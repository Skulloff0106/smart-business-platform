import json
from app.nexora_provider import answer_question, ProviderError
from http.server import BaseHTTPRequestHandler, HTTPServer
from urllib.parse import urlsplit

from app.anomaly_detection import detect_sales_anomalies
from app.forecast import forecast_sales
from app.recommendations import build_recommendations


ALLOWED_ORIGINS = {
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:5174",
    "http://127.0.0.1:5174",
}


class AIRequestHandler(BaseHTTPRequestHandler):

    def send_json(self, status, data):
        body = json.dumps(data).encode("utf-8")
        self.send_response(status)

        origin = self.headers.get("Origin")
        if origin in ALLOWED_ORIGINS:
            self.send_header("Access-Control-Allow-Origin", origin)
            self.send_header("Vary", "Origin")

        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type, Authorization")
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_OPTIONS(self):
        self.send_response(204)
        origin = self.headers.get("Origin")
        if origin in ALLOWED_ORIGINS:
            self.send_header("Access-Control-Allow-Origin", origin)
            self.send_header("Vary", "Origin")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type, Authorization")
        self.end_headers()

    def do_GET(self):
        path = urlsplit(self.path).path

        if path == "/health":
            self.send_json(200, {
                "success": True,
                "service": "NEXORA AI Service",
                "status": "healthy"
            })
            return

        self.send_json(404, {
            "success": False,
            "message": "Endpoint not found"
        })

    def do_POST(self):
        path = urlsplit(self.path).path
        handlers = {
            "/assistant/query",
            "/forecast",
            "/recommendations",
            "/anomalies",
        }

        if path not in handlers:
            self.send_json(404, {
                "success": False,
                "message": "Endpoint not found"
            })
            return

        try:
            content_length = int(self.headers.get("Content-Length", 0))

            if content_length <= 0 or content_length > 1_000_000:
                self.send_json(400, {
                    "success": False,
                    "message": "Invalid request size"
                })
                return

            raw_body = self.rfile.read(content_length)
            data = json.loads(raw_body.decode("utf-8"))

            if not isinstance(data, dict):
                raise ValueError("Request body must be a JSON object")

            if path == "/assistant/query":
                question = data.get("question")
                context = data.get("business_context")
                if not isinstance(question, str) or not 3 <= len(question.strip()) <= 1000 or not isinstance(context, dict):
                    raise ValueError("A valid question and business context are required")
                result = answer_question(question.strip(), context)
                self.send_json(200, {"success": True, "answer": result})
            elif path == "/forecast":
                result = forecast_sales(
                    data.get("history"),
                    data.get("periods", 7)
                )
                self.send_json(200, {"success": True, "result": result})
            elif path == "/recommendations":
                result = build_recommendations(data)
                self.send_json(200, {
                    "success": True,
                    "recommendations": result
                })
            else:
                result = detect_sales_anomalies(data.get("history"))
                self.send_json(200, {
                    "success": True,
                    **result
                })

        except ProviderError as exc:
            cause = exc.__cause__
            print(
                "NEXORA_PROVIDER_ERROR",
                "error_type=", type(exc).__name__,
                "cause_type=", type(cause).__name__ if cause else "none",
                "http_status=", getattr(cause, "code", "none"),
                flush=True
            )
            self.send_json(503, {"success": False, "message": "AI provider unavailable or not configured"})

        except (ValueError, TypeError, json.JSONDecodeError) as error:
            self.send_json(400, {
                "success": False,
                "message": str(error)
            })

        except Exception:
            self.send_json(500, {
                "success": False,
                "message": "AI service error"
            })


if __name__ == "__main__":
    server = HTTPServer(("0.0.0.0", 8001), AIRequestHandler)
    print("NEXORA AI Service running at http://127.0.0.1:8001")
    server.serve_forever()
import json
from app.nexora_provider import answer_question, ProviderError
from http.server import BaseHTTPRequestHandler, HTTPServer
from urllib.parse import urlsplit

from app.anomaly_detection import detect_sales_anomalies
from app.forecast import forecast_sales
from app.recommendations import build_recommendations


ALLOWED_ORIGINS = {
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:5174",
    "http://127.0.0.1:5174",
}


class AIRequestHandler(BaseHTTPRequestHandler):

    def send_json(self, status, data):
        body = json.dumps(data).encode("utf-8")
        self.send_response(status)

        origin = self.headers.get("Origin")
        if origin in ALLOWED_ORIGINS:
            self.send_header("Access-Control-Allow-Origin", origin)
            self.send_header("Vary", "Origin")

        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type, Authorization")
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_OPTIONS(self):
        self.send_response(204)
        origin = self.headers.get("Origin")
        if origin in ALLOWED_ORIGINS:
            self.send_header("Access-Control-Allow-Origin", origin)
            self.send_header("Vary", "Origin")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type, Authorization")
        self.end_headers()

    def do_GET(self):
        path = urlsplit(self.path).path

        if path == "/health":
            self.send_json(200, {
                "success": True,
                "service": "NEXORA AI Service",
                "status": "healthy"
            })
            return

        self.send_json(404, {
            "success": False,
            "message": "Endpoint not found"
        })

    def do_POST(self):
        path = urlsplit(self.path).path
        handlers = {
            "/assistant/query",
            "/forecast",
            "/recommendations",
            "/anomalies",
        }

        if path not in handlers:
            self.send_json(404, {
                "success": False,
                "message": "Endpoint not found"
            })
            return

        try:
            content_length = int(self.headers.get("Content-Length", 0))

            if content_length <= 0 or content_length > 1_000_000:
                self.send_json(400, {
                    "success": False,
                    "message": "Invalid request size"
                })
                return

            raw_body = self.rfile.read(content_length)
            data = json.loads(raw_body.decode("utf-8"))

            if not isinstance(data, dict):
                raise ValueError("Request body must be a JSON object")

            if path == "/assistant/query":
                question = data.get("question")
                context = data.get("business_context")
                if not isinstance(question, str) or not 3 <= len(question.strip()) <= 1000 or not isinstance(context, dict):
                    raise ValueError("A valid question and business context are required")
                result = answer_question(question.strip(), context)
                self.send_json(200, {"success": True, "answer": result})
            elif path == "/forecast":
                result = forecast_sales(
                    data.get("history"),
                    data.get("periods", 7)
                )
                self.send_json(200, {"success": True, "result": result})
            elif path == "/recommendations":
                result = build_recommendations(data)
                self.send_json(200, {
                    "success": True,
                    "recommendations": result
                })
            else:
                result = detect_sales_anomalies(data.get("history"))
                self.send_json(200, {
                    "success": True,
                    **result
                })

        except ProviderError as exc:
            cause = exc.__cause__
            print(
                "NEXORA_PROVIDER_ERROR",
                "error_type=", type(exc).__name__,
                "cause_type=", type(cause).__name__ if cause else "none",
                "http_status=", getattr(cause, "code", "none"),
                flush=True
            )
            self.send_json(503, {"success": False, "message": "AI provider unavailable or not configured"})

        except (ValueError, TypeError, json.JSONDecodeError) as error:
            self.send_json(400, {
                "success": False,
                "message": str(error)
            })

        except Exception:
            self.send_json(500, {
                "success": False,
                "message": "AI service error"
            })


if __name__ == "__main__":
    server = HTTPServer(("0.0.0.0", 8001), AIRequestHandler)
    print("NEXORA AI Service running at http://127.0.0.1:8001")
    server.serve_forever()
