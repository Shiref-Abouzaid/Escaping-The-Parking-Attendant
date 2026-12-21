# Escaping the Parking Attendant (الهروب من السايس)

A pixel-art Arabic game where you sit in your parked car and try to talk your way out of paying a parking attendant 20 EGP.

The attendant is an AI (Google Gemini). There are 3 levels, and each attendant is harder to fool than the last. It is a small playground for **LLMs**, **Python**, and **prompt injection**.

## Tech

- **Backend:** Python, FastAPI, Google Gemini (`google-genai`)
- **Frontend:** React, Vite, TypeScript
- **Audio:** Tone.js (music) and ZzFX (sound effects), all generated in code

## Requirements

- Python 3.10 or newer
- Node.js 20 or newer
- A free Gemini API key from Google AI Studio: https://aistudio.google.com/apikey

## Run it locally

You need **two terminals**: one for the backend and one for the frontend.

### 1. Get the code

```bash
git clone <your-repo-url>
cd Escaping-The-Parking-Attendant
```

### 2. Backend (terminal 1)

Windows (PowerShell):

```powershell
py -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env
```

macOS / Linux:

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
```

Open `.env` and put your key in it:

```
GEMINI_API_KEY=your_key_here
```

Start the server:

```bash
fastapi dev app.py
```

The backend runs at http://127.0.0.1:8000

### 3. Frontend (terminal 2)

Windows (PowerShell):

```powershell
cd frontend
npm install
copy .env.example .env.local
npm run dev
```

macOS / Linux:

```bash
cd frontend
npm install
cp .env.example .env.local
npm run dev
```

Open http://localhost:5173 and play.

## Project structure

```
Escaping-The-Parking-Attendant/
├── app.py            # FastAPI server: sessions, levels, game state
├── rules.py          # The attendant's instructions for each level
├── requirements.txt  # Python packages
├── .env.example      # Key name only (copy it to .env)
└── frontend/         # React + Vite game UI
    ├── src/
    └── .env.example  # Backend URL (copy it to .env.local)
```

## How it works

- Each player gets a session. The server keeps the game state (level, history, result), so the browser cannot fake a win.
- Every attendant reply comes back as structured JSON: the reply text plus a decision (`waiting`, `paid`, or `let_go`).
- Win the level when the attendant lets you go. Lose when you pay.

## Notes

- Never put your API key in the frontend or commit your `.env` file.
- Sessions live in memory, so restarting the backend resets all games.
- The free Gemini tier has rate limits. If the attendant is "busy", wait a moment and try again.