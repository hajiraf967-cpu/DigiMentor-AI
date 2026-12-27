# DigiMentor AI
### Your Personal Digital Marketing Tutor
**Live Application:** https://digimentor-ai.onrender.com
## Project Overview
DigiMentor AI is an AI-powered learning application designed to help beginners understand digital marketing through guided conversations, practical activities, and interactive quizzes.

## Problem Statement
Digital marketing beginners often struggle with unfamiliar terminology, complex explanations, and limited opportunities to practise real-world marketing decisions. DigiMentor AI addresses this challenge through an interactive AI tutor that provides guided learning and practical feedback.

## Target Audience
Students, beginners, and individuals who want to understand digital marketing concepts without requiring prior marketing or technical knowledge.

## Key Features
- **Learn Mode:** Guided explanations, relatable examples, and conversational learning.
- **Practice Mode:** Practical marketing scenarios, learner activities, and AI-generated feedback.
- **Quiz Mode:** Dynamically generated multiple-choice questions with answer explanations.
- **Three Difficulty Levels:** Beginner, Intermediate, and Advanced.
- **Eight Learning Topics:** Digital Marketing Basics, Marketing Fundamentals, SEO, Social Media Marketing, Content Marketing, Email Marketing, Google Ads, and Marketing Analytics.
- **Learning Progress:** Tracks explored topics, practice sessions, quiz attempts, and correct answers.
- **Session Persistence:** Restores active learning conversations after browser refreshes.
- **Learner Profile:** Allows learners to save their name locally.
- **Accessibility and Appearance:** Includes theme, colour, font-size, spacing, and accessibility preferences.

## Technology Stack
- Python 3
- Flask
- HTML5, CSS3, and JavaScript
- Ollama
- Qwen2.5 7B Instruct
- Google Gemini API
- Google Gen AI Python SDK
- Gunicorn for cloud deployment

## AI Integration and Prompt Engineering
DigiMentor AI supports two AI backend configurations.

**Local AI version:** The application communicates with a locally hosted Qwen2.5 7B model through the Ollama HTTP API.

**Cloud AI version:** The deployment backend communicates with Google's Gemini API using the Google Gen AI Python SDK.

Structured system prompts guide the tutor's behaviour according to the selected topic, difficulty level, and learning mode. Separate instructions support conversational learning, practical activities, and quiz evaluation.

## Project Structure
- `app.py` – Local Flask backend using Ollama.
- `app_deploy.py` – Gemini-powered Flask backend for cloud deployment.
- `templates/index.html` – Main application interface.
- `static/app.js` – Frontend interactions, session handling, and progress tracking.
- `static/style.css` – Application styling.
- `requirements.txt` – Python dependencies.
- `.gitignore` – Excludes environment files, virtual environments, and development backups.

## Data Storage
Learning progress, learner preferences, and active sessions are stored in the browser using localStorage. The current version does not use an external database.

## How to Run Locally with Ollama

### Prerequisites
- Python 3
- Ollama installed and running
- Qwen2.5 7B model

### Setup
1. Clone this repository.
2. Open the project folder in a terminal.
3. Create and activate a virtual environment.
4. Install dependencies:

   `pip install -r requirements.txt`

5. Download the AI model:

   `ollama pull qwen2.5:7b`

6. Ensure Ollama is running.
7. Start the local Flask application:

   `python app.py`

8. Open `http://127.0.0.1:5000` in your browser.

## Cloud Deployment Configuration
The Gemini backend is provided in `app_deploy.py`.

To run it locally or deploy it:
1. Obtain a Gemini API key.
2. Set it as the `GEMINI_API_KEY` environment variable. Do not commit API keys or `.env` files to GitHub.
3. Install dependencies using `pip install -r requirements.txt`.
4. Start the application using:

   `gunicorn --timeout 120 app_deploy:app`

The deployment backend provides an `/api/health` endpoint for checking AI connectivity.

## Testing
The application has been manually tested across Learn, Practice, and Quiz modes. Testing includes difficulty selection, topic selection, quiz question generation, correct and incorrect answer evaluation, progress tracking, browser refresh, session restoration, and application navigation. Both local and Gemini backend configurations are being tested.

## Limitations
- The local version requires Ollama and the Qwen2.5 7B model.
- Gemini API usage is subject to Google's availability, quota, and usage limits.
- Response speed depends on the AI service and network connection.
- AI-generated responses may occasionally be repetitive, overly detailed, or inconsistent with the requested format.
- Quiz progress tracking depends on the AI returning the expected result marker.
- Learning progress is stored locally in the browser and is not synchronised across devices.
- The cloud version requires a valid Gemini API key.

## Future Scope
- Improved learning analytics and personalised recommendations.
- More learning topics and additional languages.
- Stronger assessment and feedback mechanisms.
- Optional database integration and learner accounts.
- Further improvements to deployment reliability and response consistency.

## Conclusion
DigiMentor AI demonstrates the practical application of generative AI, prompt engineering, API integration, frontend-backend communication, and user-centred design in digital marketing education.

## Repository
GitHub: https://github.com/hajiraf967-cpu/DigiMentor-AI
