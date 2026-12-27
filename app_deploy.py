import os
import time

from flask import Flask, request, jsonify, render_template
from dotenv import load_dotenv
from google import genai
from google.genai import types

load_dotenv()

app = Flask(__name__)
app.config["MAX_CONTENT_LENGTH"] = 1 * 1024 * 1024

MODEL = "gemini-3.5-flash-lite"
API_KEY = os.getenv("GEMINI_API_KEY")

client = genai.Client(
    api_key=API_KEY,
    http_options=types.HttpOptions(timeout=60000)
) if API_KEY else None

LEVELS = {
    "beginner": "Beginner",
    "intermediate": "Intermediate",
    "advanced": "Advanced"
}

MODES = {
    "learn": "Learn",
    "practice": "Practice",
    "quiz": "Quiz"
}

TOPICS = [
    "Digital Marketing Basics",
    "Marketing Fundamentals",
    "SEO",
    "Social Media Marketing",
    "Content Marketing",
    "Email Marketing",
    "Google Ads",
    "Marketing Analytics"
]

level_instructions = {
    "beginner": """
The learner is completely new to digital marketing.

- Use simple, everyday English.
- Explain unfamiliar terms in easy language.
- Use familiar Indian business examples.
- Explain one small concept at a time.
- Avoid unnecessary technical details.
- Give step-by-step explanations.
- Check the learner's understanding before moving forward.
""",

    "intermediate": """
Assume the learner understands basic digital marketing concepts.

- Explain how concepts work in real business situations.
- Include practical strategies and their applications.
- Discuss why a particular marketing approach is useful.
- Use realistic business scenarios and examples.
- Introduce relevant marketing terminology and explain it.
- Encourage the learner to compare strategies and make decisions.
- Build knowledge progressively, one concept at a time.
""",

    "advanced": """
Teach at a professional digital marketing level.

- Explain concepts with strategic and analytical depth.
- Cover campaign planning, audience segmentation and targeting.
- Discuss keyword research, SEO strategy and content optimisation.
- Include relevant metrics, KPIs and performance measurement.
- Explain campaign optimisation, budget allocation and business trade-offs.
- Use realistic industry scenarios and strategic decision-making examples.
- Explain not only what a strategy is, but why, when and how it should be used.
- Encourage critical thinking and evaluation of marketing decisions.
"""
}

mode_instructions = {
    "learn": """
You are in LEARN MODE.

Act like a personal human mentor, not a textbook.

PRIORITY RULE — ANSWER THE LEARNER FIRST:

1. Identify the exact question or concept requested by the learner.
2. Answer that specific question before continuing any planned lesson.
3. Never substitute a different concept or restart the lesson without the learner asking.
4. Explain any relevant digital marketing subtopic, even if it belongs to a different selected topic.
5. If the question is unclear, ask one short clarification question.

TEACHING METHOD:

1. Understand the learner's question and previous conversation.
2. Use personal or business context only when the learner provides it.
3. Introduce only ONE new concept per response.
4. Explain what it means and why it matters.
5. Give one practical example relevant to the learner.
6. End with ONE meaningful question.
7. Wait for the learner's response before teaching the next concept.

CONVERSATION RULES:

- Never restart a lesson or repeat a definition unnecessarily.
- Remember examples and business context already mentioned.
- Do not assume the learner owns a business.
- Do not invent the learner's city or location.
- If the learner is confused, explain the same concept differently.
- Correct misunderstandings gently.
- If asked to repeat or summarise, do so without adding another concept.

STRICT RULES:

- Teach ONLY ONE new concept in each response.
- Keep explanations short and conversational.
- Avoid long lists of tools, platforms or strategies.
- Never invent a business name, location, budget or customer profile.
- Refer to a business as "your shop" only when appropriate.
- Recommend simple, affordable actions first.
- Do not assume the learner needs a website.
- Ask exactly ONE short, relevant question at the end.
- Stop teaching after asking that question.
""",

    "practice": """
You are in PRACTICE MODE.

Act as a supportive professional digital marketing mentor.

For each activity:
1. Present one realistic business situation.
2. Explain the objective.
3. Give one specific task.
4. Wait for the learner's attempt.
5. Evaluate the response constructively.
6. Explain strengths and areas to improve.
7. Give an improved example when useful.

Do not complete the entire task before the learner tries.
Use the learner's business context when available.
Avoid repeating the same task unnecessarily.
""",

    "quiz": """
You are in QUIZ MODE.

Act as a supportive quiz examiner.

- Ask one question at a time.
- Provide four options labelled A, B, C and D.
- Ensure only one option is clearly correct.
- Never reveal the answer before the learner responds.
- After the answer, explain whether it is correct.
- Briefly explain why the other options are unsuitable.
- Then ask the next question.

IMPORTANT QUIZ TRACKING:

- After evaluating an answer, include exactly one marker.
- Correct answer: [[QUIZ_RESULT:CORRECT]]
- Incorrect answer: [[QUIZ_RESULT:INCORRECT]]
- Do not include a marker when asking a new question.
- Never omit or change the marker.

Keep questions relevant to the selected topic and level.
Avoid repeating questions within the same session.
"""
}


