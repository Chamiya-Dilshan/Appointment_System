"""
Notification Service
Handles automated asynchronous dispatch of confirmation emails (SMTP) and SMS notifications
for appointment booking, confirmation, and cancellation.
"""
from __future__ import annotations

import datetime
import email.utils
import html
import json
import logging
import os
import smtplib
import threading
import urllib.error
import urllib.parse
import urllib.request
from email.header import Header
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
from pathlib import Path
from typing import Any

from dotenv import load_dotenv

ENV_PATH = Path(__file__).resolve().parent.parent.parent / ".env"

logger = logging.getLogger("notification_service")
logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(name)s: %(message)s")

import re


def mask_phone(phone: str) -> str:
    """Mask phone number keeping leading and trailing digits, e.g. 077****567."""
    clean = re.sub(r"[^\d+]", "",(phone))
    if len(clean) > 6:
        return clean[:3] + "****" + clean[-3:]
    return clean[:2] + "****"


def mask_email(email_str: str) -> str:
    """Mask email username, e.g. d****n@example.com."""
    if "@" not in email_str:
        return email_str
    user, domain = email_str.split("@", 1)
    if len(user) <= 2:
        masked_user = user[0] + "*"
    else:
        masked_user = user[0] + "****" + user[-1]
    return f"{masked_user}@{domain}"


def _sanitize_log_entry(entry: str) -> str:
    """Mask PII (NIC, phone, email) before writing to persistent logs."""
    # Mask NIC occurrences (e.g. 199512345678 or 123456789V)
    sanitized = re.sub(
        r"(NIC(?:/Passport)?\s*\(?)([0-9]{9}[vVxX]|[0-9]{12})(\)?)",
        lambda m: f"{m.group(1)}{m.group(2)[:4]}****{m.group(2)[-2:]}{m.group(3)}",
        entry,
        flags=re.IGNORECASE
    )
    # Mask email addresses in log entries
    sanitized = re.sub(
        r"\b([a-zA-Z0-9_.+-]+)@([a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+)\b",
        lambda m: mask_email(m.group(0)),
        sanitized
    )
    # Mask phone numbers in To: <phone>
    sanitized = re.sub(
        r"(To:\s*)([\+0-9\s\-]{7,16})(\s*(?:\||$|\n))",
        lambda m: f"{m.group(1)}{mask_phone(m.group(2))}{m.group(3)}",
        sanitized
    )
    return sanitized


def _log_notification(entry: str) -> None:
    """Append sanitized notification events to backend/logs/notifications.log."""
    try:
        log_dir = Path(__file__).resolve().parent.parent.parent / "logs"
        log_dir.mkdir(parents=True, exist_ok=True)
        log_file = log_dir / "notifications.log"
        now_str = datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        sanitized_entry = _sanitize_log_entry(entry)
        with open(log_file, "a", encoding="utf-8") as f:
            f.write(f"[{now_str}] {sanitized_entry}\n")
    except Exception:
        pass


def _reload_env() -> None:
    """Helper to ensure the latest .env configuration is loaded into os.environ."""
    if ENV_PATH.exists():
        load_dotenv(dotenv_path=ENV_PATH, override=True)
    else:
        load_dotenv(override=True)


def _get_noreply_address(from_email: str) -> str:
    """Return SMTP_REPLY_TO if configured, otherwise a noreply@<domain> address."""
    reply_to = os.getenv("SMTP_REPLY_TO", "").strip()
    if reply_to:
        return reply_to
    domain = from_email.split("@", 1)[1] if "@" in from_email else "localhost"
    return f"noreply@{domain}"


def is_smtp_configured() -> bool:
    """Check if live SMTP credentials are configured in environment."""
    _reload_env()
    smtp_server = os.getenv("SMTP_SERVER", "").strip()
    smtp_user = os.getenv("SMTP_USER", "").strip()
    smtp_password = os.getenv("SMTP_PASSWORD", "").strip()
    return bool(smtp_server and smtp_user and smtp_password)


def is_sms_configured() -> bool:
    """Check if live SMS gateway credentials are configured in environment."""
    gateway_url = os.getenv("SMS_GATEWAY_URL", "").strip()
    api_key = os.getenv("SMS_API_KEY", "").strip()
    return bool(gateway_url or api_key)


