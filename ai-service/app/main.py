import json
from http.server import BaseHTTPRequestHandler, HTTPServer

from app.forecast import forecast_sales


class AIRequestHandler(BaseHTTPRequestHandler):

    def send_json(self, status, data):
        body = json.dumps(data).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if self.path == "/health":
            self.send_json(200, {
                "success": True,
                "service": "NEXORA AI Service",
                "status": "healthy"
            })
        else:
            self.send_json(404, {
                "success": False,
                "message": "Endpoint not found"
            })

    def do_POST(self):
        if self.path != "/forecast":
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

            data = json.loads(self.rfile.read(content_length))

            if not isinstance(data, dict):
                raise ValueError("Request body must be a JSON object")

            history = data.get("history")
            periods = data.get("periods", 7)

            result = forecast_sales(history, periods)

            self.send_json(200, {
                "success": True,
                "result": result
            })

        except (ValueError, TypeError, json.JSONDecodeError) as error:
            self.send_json(400, {
                "success": False,
                "message": str(error)
            })

        except Exception:
            self.send_json(500, {
                "success": False,
                "message": "Forecast service error"
            })


if __name__ == "__main__":
    server = HTTPServer(("0.0.0.0", 8001), AIRequestHandler)
    print("NEXORA AI Service running at http://127.0.0.1:8100")
    server.serve_forever()
