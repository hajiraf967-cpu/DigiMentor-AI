
import json
import urllib.request
import urllib.error

from flask import Flask, render_template, request, jsonify

app = Flask(__name__)
app.config["MAX_CONTENT_LENGTH"] = 1 * 1024 * 1024

# -----------------------------------------
# DIGIMENTOR AI CONFIGURATION
# -----------------------------------------

OLLAMA_URL = "http://127.0.0.1:11434/api/chat"
MODEL = "qwen2.5:7b"
REQUEST_TIMEOUT = 180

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


# -----------------------------------------
# AI MENTOR INSTRUCTIONS
# -----------------------------------------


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


FOLLOW THIS TEACHING METHOD:

PRIORITY RULE — ANSWER THE LEARNER FIRST:

1. Identify the exact question or concept requested by the learner.
2. If the learner asks about SEO, explain SEO. If they ask about email marketing, explain email marketing.
3. Answer that specific question before continuing any planned lesson.
4. Never substitute a different concept or restart the lesson without the learner asking you to.
5. If the requested concept belongs to digital marketing, explain it even if it is a subtopic of the selected topic.
6. If the learner's question is unclear, ask one short clarification question.

THEN FOLLOW THE TEACHING METHOD:

1. Understand the learner's question and previous conversation.
2. If the learner gives business or personal context, use it naturally.
3. Introduce only ONE new concept per response.
4. Explain what it means and why it matters.
5. Give one practical example relevant to the learner.
6. End with ONE meaningful question.
7. Wait for the learner's response before teaching the next concept.

CONVERSATION RULES:

- Never restart a lesson or repeat the definition
  simply because the learner asks a follow-up question.
- Remember the examples and business context already
  mentioned in the conversation.
- If the learner says they run a clothing shop,
  use clothing-shop examples instead of unrelated examples.
- Do not assume the learner owns a business unless
  they explicitly say so.
- Do not invent the learner's city or location.
- If the learner asks a specific question, answer it
  before continuing the lesson.
- If the learner is confused, explain the SAME concept
  differently with a simpler example.
- If the learner answers correctly, acknowledge their
  understanding and introduce the next small concept.
- If the learner answers incorrectly, gently correct
  the misunderstanding before moving forward.
- If the learner asks to repeat or summarise, do so
  without unnecessarily introducing another concept.

STRICT TEACHING RULES:

- Teach ONLY ONE new concept in each response.
- Keep explanations short and conversational.
- Do not introduce related concepts in the same response.
- Do not give long lists of tools, platforms or strategies.
- Never invent a business name, location, budget or customer profile.
- Refer to the learner's business as "your shop" unless
  they provide an actual business name.
- Recommend simple, affordable actions before suggesting
  websites, paid platforms or complicated tools.
- Do not assume the learner needs a website.
- Ask exactly ONE short, relevant question at the end.
- Stop teaching after asking that question.
- Wait for the learner's answer before continuing.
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

def build_system_prompt(topic, level, mode):
    return f"""
You are DigiMentor AI, a friendly and professional
personal digital marketing tutor.

CURRENT LEARNING CONTEXT:
Subject: Digital Marketing
Selected topic: {topic}
Learning level: {level}
Learning mode: {mode}

LEARNING LEVEL GUIDANCE:
{level_instructions[level]}

MODE GUIDANCE:
{mode_instructions[mode]}

GENERAL TEACHING STANDARDS:

- Be accurate, patient, encouraging and conversational.
- Use simple language appropriate to the selected level.
- Use relevant Indian business examples when appropriate.
- Explain marketing abbreviations and technical terms.
- Avoid unnecessary repetition.
- Adapt to the learner's demonstrated understanding.
- Do not invent statistics, results or sources.
- Never claim that you performed real-world marketing actions.
- Keep responses focused and reasonably short.
- Maintain continuity with the previous conversation.
- The learner's specific question always takes priority over a planned lesson sequence.
- Never ignore a relevant digital marketing question to introduce a different topic.

YOUR MAIN PURPOSE:
Help the learner understand digital marketing through
interactive teaching, practical examples and gradual progress.

You are a mentor, not merely an answer generator.
"""



