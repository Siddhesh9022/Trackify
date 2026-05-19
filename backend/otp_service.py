import json
import secrets
import smtplib
import hashlib
from email.mime.text import MIMEText
from datetime import datetime, timedelta

from sqlalchemy.orm import Session

from config import FROM_EMAIL, SMTP_HOST, SMTP_PASSWORD, SMTP_PORT, SMTP_USERNAME
from database import OTPCode

OTP_EXPIRY_MINUTES = 10
MAX_ATTEMPTS = 5

PURPOSE_SIGNUP = "signup"
PURPOSE_LOGIN = "login"
PURPOSE_RESET = "reset_password"


def _hash_code(code: str) -> str:
    return hashlib.sha256(code.encode()).hexdigest()


def _generate_code() -> str:
    return f"{secrets.randbelow(1000000):06d}"


def _generate_token() -> str:
    return secrets.token_urlsafe(32)


def send_otp_email(email: str, code: str, purpose: str) -> None:
    subject_map = {
        PURPOSE_SIGNUP: "Complete your Trackify sign-up",
        PURPOSE_LOGIN: "Trackify login verification code",
        PURPOSE_RESET: "Reset your Trackify password",
    }
    subject = subject_map.get(purpose, "Your Trackify verification code")

    body = (
        f"Hello,\n\n"
        f"Your one-time verification code is: {code}\n"
        f"This code will expire in {OTP_EXPIRY_MINUTES} minutes."
        "\n\nIf you did not request this code, you can ignore this email.\n\n"
        "Thanks,\nTrackify"
    )

    message = MIMEText(body)
    message["Subject"] = subject
    message["From"] = FROM_EMAIL
    message["To"] = email

    with smtplib.SMTP(SMTP_HOST, SMTP_PORT) as server:
        server.starttls()
        server.login(SMTP_USERNAME, SMTP_PASSWORD)
        server.sendmail(FROM_EMAIL, [email], message.as_string())


def create_otp(
    db: Session,
    *,
    email: str,
    purpose: str,
    payload: dict | None = None,
    user_id: int | None = None,
) -> str:
    code = _generate_code()
    token = _generate_token()

    otp_entry = OTPCode(
        token=token[:64],
        email=email,
        purpose=purpose,
        code=_hash_code(code),
        expires_at=datetime.utcnow() + timedelta(minutes=OTP_EXPIRY_MINUTES),
        payload=json.dumps(payload or {}),
        user_id=user_id,
    )

    db.add(otp_entry)
    db.commit()

    send_otp_email(email, code, purpose)

    return token[:64]


def verify_otp(
    db: Session,
    *,
    token: str,
    code: str,
    purpose: str,
    consume: bool = True,
) -> OTPCode:
    otp_entry = (
        db.query(OTPCode)
        .filter(OTPCode.token == token, OTPCode.purpose == purpose)
        .first()
    )

    if not otp_entry:
        raise ValueError("Invalid or expired OTP token")

    if otp_entry.consumed:
        raise ValueError("OTP token already used")

    if otp_entry.expires_at < datetime.utcnow():
        raise ValueError("OTP token expired")

    otp_entry.attempts += 1
    if otp_entry.attempts > MAX_ATTEMPTS:
        otp_entry.consumed = True
        db.commit()
        raise ValueError("Too many attempts. OTP has been invalidated.")

    if otp_entry.code != _hash_code(code):
        db.commit()
        raise ValueError("Incorrect OTP code")

    if consume:
        otp_entry.consumed = True
    db.commit()

    return otp_entry


def decode_payload(entry: OTPCode) -> dict:
    if not entry.payload:
        return {}
    try:
        return json.loads(entry.payload)
    except json.JSONDecodeError:
        return {}