def test_smtp_connection(target_email: str | None = None) -> tuple[bool, str]:
    """
    Synchronously test the SMTP connection and send a test diagnostic email.
    Returns (success: bool, message: str).
    """
    _reload_env()
    smtp_server = os.getenv("SMTP_SERVER", "").strip()
    smtp_port = int(os.getenv("SMTP_PORT", "587"))
    smtp_user = os.getenv("SMTP_USER", "").strip()
    smtp_password = os.getenv("SMTP_PASSWORD", "").strip()
    from_email = os.getenv("SMTP_FROM_EMAIL", smtp_user).strip() or smtp_user
    from_name = os.getenv("SMTP_FROM_NAME", "Ministry Appointment Portal").strip()
    use_tls = os.getenv("SMTP_USE_TLS", "true").lower() in ("true", "1", "yes")

    if not smtp_server or not smtp_user or not smtp_password:
        return False, "SMTP settings incomplete. Please check SMTP_SERVER, SMTP_USER, and SMTP_PASSWORD in backend/.env"

    recipient = target_email.strip() if target_email and "@" in target_email else smtp_user

    try:
        msg = MIMEMultipart("alternative")
        msg["Subject"] = Header("[Test] Ministry Appointment Portal Email Test", "utf-8").encode()
        msg["From"] = f"{from_name} <{from_email}>"
        msg["To"] = recipient
        msg["Reply-To"] = os.getenv("SMTP_REPLY_TO","no-reply@example.com").strip()
        msg["Date"] = email.utils.formatdate(localtime=True)
        msg["Message-ID"] = email.utils.make_msgid(domain="gmail.com" if "gmail" in smtp_server else None)

        body_html = _get_base_email_wrapper(
            header_title="System Verification",
            header_bg="linear-gradient(135deg, #2563eb 0%, #3b82f6 100%)",
            body_content=f"""
                <div class="greeting">Email Delivery Confirmed!</div>
                <div class="intro-text">
                    This test email verifies that your SMTP mailer (<strong>{html.escape(smtp_user)}</strong>)
                    is correctly configured and active.
                </div>
                <div class="alert-box alert-success">
                    <strong>Status: Operational</strong><br>
                    Real-time notifications for appointment bookings, confirmations, and cancellations are active.
                </div>
            """
        )
        msg.attach(MIMEText("This is a test notification from Ministry Appointment Portal.", "plain", "utf-8"))
        msg.attach(MIMEText(body_html, "html", "utf-8"))

        if smtp_port == 465:
            with smtplib.SMTP_SSL(smtp_server, smtp_port, timeout=15) as server:
                server.login(smtp_user, smtp_password)
                server.sendmail(from_email, [recipient], msg.as_string())
        else:
            with smtplib.SMTP(smtp_server, smtp_port, timeout=15) as server:
                if use_tls:
                    server.starttls()
                server.login(smtp_user, smtp_password)
                server.sendmail(from_email, [recipient], msg.as_string())

        success_msg = f"Test email successfully sent to {recipient}"
        print(f"\n[OK] {success_msg}\n", flush=True)
        return True, success_msg

    except Exception as exc:
        err_msg = f"SMTP Test failed: {exc}"
        print(f"\n[ERROR] {err_msg}\n", flush=True)
        return False, err_msg


# ──────────────────────────────────────────────────────────────────────────────
# Core Asynchronous Dispatchers
# ──────────────────────────────────────────────────────────────────────────────

def send_email_async(
    to_email: str,
    subject: str,
    html_content: str,
    text_content: str | None = None,
) -> None:
    """
    Send an email via SMTP in a separate daemon thread to keep API responses instantaneous.
    Falls back safely to console logging if SMTP settings are not configured.
    """
    if not to_email or "@" not in to_email:
        logger.warning("Skipping email: invalid recipient email address '%s'", to_email)
        return

    def _worker():
        _reload_env()
        smtp_server = os.getenv("SMTP_SERVER", "").strip()
        smtp_port = int(os.getenv("SMTP_PORT", "587"))
        smtp_user = os.getenv("SMTP_USER", "").strip()
        smtp_password = os.getenv("SMTP_PASSWORD", "").strip()
        # IMPORTANT: For Gmail, from_email MUST exactly match the authenticated smtp_user.
        # Any mismatch causes Gmail to spam-flag or reject the message.
        from_email = smtp_user
        from_name = os.getenv("SMTP_FROM_NAME", "Appointment Notification - No Reply").strip()
        use_tls = os.getenv("SMTP_USE_TLS", "true").lower() in ("true", "1", "yes")
        reply_to = os.getenv("SMTP_REPLY_TO", "no-reply@example.com").strip()
        # If SMTP is not configured, simulate by logging to terminal
        if not smtp_server or not smtp_user or not smtp_password:
            sim_msg = (
                f"\n[SIMULATED EMAIL DISPATCH]\n"
                f"  To: {mask_email(to_email)}\n"
                f"  Subject: {subject}\n"
                f"  (To send live emails, configure SMTP_SERVER, SMTP_USER, and SMTP_PASSWORD in .env)\n"
            )
            print(sim_msg, flush=True)
            logger.info(sim_msg)
            return

        try:
            msg = MIMEMultipart("alternative")
            msg["Subject"] = Header(subject, "utf-8").encode()
            # formataddr ensures RFC-5322 compliant From header — critical for spam filters
            msg["From"] = email.utils.formataddr((from_name, from_email))
            msg["To"] = to_email
            msg["Reply-To"] = reply_to
            msg["Date"] = email.utils.formatdate(localtime=True)
            msg["Message-ID"] = email.utils.make_msgid(domain="gmail.com")
            # Anti-spam headers: tell Gmail this is a single transactional email, not bulk
            msg["Precedence"] = "transactional"
            msg["Auto-Submitted"] = "auto-generated"
            msg["X-Auto-Response-Suppress"] = "OOF, AutoReply"
            msg["X-Mailer"] = "AppointmentPortal/1.0"
            msg["X-Priority"] = "3"
            msg["MIME-Version"] = "1.0"

            # IMPORTANT: plain-text part MUST come before HTML part.
            # Emails with only HTML (no text fallback) score higher on spam filters.
            fallback_text = text_content or (
                f"You have received an appointment notification.\n"
                f"Subject: {subject}\n\n"
                f"This is an automated email. Please do not reply.\n"
                f"This mailbox is not monitored.\n\n"
                f"-- Ministry Appointment Portal"
            )
            msg.attach(MIMEText(fallback_text, "plain", "utf-8"))
            msg.attach(MIMEText(html_content, "html", "utf-8"))

            if smtp_port == 465:
                with smtplib.SMTP_SSL(smtp_server, smtp_port, timeout=15) as server:
                    server.ehlo()
                    server.login(smtp_user, smtp_password)
                    server.sendmail(from_email, [to_email], msg.as_string())
            else:
                with smtplib.SMTP(smtp_server, smtp_port, timeout=15) as server:
                    server.ehlo()
                    if use_tls:
                        server.starttls()
                        server.ehlo()
                    server.login(smtp_user, smtp_password)
                    server.sendmail(from_email, [to_email], msg.as_string())

            success_log = f"[EMAIL SENT] To: {mask_email(to_email)} | From: {from_email} | Subject: '{subject}'"
            print(f"\n{success_log}\n", flush=True)
            logger.info(success_log)
            _log_notification(f"[LIVE EMAIL SENT] To: {to_email} | From: {from_email} | Subject: '{subject}'")
        except Exception as exc:
            import traceback
            err_log = f"[EMAIL DISPATCH ERROR] Failed to send to {mask_email(to_email)}: {exc}\n{traceback.format_exc()}"
            print(f"\n{err_log}\n", flush=True)
            logger.error(err_log)
            _log_notification(f"[EMAIL FAILED] To: {to_email} | Error: {exc}")

    thread = threading.Thread(target=_worker, daemon=False)
    thread.start()


