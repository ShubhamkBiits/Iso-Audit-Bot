import os
from pathlib import Path
import sys

BASE_DIR = Path(__file__).resolve().parent
if str(BASE_DIR) not in sys.path:
    sys.path.insert(0, str(BASE_DIR))

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, EmailStr

from mailer import send_workspace_invite

load_dotenv(BASE_DIR / ".env")

app = FastAPI(title="ISO Audit Mailer")

allowed_origins = [
    origin.strip()
    for origin in os.getenv(
        "CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173"
    ).split(",")
    if origin.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class InviteRequest(BaseModel):
    name: str
    email: EmailStr
    role: str
    tempPassword: str
    organisation: str = "Biits Technologies"


@app.post("/api/invites")
def create_invite(payload: InviteRequest):
    try:
        send_workspace_invite(
            to_email=str(payload.email),
            member_name=payload.name.strip(),
            role=payload.role,
            temp_password=payload.tempPassword,
            organisation=payload.organisation.strip(),
        )
        return {"ok": True, "sentTo": str(payload.email)}
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc