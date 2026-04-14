#!/usr/bin/env python3
"""
Python Client for the Darija Translator REST Service

CONCEPTS:
─────────────────────────────────────────────────────────────
requests library:
    The standard Python library for HTTP. Much simpler than urllib.
    We send a POST request with JSON body and Basic Auth.

Basic Auth in requests:
    Pass auth=("username", "password") — requests handles Base64 encoding.

This script acts as a REST client (service consumer), demonstrating
how any Python program can integrate with our REST service.
─────────────────────────────────────────────────────────────

Install dependencies:
    pip install requests flask

Run CLI mode:
    python client.py "Good morning" --lang English

Run web server mode:
    python client.py --server
    Then open http://localhost:5000
"""

import sys
import base64
import json
import argparse
import requests

# ─── Configuration ────────────────────────────────────────────────────────────
REST_URL    = "http://localhost:8080/darija-translator/api/translate"
HEALTH_URL  = "http://localhost:8080/darija-translator/api/translate/health"
USERNAME    = "translator"
PASSWORD    = "pass123"
# ─────────────────────────────────────────────────────────────────────────────


def translate(text: str, source_lang: str = "English") -> dict:
    """
    Calls the translation REST endpoint.

    Returns a dict with keys:
        success (bool), data (dict), error (str)
    """
    try:
        response = requests.post(
            REST_URL,
            json={"text": text, "sourceLang": source_lang},
            auth=(USERNAME, PASSWORD),           # Basic Auth — automatic Base64
            headers={"Accept": "application/json"},
            timeout=30
        )
        response.raise_for_status()              # Raises HTTPError for 4xx/5xx
        return {"success": True, "data": response.json()}

    except requests.exceptions.ConnectionError:
        return {"success": False, "error": "Cannot connect to server. Is WildFly running?"}
    except requests.exceptions.HTTPError as e:
        return {"success": False, "error": f"HTTP {e.response.status_code}: {e.response.text}"}
    except Exception as e:
        return {"success": False, "error": str(e)}


def check_health() -> bool:
    """Checks if the REST service is reachable."""
    try:
        r = requests.get(HEALTH_URL, timeout=5)
        return r.status_code == 200
    except Exception:
        return False


# ─── CLI Mode ─────────────────────────────────────────────────────────────────
def run_cli():
    parser = argparse.ArgumentParser(description="Darija Translator CLI")
    parser.add_argument("text", nargs="?", help="Text to translate")
    parser.add_argument("--lang", default="English", help="Source language")
    parser.add_argument("--server", action="store_true", help="Start Flask web server")
    parser.add_argument("--health", action="store_true", help="Check service health")
    args = parser.parse_args()

    if args.health:
        up = check_health()
        print(f"Service is {'✅ UP' if up else '❌ DOWN'}")
        sys.exit(0 if up else 1)

    if args.server:
        run_flask_server()
        return

    if not args.text:
        parser.print_help()
        return

    print(f"Translating: \"{args.text}\" ({args.lang}) → Darija")
    result = translate(args.text, args.lang)

    if result["success"]:
        data = result["data"]
        print(f"\n✅ Translation: {data['translatedText']}")
        print(f"   Time: {data['processingTimeMs']}ms | Target: {data['targetLang']}")
    else:
        print(f"\n❌ Error: {result['error']}", file=sys.stderr)
        sys.exit(1)


# ─── Flask Web Server Mode ────────────────────────────────────────────────────
def run_flask_server():
    try:
        from flask import Flask, request, jsonify, render_template_string
    except ImportError:
        print("Flask not installed. Run: pip install flask")
        sys.exit(1)

    app = Flask(__name__)

    HTML_TEMPLATE = """
    <!DOCTYPE html>
    <html>
    <head>
        <title>Darija Translator — Python Client</title>
        <meta charset="UTF-8">
        <style>
            body { font-family: sans-serif; max-width: 600px; margin: 40px auto; padding: 20px; }
            h1 { color: #2b6cb0; }
            textarea { width: 100%; height: 100px; padding: 10px; border-radius: 8px; border: 1.5px solid #ccc; font-size: 14px; }
            button { background: #2b6cb0; color: white; border: none; padding: 10px 24px; border-radius: 8px; font-size: 15px; cursor: pointer; margin-top: 10px; }
            #result { margin-top: 20px; padding: 16px; background: #ebf8ff; border-radius: 8px; font-size: 18px; display: none; direction: auto; }
            #error  { margin-top: 16px; padding: 14px; background: #fff5f5; color: #c53030; border-radius: 8px; display: none; }
        </style>
    </head>
    <body>
        <h1>🇲🇦 Darija Translator (Python/Flask)</h1>
        <textarea id="text" placeholder="Enter text to translate..."></textarea><br>
        <button onclick="doTranslate()">Translate to Darija</button>
        <div id="result"></div>
        <div id="error"></div>
        <script>
        async function doTranslate() {
            const text = document.getElementById('text').value.trim();
            document.getElementById('result').style.display = 'none';
            document.getElementById('error').style.display = 'none';
            if (!text) return;

            const resp = await fetch('/translate', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ text })
            });
            const data = await resp.json();

            if (data.success) {
                document.getElementById('result').textContent = data.translatedText;
                document.getElementById('result').style.display = 'block';
            } else {
                document.getElementById('error').textContent = data.error;
                document.getElementById('error').style.display = 'block';
            }
        }
        </script>
    </body>
    </html>
    """

    @app.route("/")
    def index():
        return render_template_string(HTML_TEMPLATE)

    @app.route("/translate", methods=["POST"])
    def translate_route():
        """Flask proxies the call to the Java REST service."""
        body = request.get_json()
        text = body.get("text", "")
        lang = body.get("sourceLang", "English")

        result = translate(text, lang)

        if result["success"]:
            return jsonify({
                "success": True,
                "translatedText": result["data"]["translatedText"],
                "processingTimeMs": result["data"]["processingTimeMs"]
            })
        else:
            return jsonify({"success": False, "error": result["error"]}), 500

    print("Starting Flask server at http://localhost:5000")
    app.run(debug=True, port=5000)


if __name__ == "__main__":
    run_cli()