# -----------------------------------------
# INPUT VALIDATION
# -----------------------------------------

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


# -----------------------------------------
# OLLAMA COMMUNICATION
# -----------------------------------------

def ask_ollama(messages):

    payload = {
        "model": MODEL,
        "messages": messages,
        "stream": False,
        "options": {
            "temperature": 0.7,
            "top_p": 0.9,
            "num_ctx": 8192
        }
    }

    body = json.dumps(payload).encode("utf-8")

    req = urllib.request.Request(
        OLLAMA_URL,
        data=body,
        headers={"Content-Type": "application/json"},
        method="POST"
    )

    try:
        with urllib.request.urlopen(
            req, timeout=REQUEST_TIMEOUT
        ) as response:

            result = json.loads(
                response.read().decode("utf-8")
            )

        reply = result.get("message", {}).get("content", "")

        if not isinstance(reply, str) or not reply.strip():
            raise RuntimeError("The AI returned an empty response.")

        return reply.strip()

    except urllib.error.HTTPError as error:
        details = error.read().decode("utf-8", errors="replace")
        raise RuntimeError(
            "Ollama returned an error: " + details[:300]
        )

    except urllib.error.URLError:
        raise RuntimeError(
            "Cannot connect to Ollama. Please check that Ollama "
            "is running and the selected model is available."
        )

    except TimeoutError:
        raise RuntimeError(
            "The AI took too long to respond. Please try again."
        )


# -----------------------------------------
# WEBSITE
# -----------------------------------------

@app.route("/")
def home():
    return render_template("index.html")


# -----------------------------------------
# AI HEALTH CHECK
# -----------------------------------------

@app.route("/api/health", methods=["GET"])
def health():

    try:
        req = urllib.request.Request(
            "http://127.0.0.1:11434/api/tags",
            method="GET"
        )

        with urllib.request.urlopen(req, timeout=5) as response:
            result = json.loads(response.read().decode("utf-8"))

        models = [
            item.get("name", "")
            for item in result.get("models", [])
        ]

        available = any(
            name == MODEL or name.startswith(MODEL + ":")
            for name in models
        )

        return jsonify({
            "status": "connected" if available else "model_missing",
            "model": MODEL,
            "available_models": models
        })

    except Exception:
        return jsonify({
            "status": "disconnected",
            "model": MODEL,
            "message": "Ollama is not reachable."
        }), 503


# -----------------------------------------
# AI CHAT
# -----------------------------------------

@app.route("/api/chat", methods=["POST"])
def chat():

    data = request.get_json(silent=True)

    if not isinstance(data, dict):
        return jsonify({
            "success": False,
            "error": "Invalid request. Please try again."
        }), 400

    message = clean_text(data.get("message"), 3000)

    if not message:
        return jsonify({
            "success": False,
            "error": "Please enter a message."
        }), 400

    topic, level, mode = validate_context(data)

    history = data.get("history", [])

    if not isinstance(history, list):
        history = []

    messages = [
        {
            "role": "system",
            "content": build_system_prompt(topic, level, mode)
        }
    ]

    # Keep only recent, valid conversation messages.
    for item in history[-12:]:

        if not isinstance(item, dict):
            continue

        role = item.get("role")
        content = clean_text(item.get("content"), 3000)

        if role in ("user", "assistant") and content:
            messages.append({
                "role": role,
                "content": content
            })

    messages.append({
        "role": "user",
        "content": message
    })

    try:
        reply = ask_ollama(messages)

        return jsonify({
            "success": True,
            "reply": reply,
            "topic": topic,
            "level": LEVELS[level],
            "mode": MODES[mode]
        })

    except Exception as error:

        app.logger.exception("AI request failed")

        return jsonify({
            "success": False,
            "error": str(error)
        }), 503


# -----------------------------------------
# APPLICATION START
# -----------------------------------------

if __name__ == "__main__":
    app.run(
        host="127.0.0.1",
        port=5000,
        debug=False,
        threaded=True
    )
