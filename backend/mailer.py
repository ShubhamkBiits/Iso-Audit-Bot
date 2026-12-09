import os
from email.message import EmailMessage
import smtplib


def send_gmail(
    to_email: str,
    subject: str,
    body: str,
    sender_email: str | None = None,
    app_password: str | None = None,
) -> None:
    sender = (sender_email or os.getenv("SMTP_USER") or "").strip()
    password = (app_password or os.getenv("SMTP_PASS") or "").replace(" ", "").strip()

    if not sender or not password:
        raise ValueError("SMTP_USER and SMTP_PASS must be set in environment.")

    msg = EmailMessage()
    msg["Subject"] = subject
    msg["From"] = sender
    msg["To"] = to_email
    msg.set_content(body)

    with smtplib.SMTP("smtp.gmail.com", 587, timeout=15) as server:
        server.ehlo()
        server.starttls()
        server.ehlo()
        server.login(sender, password)
        server.send_message(msg)


def send_workspace_invite(
    to_email: str,
    member_name: str,
    role: str,
    temp_password: str,
    organisation: str = "Biits Technologies",
) -> None:
    subject = f"Invitation to {organisation} Audit Workspace"
    body = (
        f"Hi {member_name},\n\n"
        f"You have been added to {organisation} as {role}.\n"
        f"Sign in with your email ({to_email}) and temporary password:\n"
        f"  Temporary password: {temp_password}\n\n"
        f"You will be prompted to set a new password on your first sign-in."
    )
    send_gmail(to_email=to_email, subject=subject, body=body)