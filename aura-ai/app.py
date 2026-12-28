from flask import Flask, render_template, request, jsonify
from google import genai
from dotenv import load_dotenv
import os
import time
import random

load_dotenv(dotenv_path=".env", override=True)

app = Flask(__name__)

API_KEY = os.getenv("GEMINI_API_KEY", "").strip()

if not API_KEY:
    raise ValueError("Gemini API key missing!")

client = genai.Client(api_key=API_KEY)

MODEL = "gemini-3.5-flash"

SYSTEM_PROMPT = """
You are Aura AI, a helpful personal AI assistant.

Answer general questions clearly.
Explain difficult topics in simple English.
Help with education, programming and creative ideas.
Be friendly, accurate and informative.
Always respond in English.
Never invent information.
"""

@app.route("/")
def home():
    return render_template("index.html")


@app.route("/chat", methods=["POST"])
def chat():

    data = request.get_json(silent=True) or {}
    messages = data.get("history", [])

    if not isinstance(messages, list) or not messages:
        return jsonify({"reply": "Please enter a question."}), 400

    contents = []

    for item in messages[-20:]:

        if not isinstance(item, dict):
            continue

        role = item.get("role")
        message = item.get("text")

        if role not in ["user", "model"]:
            continue

        if not isinstance(message, str) or not message.strip():
            continue

        contents.append({
            "role": role,
            "parts": [{"text": message.strip()[:5000]}]
        })

    if not contents or contents[-1]["role"] != "user":
        return jsonify({"reply": "Please enter a valid question."}), 400

    for attempt in range(3):

        try:

            response = client.models.generate_content(
                model=MODEL,
                contents=contents,
                config={
                    "system_instruction": SYSTEM_PROMPT,
                    "temperature": 0.7,
                    "max_output_tokens": 2048
                }
            )

            if response.text:
                return jsonify({"reply": response.text})

            return jsonify({
                "reply": "I couldn't generate an answer. Please try again."
            }), 502

        except Exception as error:

            error_text = str(error)

            print("Aura AI error:", type(error).__name__, error_text)

            if any(code in error_text for code in ["503", "500", "502", "504", "429"]):

                if attempt < 2:
                    delay = (2 ** attempt) + random.uniform(0, 1)
                    print(f"Retrying in {delay:.1f} seconds...")
                    time.sleep(delay)
                    continue

                return jsonify({
                    "reply": "Gemini is temporarily busy. Please try again in a little while."
                }), 503

            return jsonify({
                "reply": "AI connection error. Please check the server terminal."
            }), 500


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=8080, debug=False)