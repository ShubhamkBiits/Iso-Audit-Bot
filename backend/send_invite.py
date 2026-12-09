import argparse
from pathlib import Path
import sys

BASE_DIR = Path(__file__).resolve().parent
if str(BASE_DIR) not in sys.path:
    sys.path.insert(0, str(BASE_DIR))

from dotenv import load_dotenv
from mailer import send_workspace_invite

load_dotenv(BASE_DIR / ".env")


def main() -> int:
    parser = argparse.ArgumentParser(description="Send workspace invite email via Gmail SMTP")
    parser.add_argument("--email", required=True, help="Recipient email address")
    parser.add_argument("--name", required=True, help="Recipient full name")
    parser.add_argument(
        "--role",
        default="auditor",
        choices=["admin", "auditor", "viewer"],
        help="Workspace role (default: auditor)",
    )
    parser.add_argument("--temp-password", required=True, help="Temporary sign-in password")
    parser.add_argument("--org", default="Biits Technologies", help="Organisation name")
    args = parser.parse_args()

    try:
        send_workspace_invite(
            to_email=args.email.strip(),
            member_name=args.name.strip(),
            role=args.role,
            temp_password=args.temp_password,
            organisation=args.org.strip(),
        )
    except Exception as exc:
        print(f"Failed to send invite to {args.email}: {exc}", file=sys.stderr)
        return 1

    print(f"Invite sent to {args.email}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())