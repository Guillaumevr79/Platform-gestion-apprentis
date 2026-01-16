"""Script utile pour afficher la configuration SMTP résolue par l'application.

Usage:
    python3 scripts/print_smtp_config.py

Le mot de passe est masqué par sécurité.
"""
import sys
from pathlib import Path

# Ensure the 'backend' package root is on sys.path so `import app` works when
# running scripts directly from the backend/ folder.
ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from app.utils.mailer import _get_smtp_config


def mask(s: str) -> str:
    if not s:
        return "<empty>"
    if len(s) <= 4:
        return "*" * len(s)
    return s[0:2] + "*" * (len(s) - 4) + s[-2:]


def main():
    cfg = _get_smtp_config()
    print("Resolved SMTP configuration:")
    print(f"  host: {cfg.get('host')}")
    print(f"  port: {cfg.get('port')}")
    print(f"  user: {cfg.get('user') or '<empty>'}")
    print(f"  password: {mask(cfg.get('password') or '')}")
    print(f"  from: {cfg.get('from')}")
    print(f"  use_tls: {cfg.get('use_tls')}")
    print(f"  disabled: {cfg.get('disabled')}")


if __name__ == "__main__":
    main()
