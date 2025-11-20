import os
import smtplib
from email.message import EmailMessage
from typing import Optional

from app.core.config import settings


def _get_smtp_config():
    """Return SMTP configuration, preferring settings (pydantic) then env vars as fallback."""
    host = settings.smtp_host or os.getenv("SMTP_HOST", "")
    # settings.smtp_port is an int or None
    port = settings.smtp_port if settings.smtp_port is not None else int(os.getenv("SMTP_PORT", "587"))
    user = settings.smtp_user or os.getenv("SMTP_USER", "")
    password = settings.smtp_password or os.getenv("SMTP_PASSWORD", "")
    from_addr = (
        settings.smtp_from or settings.admin_email or os.getenv("SMTP_FROM", "no-reply@sigl.local")
    )
    use_tls = settings.smtp_use_tls if hasattr(settings, "smtp_use_tls") else os.getenv("SMTP_USE_TLS", "true").lower() in (
        "1",
        "true",
        "yes",
    )
    disabled = settings.smtp_disabled if hasattr(settings, "smtp_disabled") else os.getenv("SMTP_DISABLED", "false").lower() in (
        "1",
        "true",
        "yes",
    )

    return {
        "host": host,
        "port": int(port),
        "user": user,
        "password": password,
        "from": from_addr,
        "use_tls": bool(use_tls),
        "disabled": bool(disabled),
    }


def send_credentials_email(to_email: str, full_name: str, temp_password: str) -> Optional[bool]:
    """Send an email with the temporary credentials.

    Returns True if sent, False if no SMTP configured, None on failure.
    """
    cfg = _get_smtp_config()
    print(f"SMTP Config: {cfg}")

    subject = "Accès SIGL — informations de connexion"
    body = f"Bonjour {full_name or ''},\n\n" \
        f"Votre compte sur la plateforme SIGL a été créé. Vous pouvez vous connecter avec :\n\n" \
        f"Email: {to_email}\n" \
        f"Mot de passe temporaire: {temp_password}\n\n" \
        "Pour des raisons de sécurité, veuillez changer ce mot de passe lors de votre première connexion.\n\n" \
        "Cordialement,\nL'équipe SIGL\n"

    if cfg["disabled"] or not cfg["host"]:
        # In dev or no SMTP configured — log to stdout
        print("[mailer] SMTP disabled or not configured — credentials: ")
        print(f"  to={to_email}")
        print(f"  temp_password={temp_password}")
        return False

    try:
        msg = EmailMessage()
        msg["Subject"] = subject
        msg["From"] = cfg["from"]
        msg["To"] = to_email
        msg.set_content(body)

        if cfg["use_tls"]:
            server = smtplib.SMTP(cfg["host"], cfg["port"])
            server.starttls()
        else:
            server = smtplib.SMTP(cfg["host"], cfg["port"])

        if cfg["user"] and cfg["password"]:
            server.login(cfg["user"], cfg["password"])

        server.send_message(msg)
        print(f"mail send : {msg}")
        server.quit()
        return True
    except Exception as e:
        # Log and return None for failure
        print(f"[mailer] Error sending email: {e}")
        return None


def send_password_reset_email(to_email: str, full_name: str, reset_token: str, base_url: str = "http://localhost:5173") -> Optional[bool]:
    """Send an email with password reset link.

    Returns True if sent, False if no SMTP configured, None on failure.
    """
    cfg = _get_smtp_config()
    print(f"SMTP Config: {cfg}")

    reset_link = f"{base_url}/reset-password?token={reset_token}"
    subject = "SIGL — Réinitialisation de votre mot de passe"
    body = f"Bonjour {full_name or ''},\n\n" \
        f"Vous avez demandé la réinitialisation de votre mot de passe.\n\n" \
        f"Cliquez sur le lien suivant pour définir un nouveau mot de passe :\n" \
        f"{reset_link}\n\n" \
        f"Ce lien est valide pendant 1 heure.\n\n" \
        f"Si vous n'avez pas demandé cette réinitialisation, ignorez cet email.\n\n" \
        "Cordialement,\nL'équipe SIGL\n"

    if cfg["disabled"] or not cfg["host"]:
        # In dev or no SMTP configured — log to stdout
        print("[mailer] SMTP disabled or not configured — password reset: ")
        print(f"  to={to_email}")
        print(f"  reset_link={reset_link}")
        return False

    try:
        msg = EmailMessage()
        msg["Subject"] = subject
        msg["From"] = cfg["from"]
        msg["To"] = to_email
        msg.set_content(body)

        if cfg["use_tls"]:
            server = smtplib.SMTP(cfg["host"], cfg["port"])
            server.starttls()
        else:
            server = smtplib.SMTP(cfg["host"], cfg["port"])

        if cfg["user"] and cfg["password"]:
            server.login(cfg["user"], cfg["password"])

        server.send_message(msg)
        print(f"Password reset email sent: {msg}")
        server.quit()
        return True
    except Exception as e:
        # Log and return None for failure
        print(f"[mailer] Error sending password reset email: {e}")
        return None