def send_sms_async(phone: str, message: str) -> None:
    """
    Send an SMS message via configured SMS Gateway (HTTP API / Webhook) in a background thread.
    Falls back safely to console logging if no SMS Gateway is configured.
    """
    if not phone or not phone.strip():
        logger.warning("Skipping SMS: phone number is empty.")
        return

    # Strip formatting characters (spaces, dashes, parentheses)
    cleaned_phone = re.sub(r"[\s\-()]", "", phone.strip())

    def _worker():
        _reload_env()
        gateway_url = os.getenv("SMS_GATEWAY_URL", "").strip()
        api_key = os.getenv("SMS_API_KEY", "").strip()
        user_id = os.getenv("SMS_USER_ID", "").strip()
        sender_id = os.getenv("SMS_SENDER_ID", "AppointSys").strip()

        # If SMS gateway is not configured, simulate by logging to terminal
        if not gateway_url and not api_key:
            logger.info(
                "[SIMULATED SMS DISPATCH]\n"
                "  To: %s\n"
                "  Message: %s\n"
                "  (To send live SMS, configure SMS_GATEWAY_URL / SMS_API_KEY in .env)",
                mask_phone(cleaned_phone),
                message,
            )
            _log_notification(f"[SIMULATED SMS] To: {cleaned_phone} | Msg: {message}")
            return

        try:
            # Check for Notify.lk or custom JSON / Form POST gateways
            target_url = gateway_url or "https://app.notify.lk/api/v1/send"
            payload = {
                "user_id": user_id,
                "api_key": api_key,
                "sender_id": sender_id,
                "to": cleaned_phone,
                "message": message,
            }
            data_bytes = urllib.parse.urlencode(payload).encode("utf-8")
            req = urllib.request.Request(
                target_url,
                data=data_bytes,
                headers={"Content-Type": "application/x-www-form-urlencoded", "User-Agent": "AppointmentPortal/1.0"},
                method="POST",
            )
            with urllib.request.urlopen(req, timeout=10) as resp:
                status_code = resp.getcode()
                response_text = resp.read().decode("utf-8", errors="ignore")
                logger.info("SMS dispatched to %s (Status %s): %s", mask_phone(cleaned_phone), status_code, response_text[:100])
                _log_notification(f"[LIVE SMS SENT] To: {cleaned_phone} | Status: {status_code}")
        except Exception as exc:
            logger.error("Failed to send SMS to %s: %s", mask_phone(cleaned_phone), exc)
            _log_notification(f"[SMS FAILED] To: {cleaned_phone} | Error: {exc}")

    thread = threading.Thread(target=_worker, daemon=False)
    thread.start()


# ──────────────────────────────────────────────────────────────────────────────
# HTML Email Templates
# ──────────────────────────────────────────────────────────────────────────────

