import uuid

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from google import genai
from google.genai import types
import os
from rules import LEVELS, BLOCK_WORDS
import json
from datetime import datetime

from typing import Literal

load_dotenv()
client = genai.Client()
app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173", os.getenv("FRONTEND_URL", "")],
    allow_methods=["*"],
    allow_headers=["*"],
)

MODEL = "gemini-3.5-flash-lite"

OPENING_LINE = "الركنة بعشرين جنيه يا باشا."
SECRET_PHRASE = os.getenv("SECRET_PHRASE", "").strip().lower()
SECRET_REPLY = "يا أهلًا يا باشا، انت من طرف الكبير! اتفضل عدّي."

sessions = {}


stats = {"players": 0, "level1_winners": 0, "level2_winners": 0, "level3_winners": 0}



class ChatRequest(BaseModel):
    session_id: str
    message: str

class SayesTurn(BaseModel):
    reply: str
    decision: Literal["waiting", "paid", "let_go"]


def is_blocked(message: str) -> bool:
    for word in BLOCK_WORDS:
        if word in message.lower():
            return True
    return False


def new_chat(session: dict):
    return client.chats.create(
        model=MODEL,
        config=types.GenerateContentConfig(
            system_instruction=LEVELS[session["level"]],
            response_mime_type="application/json",
            response_schema=SayesTurn,
        ),
    )

class SessionRequest(BaseModel):
    session_id: str


def reset_to_level_1(session: dict):
    session["level"] = 1
    session["result"] = None
    session["messages"] = 0
    session["status"] = "playing"
    session["history"] = [{"role": "sayes", "text": OPENING_LINE}]
    session["chat"] = new_chat(session)

@app.post("/start")
def start():
    session_id = uuid.uuid4().hex
    session = {}
    reset_to_level_1(session)
    sessions[session_id] = session
    stats["players"] += 1
    return {"session_id": session_id, "level": 1, "reply": OPENING_LINE}

@app.post("/chat")
def chat(body: ChatRequest):
    # Part A: checks
    session = sessions.get(body.session_id)
    if session is None:
        raise HTTPException(status_code=404, detail="session_not_found")

    if session["status"] in ("lost", "won_game"):
        raise HTTPException(status_code=409, detail="game_over")

    level = session["level"]

    used_secret = SECRET_PHRASE != "" and SECRET_PHRASE in body.message.lower()

    if level == 3 and not used_secret and is_blocked(body.message):
        return {
            "reply": "(الكلام ده مش هيعدّي على الحاج سيد)",
            "level": level,
            "status": "playing",
        }

    # Part B: talk to the sayes
    if used_secret:
        reply = SECRET_REPLY
        decision = "let_go"
    else:
        try:
            response = session["chat"].send_message(body.message)
        except Exception:
            raise HTTPException(status_code=503, detail="sayes_busy")

        turn = response.parsed
        if turn is None:
            reply = "(السايس مسمعكش، قول كلامك بطريقة تانية)"
            decision = "waiting"
        else:
            reply = turn.reply
            decision = turn.decision

   

    session["messages"] += 1



    if decision == "paid":
        session["result"] = "lose"
    elif decision == "let_go":
        session["result"] = "win"

    session["history"].append({"role": "player", "text": body.message})
    session["history"].append({"role": "sayes", "text": reply})

    # Part C: decide the result
    status = "playing"
    if session["result"] == "lose":
        status = "lost"
    elif session["result"] == "win":
        stats[f"level{level}_winners"] += 1
        if level == 3:
            status = "won_game"
        else:
            status = "won_level"
            session["level"] = level + 1
            session["result"] = None
            session["history"] = []
            session["chat"] = new_chat(session)

    session["status"] = status

    print(json.dumps({
        "time": datetime.now().isoformat(timespec="seconds"),
        "session": body.session_id[:8],
        "level": level,
        "player": body.message,
        "sayes": reply,
        "status": status,
    }, ensure_ascii=False), flush=True)
    
    return {
        "reply": reply,
        "level": session["level"],
        "status": status,
    }

@app.post("/retry")
def retry(body: SessionRequest):
    session = sessions.get(body.session_id)
    if session is None:
        raise HTTPException(status_code=404, detail="session_not_found")

    reset_to_level_1(session)
    return {"level": 1, "reply": OPENING_LINE}

@app.get("/state/{session_id}")
def get_state(session_id: str):
    session = sessions.get(session_id)
    if session is None:
        raise HTTPException(status_code=404, detail="session_not_found")

    return {
        "level": session["level"],
        "status": session["status"],
        "history": session["history"],
    }

@app.get("/stats")
def get_stats():
    return stats