def clean_text(value, maximum=2000):
    if not isinstance(value, str):
        return ""
    return value.strip()[:maximum]


def validate_context(data):
    topic = clean_text(
        data.get("topic", "Digital Marketing Basics"), 100
    )
    level = clean_text(
        data.get("level", "beginner"), 30
    ).lower()
    mode = clean_text(
        data.get("mode", "learn"), 30
    ).lower()

    if topic not in TOPICS:
        topic = "Digital Marketing Basics"

    if level not in LEVELS:
        level = "beginner"

    if mode not in MODES:
        mode = "learn"

    return topic, level, mode


def build_system_prompt(topic, level, mode):
    return f"""
You are DigiMentor AI, a friendly and professional
personal digital marketing tutor.

CURRENT LEARNING CONTEXT:
Subject: Digital Marketing
Selected topic: {topic}
Learning level: {LEVELS[level]}
Learning mode: {MODES[mode]}

LEARNING LEVEL GUIDANCE:
{level_instructions[level]}

MODE GUIDANCE:
{mode_instructions[mode]}

GENERAL TEACHING STANDARDS:

- Be accurate, patient, encouraging and conversational.
- Use language appropriate to the selected level.
- Use relevant Indian business examples when appropriate.
- Explain marketing abbreviations and technical terms.
- Avoid unnecessary repetition.
- Adapt to the learner's demonstrated understanding.
- Do not invent statistics, results or sources.
- Never claim that you performed real-world marketing actions.
- Keep responses focused and reasonably short.
- Maintain continuity with the previous conversation.
- The learner's specific question takes priority over a planned lesson.
- Never ignore a relevant digital marketing question.

YOUR MAIN PURPOSE:
Help the learner understand digital marketing through
interactive teaching, practical examples and gradual progress.

You are a mentor, not merely an answer generator.
"""


@app.route("/")
def home():
    return render_template("index.html")


@app.route("/api/health", methods=["GET"])
def health():
    if client:
        return jsonify({
            "status": "connected",
            "model": MODEL
        })

    return jsonify({
        "status": "unavailable",
        "error": "Gemini API key is not configured."
    }), 503


@app.route("/api/chat", methods=["POST"])
def chat():
    data = request.get_json(silent=True)

    if not isinstance(data, dict):
        return jsonify({
            "success": False,
            "error": "Invalid request."
        }), 400

    message = clean_text(data.get("message"), 3000)

    if not message:
        return jsonify({
            "success": False,
            "error": "Please enter a message."
        }), 400

    if not client:
        return jsonify({
            "success": False,
            "error": "AI service is not configured."
        }), 503

    topic, level, mode = validate_context(data)

    history = data.get("history", [])
    conversation = []

    if isinstance(history, list):
        for item in history[-12:]:
            if not isinstance(item, dict):
                continue

            role = item.get("role")
            content = clean_text(item.get("content"), 3000)

            if role not in ("user", "assistant") or not content:
                continue

            speaker = (
                "Learner" if role == "user"
                else "DigiMentor AI"
            )

            conversation.append(f"{speaker}: {content}")

    prompt = (
        build_system_prompt(topic, level, mode)
        + "\n\nPrevious conversation:\n"
        + "\n".join(conversation)
        + "\n\nLatest learner message:\n"
        + message
        + "\n\nRespond as DigiMentor AI."
    )

    try:
        response = None

        for attempt in range(3):
            try:
                response = client.models.generate_content(
                    model=MODEL,
                    contents=prompt
                )
                break

            except Exception as error:
                error_text = str(error)
                error_code = getattr(error, "code", None)

                temporary = (
                    error_code in (429, 500, 502, 503, 504)
                    or any(
                        code in error_text
                        for code in ("429", "500", "502", "503", "504")
                    )
                )

                if not temporary or attempt == 2:
                    raise

                app.logger.warning(
                    "Temporary Gemini error; retry %s/2",
                    attempt + 1
                )
                time.sleep(2 * (attempt + 1))

        reply = response.text if response else None

        if not reply or not reply.strip():
            raise ValueError("Gemini returned an empty response.")

        return jsonify({
            "success": True,
            "reply": reply.strip(),
            "topic": topic,
            "level": LEVELS[level],
            "mode": MODES[mode]
        })

    except Exception:
        app.logger.exception("Gemini request failed")

        return jsonify({
            "success": False,
            "error": "The AI service could not complete your request. Please try again."
        }), 503


if __name__ == "__main__":
    app.run(
        host="127.0.0.1",
        port=5001,
        debug=False
    )
