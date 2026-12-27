# DigiMentor AI
### Your Personal Digital Marketing Tutor

## Project Overview
DigiMentor AI is an AI-powered learning application that helps beginners learn digital marketing through interactive conversations, practical activities, and quizzes.

## Problem Statement
Beginners often find digital marketing difficult because of unfamiliar terms and limited opportunities for practical learning. DigiMentor AI makes learning more accessible through guided explanations and activities.

## Key Features
- Learn Mode: Simple explanations and practical examples.
- Practice Mode: Marketing scenarios, feedback, and suggestions.
- Quiz Mode: Multiple-choice questions and answer explanations.
- Learning Progress: Tracks topics, practice activities, quiz attempts, and correct answers.
- Session Persistence: Preserves learning sessions across browser refreshes.

## Technology Stack
Python, Flask, HTML, CSS, JavaScript, Ollama, and Qwen2.5 7B Instruct.

## AI Integration
The application communicates with a locally hosted Qwen2.5 7B model through the Ollama HTTP API. Prompt engineering guides the AI across Learn, Practice, and Quiz modes.

## Project Structure
- app.py: Flask backend and AI communication.
- templates/index.html: Main application interface.
- static/app.js: Frontend interactions and progress handling.
- static/style.css: Application styling.
- requirements.txt: Python dependencies.

## How to Run
1. Install Python and Ollama.
2. Install dependencies using pip install -r requirements.txt.
3. Download the model using ollama pull qwen2.5:7b.
4. Start Ollama.
5. Activate the virtual environment.
6. Run python app.py.
7. Open http://127.0.0.1:5000 in your browser.

## Testing
Learn, Practice, and Quiz modes were manually tested. Learning progress, activity history, and session persistence across browser refreshes were also tested.

## Limitations
The application requires Ollama and the model to run locally. Response speed depends on computer resources, and AI feedback may occasionally be repetitive.

## Future Scope
Additional topics, improved learning analytics, more personalized assessments, additional languages, and possible deployment.

## Conclusion
DigiMentor AI demonstrates the practical use of generative AI, prompt engineering, API integration, and user-centred design in digital marketing education.