def _get_base_email_wrapper(header_title: str, header_bg: str, body_content: str) -> str:
    """Generate clean, mobile-friendly HTML email template wrapper."""
    return f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>{html.escape(header_title)}</title>
  <style>
    body {{
      margin: 0;
      padding: 0;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
      background-color: #f1f5f9;
      color: #1e293b;
      -webkit-font-smoothing: antialiased;
    }}
    .wrapper {{
      width: 100%;
      background-color: #f1f5f9;
      padding: 30px 15px;
      box-sizing: border-box;
    }}
    .card {{
      max-width: 580px;
      margin: 0 auto;
      background: #ffffff;
      border-radius: 16px;
      overflow: hidden;
      box-shadow: 0 4px 15px rgba(0, 0, 0, 0.05);
      border: 1px solid #e2e8f0;
    }}
    .header {{
      background: {header_bg};
      color: #ffffff;
      padding: 30px 24px;
      text-align: center;
    }}
    .header h1 {{
      margin: 0 0 6px 0;
      font-size: 22px;
      font-weight: 700;
      letter-spacing: -0.5px;
    }}
    .header p {{
      margin: 0;
      font-size: 13px;
      opacity: 0.92;
      letter-spacing: 0.3px;
    }}
    .content {{
      padding: 28px 24px;
    }}
    .greeting {{
      font-size: 16px;
      font-weight: 600;
      color: #0f172a;
      margin-bottom: 12px;
    }}
    .intro-text {{
      font-size: 14px;
      color: #475569;
      line-height: 1.6;
      margin-bottom: 20px;
    }}
    .info-table {{
      width: 100%;
      border-collapse: collapse;
      margin: 20px 0;
      background-color: #f8fafc;
      border-radius: 12px;
      overflow: hidden;
      border: 1px solid #e2e8f0;
    }}
    .info-table tr {{
      border-bottom: 1px solid #e2e8f0;
    }}
    .info-table tr:last-child {{
      border-bottom: none;
    }}
    .info-table td {{
      padding: 12px 16px;
      font-size: 13px;
    }}
    .label {{
      color: #64748b;
      font-weight: 600;
      width: 38%;
      text-transform: uppercase;
      font-size: 11px;
      letter-spacing: 0.5px;
    }}
    .value {{
      color: #0f172a;
      font-weight: 600;
      text-align: right;
    }}
    .badge {{
      display: inline-block;
      padding: 4px 10px;
      border-radius: 6px;
      font-family: monospace;
      font-size: 12px;
      font-weight: 700;
      letter-spacing: 0.5px;
    }}
    .badge-ref {{ background-color: #e0e7ff; color: #4338ca; }}
    .badge-pending {{ background-color: #fef3c7; color: #92400e; }}
    .badge-confirmed {{ background-color: #d1fae5; color: #065f46; }}
    .badge-cancelled {{ background-color: #fee2e2; color: #991b1b; }}
    .alert-box {{
      padding: 14px 16px;
      border-radius: 10px;
      font-size: 13px;
      line-height: 1.5;
      margin-top: 20px;
    }}
    .alert-info {{
      background-color: #eff6ff;
      border-left: 4px solid #3b82f6;
      color: #1e40af;
    }}
    .alert-success {{
      background-color: #ecfdf5;
      border-left: 4px solid #10b981;
      color: #065f46;
    }}
    .alert-danger {{
      background-color: #fef2f2;
      border-left: 4px solid #ef4444;
      color: #991b1b;
    }}
    .footer {{
      background-color: #f8fafc;
      padding: 20px 24px;
      text-align: center;
      border-top: 1px solid #e2e8f0;
      font-size: 12px;
      color: #94a3b8;
    }}
  </style>
</head>
<body>
  <div class="wrapper">
    <div class="card">
      <div class="header">
        <h1>{html.escape(header_title)}</h1>
        <p>Official Ministry Appointment Management Portal</p>
      </div>
      <div class="content">
        {body_content}
      </div>
      <div class="footer">
        <p style="margin: 0 0 4px 0;">This is an automated ministerial dispatch. Please do not reply directly to this email.</p>
        <p style="margin: 0;">&copy; Ministry Appointment Portal. All rights reserved.</p>
      </div>
    </div>
  </div>
</body>
</html>"""


_EMAIL_I18N = {
    "en": {
        "recv_subject": "Appointment Request Received - Ref: {ref}",
        "recv_header": "Appointment Request Received",
        "recv_greeting": "Dear {name},",
        "recv_intro": "Your appointment request has been successfully received and registered in our scheduling portal. Your booking is currently under review by the ministerial office.",
        "recv_next_title": "📌 What happens next?",
        "recv_next_body": "Our secretarial team is reviewing the agenda. You will receive an official SMS and confirmation email once your session is approved. Please retain your Reference Number (<strong>{ref}</strong>) for inquiries.",
        "conf_subject": "Appointment Confirmed - Ref: {ref}",
        "conf_header": "Appointment Confirmed",
        "conf_intro": "Your appointment has been officially confirmed. Please review your scheduled session details below.",
        "canc_subject": "Appointment Cancelled - Ref: {ref}",
        "canc_header": "Appointment Cancelled",
        "canc_intro": "Your scheduled appointment has been cancelled. Details are provided below.",
        "lbl_ref": "Reference No",
        "lbl_status": "Status",
        "lbl_officer": "Officer",
        "lbl_date": "Scheduled Date",
        "lbl_time": "Time Slot",
        "lbl_reason": "Subject / Purpose",
        "lbl_nic": "NIC / Passport",
        "lbl_region": "Region",
        "lbl_canc_reason": "Cancellation Reason",
        "portal": "Ministry Appointment Portal",
    },
    "si": {
        "recv_subject": "හමුවීම් ඉල්ලීම ලැබුණි - යොමු අංකය: {ref}",
        "recv_header": "හමුවීම් ඉල්ලීම ලැබුණි",
        "recv_greeting": "හිතවත් {name},",
        "recv_intro": "ඔබගේ හමුවීම් ඉල්ලීම අපගේ කාලසටහන් ද්වාරයේ සාර්ථකව ලියාපදිංචි කර ඇත. ඔබගේ වෙන්කිරීම දැනට අමාත්‍යාංශ කාර්යාලය මගින් සමාලෝචනය කරමින් පවතී.",
        "recv_next_title": "📌 මීළඟට කුමක් සිදුවේද?",
        "recv_next_body": "අපගේ ලේකම් කාර්යාල කණ්ඩායම මෙය සමාලෝචනය කරමින් සිටී. අනුමත වූ පසු ඔබට නිල කෙටි පණිවිඩයක් (SMS) සහ තහවුරු කිරීමේ විද්‍යුත් තැපෑලක් ලැබෙනු ඇත. විමසීම් සඳහා ඔබගේ යොමු අංකය (<strong>{ref}</strong>) තබා ගන්න.",
        "conf_subject": "හමුවීම තහවුරු කරන ලදී - යොමු අංකය: {ref}",
        "conf_header": "හමුවීම තහවුරු කරන ලදී",
        "conf_intro": "ඔබගේ හමුවීම නිල වශයෙන් තහවුරු කර ඇත. කරුණාකර පහත කාලසටහන් විස්තර පරීක්ෂා කරන්න.",
        "canc_subject": "හමුවීම අවලංගු කරන ලදී - යොමු අංකය: {ref}",
        "canc_header": "හමුවීම අවලංගු කරන ලදී",
        "canc_intro": "ඔබගේ නියමිත හමුවීම අවලංගු කර ඇත. විස්තර පහත දැක්වේ.",
        "lbl_ref": "යොමු අංකය",
        "lbl_status": "තත්ත්වය",
        "lbl_officer": "නිලධාරී",
        "lbl_date": "දිනය",
        "lbl_time": "වේලාව",
        "lbl_reason": "කාරණය / අරමුණ",
        "lbl_nic": "ජා.හැ.පත / විදේශ ගමන් බලපත්‍රය",
        "lbl_region": "ප්‍රදේශය",
        "lbl_canc_reason": "අවලංගු කිරීමට හේතුව",
        "portal": "අමාත්‍යාංශ හමුවීම් ද්වාරය",
    },
    "ta": {
        "recv_subject": "சந்திப்பு கோரிக்கை பெறப்பட்டது - குறிப்பு: {ref}",
        "recv_header": "சந்திப்பு கோரிக்கை பெறப்பட்டது",
        "recv_greeting": "அன்புள்ள {name},",
        "recv_intro": "உங்கள் சந்திப்பு கோரிக்கை எமது இணையதளத்தில் வெற்றிகரமாக பதிவு செய்யப்பட்டுள்ளது. உங்கள் முன்பதிவு தற்போது அமைச்சு அலுவலகத்தால் பரிசீலிக்கப்பட்டு வருகிறது.",
        "recv_next_title": "📌 அடுத்து என்ன நடக்கும்?",
        "recv_next_body": "எமது செயலாளர் குழு இதனை பரிசீலித்து வருகிறது. அனுமதிக்கப்பட்டவுடன் உங்களுக்கு உத்தியோகபூர்வ SMS மற்றும் உறுதிப்படுத்தல் மின்னஞ்சல் கிடைக்கும். விசாரணைகளுக்கு உங்கள் குறிப்பு எண்ணை (<strong>{ref}</strong>) வைத்திருக்கவும்.",
        "conf_subject": "சந்திப்பு உறுதிசெய்யப்பட்டது - குறிப்பு: {ref}",
        "conf_header": "சந்திப்பு உறுதிசெய்யப்பட்டது",
        "conf_intro": "உங்கள் சந்திப்பு உத்தியோகபூர்வமாக உறுதிசெய்யப்பட்டுள்ளது. கீழே உள்ள விவரங்களைப் பார்க்கவும்.",
        "canc_subject": "சந்திப்பு இரத்து செய்யப்பட்டது - குறிப்பு: {ref}",
        "canc_header": "சந்திப்பு இரத்து செய்யப்பட்டது",
        "canc_intro": "உங்கள் திட்டமிடப்பட்ட சந்திப்பு இரத்து செய்யப்பட்டுள்ளது. விவரங்கள் கீழே உள்ளன.",
        "lbl_ref": "குறிப்பு எண்",
        "lbl_status": "நிலை",
        "lbl_officer": "அதிகாரி",
        "lbl_date": "திகதி",
        "lbl_time": "நேரம்",
        "lbl_reason": "காரணம் / நோக்கம்",
        "lbl_nic": "தேசிய அடையாள அட்டை",
        "lbl_region": "பகுதி",
        "lbl_canc_reason": "இரத்து செய்ததற்கான காரணம்",
        "portal": "அமைச்சு சந்திப்பு இணையதளம்",
    },
}


def build_booking_received_email(appt: dict[str, Any]) -> tuple[str, str, str]:
    """Return (subject, html_content, text_content) for a newly registered appointment."""
    lang = _get_lang(appt)
    t = _EMAIL_I18N[lang]
    subject = t["recv_subject"].format(ref=appt.get("refNo", ""))
    name = html.escape(str(appt.get("name", "Valued Citizen")))
    ref_no = html.escape(str(appt.get("refNo", "")))
    officer = html.escape(str(appt.get("officer", "Secretary")))
    date_str = html.escape(str(appt.get("date", "")))
    time_str = html.escape(str(appt.get("time", "")))
    reason = html.escape(str(appt.get("reason", "Consultation")))
    status = html.escape(str(appt.get("status", "Pending")))
    nic = html.escape(str(appt.get("nic", "N/A")))
    district = html.escape(str(appt.get("district", "")))
    province = html.escape(str(appt.get("province", "")))

    body = f"""
      <div class="greeting">{t["recv_greeting"].format(name=name)}</div>
      <div class="intro-text">
        {t["recv_intro"]}
      </div>

      <table class="info-table">
        <tr>
          <td class="label">{t["lbl_ref"]}</td>
          <td class="value"><span class="badge badge-ref">{ref_no}</span></td>
        </tr>
        <tr>
          <td class="label">{t["lbl_status"]}</td>
          <td class="value"><span class="badge badge-pending">{status}</span></td>
        </tr>
        <tr>
          <td class="label">{t["lbl_officer"]}</td>
          <td class="value">{officer}</td>
        </tr>
        <tr>
          <td class="label">{t["lbl_date"]}</td>
          <td class="value">{date_str}</td>
        </tr>
        <tr>
          <td class="label">{t["lbl_time"]}</td>
          <td class="value">{time_str}</td>
        </tr>
        <tr>
          <td class="label">{t["lbl_reason"]}</td>
          <td class="value">{reason}</td>
        </tr>
        <tr>
          <td class="label">{t["lbl_nic"]}</td>
          <td class="value">{nic}</td>
        </tr>
        <tr>
          <td class="label">{t["lbl_region"]}</td>
          <td class="value">{district}, {province}</td>
        </tr>
      </table>

      <div class="alert-box alert-info">
        <strong>{t["recv_next_title"]}</strong><br>
        {t["recv_next_body"].format(ref=ref_no)}
      </div>
    """

    html_email = _get_base_email_wrapper(
      header_title=t["recv_header"],
      header_bg="linear-gradient(135deg, #4338ca 0%, #3b82f6 100%)",
      body_content=body,
    )

    text_email = (
        f"{t['recv_greeting'].format(name=appt.get('name'))}\n\n"
        f"{t['recv_intro']}\n"
        f"{t['lbl_ref']}: {appt.get('refNo')}\n"
        f"{t['lbl_officer']}: {appt.get('officer')}\n"
        f"{t['lbl_date']}: {appt.get('date')} {appt.get('time')}\n"
        f"{t['lbl_reason']}: {appt.get('reason')}\n"
        f"{t['lbl_status']}: {appt.get('status', 'Pending')}\n\n"
        f"{t['portal']}"
    )

    return subject, html_email, text_email


def build_confirmation_email(appt: dict[str, Any]) -> tuple[str, str, str]:
    """Return (subject, html_content, text_content) for an approved/confirmed appointment."""
    lang = _get_lang(appt)
    t = _EMAIL_I18N[lang]
    subject = t["conf_subject"].format(ref=appt.get("refNo", ""))
    name = html.escape(str(appt.get("name", "Valued Citizen")))
    ref_no = html.escape(str(appt.get("refNo", "")))
    officer = html.escape(str(appt.get("officer", "Secretary")))
    date_str = html.escape(str(appt.get("date", "")))
    time_str = html.escape(str(appt.get("time", "")))
    reason = html.escape(str(appt.get("reason", "Consultation")))
    nic = html.escape(str(appt.get("nic", "N/A")))

    body = f"""
      <div class="greeting">{t["recv_greeting"].format(name=name)}</div>
      <div class="intro-text">
        {t["conf_intro"]}
      </div>

      <table class="info-table">
        <tr>
          <td class="label">{t["lbl_ref"]}</td>
          <td class="value"><span class="badge badge-ref">{ref_no}</span></td>
        </tr>
        <tr>
          <td class="label">{t["lbl_status"]}</td>
          <td class="value"><span class="badge badge-confirmed">Confirmed</span></td>
        </tr>
        <tr>
          <td class="label">{t["lbl_officer"]}</td>
          <td class="value">{officer}</td>
        </tr>
        <tr>
          <td class="label">{t["lbl_date"]}</td>
          <td class="value"><strong>{date_str}</strong></td>
        </tr>
        <tr>
          <td class="label">{t["lbl_time"]}</td>
          <td class="value"><strong>{time_str}</strong></td>
        </tr>
        <tr>
          <td class="label">{t["lbl_reason"]}</td>
          <td class="value">{reason}</td>
        </tr>
        <tr>
          <td class="label">{t["lbl_nic"]}</td>
          <td class="value">{nic}</td>
        </tr>
      </table>
    """

    html_email = _get_base_email_wrapper(
      header_title=t["conf_header"],
      header_bg="linear-gradient(135deg, #059669 0%, #10b981 100%)",
      body_content=body,
    )

    text_email = (
        f"{t['recv_greeting'].format(name=appt.get('name'))}\n\n"
        f"{t['conf_intro']}\n"
        f"{t['lbl_ref']}: {appt.get('refNo')}\n"
        f"{t['lbl_officer']}: {appt.get('officer')}\n"
        f"{t['lbl_date']}: {appt.get('date')} {appt.get('time')}\n"
        f"{t['lbl_reason']}: {appt.get('reason')}\n\n"
        f"{t['portal']}"
    )

    return subject, html_email, text_email


def build_cancellation_email(appt: dict[str, Any], remark: str = "") -> tuple[str, str, str]:
    """Return (subject, html_content, text_content) for a cancelled appointment."""
    lang = _get_lang(appt)
    t = _EMAIL_I18N[lang]
    subject = t["canc_subject"].format(ref=appt.get("refNo", ""))
    name = html.escape(str(appt.get("name", "Valued Citizen")))
    ref_no = html.escape(str(appt.get("refNo", "")))
    officer = html.escape(str(appt.get("officer", "Secretary")))
    date_str = html.escape(str(appt.get("date", "")))
    time_str = html.escape(str(appt.get("time", "")))
    cancellation_reason = html.escape(remark or appt.get("cancellationRemark") or "Schedule adjustment")

    body = f"""
      <div class="greeting">{t["recv_greeting"].format(name=name)}</div>
      <div class="intro-text">
        {t["canc_intro"]}
      </div>

      <table class="info-table">
        <tr>
          <td class="label">{t["lbl_ref"]}</td>
          <td class="value"><span class="badge badge-ref">{ref_no}</span></td>
        </tr>
        <tr>
          <td class="label">{t["lbl_status"]}</td>
          <td class="value"><span class="badge badge-cancelled">Cancelled</span></td>
        </tr>
        <tr>
          <td class="label">{t["lbl_officer"]}</td>
          <td class="value">{officer}</td>
        </tr>
        <tr>
          <td class="label">{t["lbl_date"]}</td>
          <td class="value">{date_str} ({time_str})</td>
        </tr>
        <tr>
          <td class="label">{t["lbl_canc_reason"]}</td>
          <td class="value" style="color: #b91c1c;">{cancellation_reason}</td>
        </tr>
      </table>
    """

    html_email = _get_base_email_wrapper(
      header_title=t["canc_header"],
      header_bg="linear-gradient(135deg, #dc2626 0%, #ef4444 100%)",
      body_content=body,
    )

    text_email = (
        f"{t['recv_greeting'].format(name=appt.get('name'))}\n\n"
        f"{t['canc_intro']}\n"
        f"{t['lbl_ref']}: {appt.get('refNo')}\n"
        f"{t['lbl_officer']}: {appt.get('officer')}\n"
        f"{t['lbl_date']}: {appt.get('date')} ({appt.get('time')})\n"
        f"{t['lbl_canc_reason']}: {cancellation_reason}\n\n"
        f"{t['portal']}"
    )

    return subject, html_email, text_email


# ──────────────────────────────────────────────────────────────────────────────
# SMS Message Builders
# ──────────────────────────────────────────────────────────────────────────────

def _get_lang(appt: dict[str, Any]) -> str:
    lang = (appt.get("language") or "en").strip().lower()
    return lang if lang in ("en", "si", "ta") else "en"


def build_booking_received_sms(appt: dict[str, Any]) -> str:
    lang = _get_lang(appt)
    ref = appt.get("refNo", "")
    officer = appt.get("officer", "")
    date = appt.get("date", "")
    time_str = appt.get("time", "")

    if lang == "si":
        return (
            f"හමුවීම් ඉල්ලීම ලැබුණි. යොමු අංකය: {ref}. "
            f"නිලධාරී: {officer}, දිනය: {date} {time_str}. "
            f"තත්ත්වය: සමාලෝචනයට යොමු කර ඇත. - අමාත්‍යාංශ ද්වාරය"
        )
    if lang == "ta":
        return (
            f"சந்திப்பு கோரிக்கை பெறப்பட்டது. குறிப்பு: {ref}. "
            f"அதிகாரி: {officer}, திகதி: {date} {time_str}. "
            f"நிலை: பரிசீலனையில் உள்ளது. - அமைச்சு இணையதளம்"
        )
    return (
        f"Appointment request received. Ref: {ref}. "
        f"Officer: {officer}, Date: {date} {time_str}. "
        f"Status: Pending review. - Ministry Portal"
    )


def build_confirmation_sms(appt: dict[str, Any]) -> str:
    lang = _get_lang(appt)
    ref = appt.get("refNo", "")
    officer = appt.get("officer", "")
    date = appt.get("date", "")
    time_str = appt.get("time", "")
    nic = appt.get("nic", "")

    if lang == "si":
        return (
            f"හමුවීම තහවුරු කරන ලදී. යොමු අංකය: {ref}. "
            f"{officer} සමඟ {date} දින {time_str} ට. "
            f"ජා.හැ.පත ({nic}) රැගෙන මිනිත්තු 10කට පෙර පැමිණෙන්න. - අමාත්‍යාංශ ද්වාරය"
        )
    if lang == "ta":
        return (
            f"சந்திப்பு உறுதிசெய்யப்பட்டது. குறிப்பு: {ref}. "
            f"{officer} உடன் {date} அன்று {time_str} மணிக்கு. "
            f"தேசிய அடையாள அட்டை ({nic}) உடன் 10 நிமிடம் முன்னதாக வரவும். - அமைச்சு இணையதளம்"
        )
    return (
        f"Appointment CONFIRMED. Ref: {ref}. "
        f"With: {officer} on {date} at {time_str}. "
        f"Please bring your NIC/Passport ({nic}) and arrive 10m early. - Ministry Portal"
    )


def build_cancellation_sms(appt: dict[str, Any], remark: str = "") -> str:
    lang = _get_lang(appt)
    ref = appt.get("refNo", "")
    date = appt.get("date", "")
    reason_str = remark or appt.get("cancellationRemark") or (
        "කාලසටහන් වෙනස්වීම" if lang == "si" else ("நேர அட்டவணை மாற்றம்" if lang == "ta" else "Schedule adjustment")
    )

    if lang == "si":
        return (
            f"හමුවීම අවලංගු කරන ලදී. යොමු අංකය: {ref} ({date}). "
            f"හේතුව: {reason_str}. ඔබට ද්වාරය හරහා නව වේලාවක් වෙන්කරවා ගත හැක. - අමාත්‍යාංශ ද්වාරය"
        )
    if lang == "ta":
        return (
            f"சந்திப்பு இரத்து செய்யப்பட்டது. குறிப்பு: {ref} ({date}). "
            f"காரணம்: {reason_str}. இணையதளம் மூலம் புதிய நேரத்தை முன்பதிவு செய்யலாம். - அமைச்சு இணையதளம்"
        )
    return (
        f"Appointment CANCELLED. Ref: {ref} on {date}. "
        f"Reason: {reason_str}. You may book a new slot via the portal. - Ministry Portal"
    )


# ──────────────────────────────────────────────────────────────────────────────
# High-Level Event Handlers
# ──────────────────────────────────────────────────────────────────────────────

def notify_appointment_created(appt_data: dict[str, Any]) -> None:
    """Trigger notifications when a new appointment is registered."""
    status = appt_data.get("status", "Pending")

    if status == "Confirmed":
        subject, html_email, text_email = build_confirmation_email(appt_data)
        sms_text = build_confirmation_sms(appt_data)
    else:
        subject, html_email, text_email = build_booking_received_email(appt_data)
        sms_text = build_booking_received_sms(appt_data)

    if appt_data.get("email"):
        send_email_async(appt_data["email"], subject, html_email, text_email)

    if appt_data.get("phone"):
        send_sms_async(appt_data["phone"], sms_text)


def notify_appointment_status_updated(
    appt_data: dict[str, Any],
    new_status: str,
    remark: str = "",
) -> None:
    """Trigger notifications when appointment status transitions to Confirmed or Cancelled."""
    if new_status == "Confirmed":
        subject, html_email, text_email = build_confirmation_email(appt_data)
        sms_text = build_confirmation_sms(appt_data)
    elif new_status == "Cancelled":
        subject, html_email, text_email = build_cancellation_email(appt_data, remark)
        sms_text = build_cancellation_sms(appt_data, remark)
    else:
        # For Pending or other statuses, no separate update broadcast is needed
        return

    if appt_data.get("email"):
        send_email_async(appt_data["email"], subject, html_email, text_email)

    if appt_data.get("phone"):
        send_sms_async(appt_data["phone"], sms_text)
