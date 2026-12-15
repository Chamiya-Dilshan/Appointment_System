"""
Appointments blueprint.

Routes
------
GET    /api/appointments              — list all appointments (newest first)
POST   /api/appointments              — create a new appointment
PUT    /api/appointments/<id>/status  — update status (Pending/Confirmed/Cancelled)
DELETE /api/appointments/<id>         — permanently delete an appointment
"""
from __future__ import annotations
from typing import Any
import datetime
import re
import time
from typing import Any

from flask import Blueprint, request, jsonify, g
from app.extensions import db, limiter
from app.models.appointment import Appointment
from app.models.allowed_date import AllowedDate
from app.models.unavailable_date import UnavailableDate
from app.utils.auth_guard import jwt_required, decode_jwt
from app.utils.crypto import encrypt_field, decrypt_field
from app.services.notification_service import (
    notify_appointment_created,
    notify_appointment_status_updated,
    is_smtp_configured,
    is_sms_configured,
    test_smtp_connection,
)

appointments_bp = Blueprint("appointments", __name__)

VALID_STATUSES = {"Pending", "Confirmed", "Cancelled", "Completed"}
VALID_OFFICER_ROLES = {"Secretary", "Deputy Minister", "Minister"}

REQUIRED_FIELDS = [
    "name", "reason", "phone", "date", "time",
    "refNo", "nic", "district", "province",
    "address", "officer",
]

REQUIRED_OFFICIAL_FIELDS = [
    "name", "reason", "phone", "date", "time",
    "refNo", "officer",
]

# 10 minutes (600 seconds) cooldown for the same citizen NIC
NIC_COOLDOWN_SECONDS = 600
RECENT_NIC_BOOKINGS: dict[str, dict[str, Any]] = {}


def is_authenticated_admin() -> bool:
    """Check if the current incoming request is authenticated with a valid JWT."""
    auth_header = request.headers.get("Authorization", "").strip()
    if not auth_header:
        return False
    parts = auth_header.split()
    if len(parts) == 2 and parts[0].lower() == "bearer":
        try:
            decode_jwt(parts[1])
            return True
        except Exception:
            return False
    return False


def auto_cancel_past_pending() -> int:
    """
    Automatically cancel past appointments that are still Pending.
    Save changes directly to MySQL.
    """

    today_str = datetime.date.today().isoformat()

    past_pending = Appointment.query.filter(
        Appointment.date < today_str,
        Appointment.status == "Pending",
    ).all()

    if not past_pending:
        return 0

    cancelled_count = len(past_pending)

    for appt in past_pending:
        appt.status = "Cancelled"

        if not appt.cancellationRemark:
            appt.cancellationRemark = (
                "Auto-cancelled: Appointment date expired"
            )

    db.session.commit()

    return cancelled_count

def parse_time_to_minutes(time_str: str) -> int:
    """
    Parse a time string like '09:00 AM', '09:00', '14:30', or '2:30 PM' to minutes from midnight.
    """
    clean = time_str.strip().upper()
    match = re.match(r"^(\d{1,2}):(\d{2})\s*(AM|PM)?$", clean)
    if not match:
        return 0
    hour = int(match.group(1))
    minute = int(match.group(2))
    ampm = match.group(3)
    if ampm == "PM" and hour < 12:
        hour += 12
    elif ampm == "AM" and hour == 12:
        hour = 0
    return hour * 60 + minute


def check_time_overlap(time1: str, dur1: int, time2: str, dur2: int) -> bool:
    """
    Check if two time intervals [start1, start1 + dur1) and [start2, start2 + dur2) overlap.
    """
    start1 = parse_time_to_minutes(time1)
    end1 = start1 + max((dur1), 1)
    start2 = parse_time_to_minutes(time2)
    end2 = start2 + max((dur2), 1)
    return start1 < end2 and end1 > start2


# ──────────────────────────────────────────────────────────────────────────────
# GET /api/appointments
# ──────────────────────────────────────────────────────────────────────────────

@appointments_bp.route("", methods=["GET"])
@appointments_bp.route("/", methods=["GET"])
@jwt_required
def get_appointments():
    """
    Return appointments ordered by id descending (newest first).
    Automatically filters by the authenticated administrator's assigned ministerial role
    (Secretary, Deputy Minister, Minister) so each office's accounts only receive their appointments.
    Automatically cancels any past pending appointments in the database before returning.
    """
    try:
        auto_cancel_past_pending()
        user_role = getattr(g, "user_role", None)
        if user_role and user_role in VALID_OFFICER_ROLES:
            appts = Appointment.query.filter_by(officer=user_role).order_by(Appointment.id.desc()).all()
        else:
            appts = Appointment.query.order_by(Appointment.id.desc()).all()
        return jsonify([a.to_dict() for a in appts]), 200
    except Exception as exc:  # noqa: BLE001
        db.session.rollback()
        return jsonify({"error": str(exc)}), 500


# ──────────────────────────────────────────────────────────────────────────────
# GET /api/appointments/booked-slots
# ──────────────────────────────────────────────────────────────────────────────

@appointments_bp.route("/booked-slots", methods=["GET"])
@limiter.limit("60 per minute")
def get_booked_slots():
    """
    Public endpoint returning active (date, time, officer) slots for conflict checking.
    Strictly excludes all citizen PII (names, phone, email, NIC, addresses).
    """
    try:
        appts = Appointment.query.filter(
            Appointment.status.in_(["Pending", "Confirmed", "Completed"])
        ).all()
        slots = [
            {
                "id": a.id,
                "date": a.date,
                "time": a.time,
                "duration": getattr(a, "duration", 15) or 15,
                "officer": a.officer,
            }
            for a in appts
        ]
        return jsonify(slots), 200
    except Exception as exc:  # noqa: BLE001
        return jsonify({"error": str(exc)}), 500


# ──────────────────────────────────────────────────────────────────────────────
# POST /api/appointments
# ──────────────────────────────────────────────────────────────────────────────

@appointments_bp.route("", methods=["POST"])
@appointments_bp.route("/", methods=["POST"])
@limiter.limit(
    "15 per hour",
    exempt_when=is_authenticated_admin,
    deduct_when=lambda response: response.status_code == 201,
)
def create_appointment():
    """
    Create a new appointment.

    The frontend sends a `Date.now()` timestamp as `id`.  We honour that value
    if present, otherwise we generate one from the current server time.
    """
    data = request.get_json(silent=True)
    if not data:
        return jsonify({"error": "No JSON body provided"}), 400

    is_admin = is_authenticated_admin()
    meeting_type = data.get("meetingType", "Public Consultation")

    # Only authenticated administrators can schedule Official Meetings
    if meeting_type == "Official Meeting" and not is_admin:
        return jsonify({"error": "Official meetings can only be scheduled by ministry administrators."}), 403

    # Field validations based on appointment category
    if meeting_type == "Official Meeting":
        missing = [f for f in REQUIRED_OFFICIAL_FIELDS if f not in data or not str(data[f]).strip()]
        if missing:
            return jsonify({"error": f"Missing required fields for official meeting: {', '.join(missing)}"}), 400
    else:
        # For public citizen bookings, validate all required citizen demographic fields
        missing = [f for f in REQUIRED_FIELDS if f not in data or not str(data[f]).strip()]
        if missing:
            return jsonify({"error": f"Missing required fields: {', '.join(missing)}"}), 400

        # If booking is made by a public citizen (unauthenticated), enforce Public Day (Monday) and check unavailability
        if not is_admin:
            date_val = str(data.get("date", "")).strip()
            officer_val = str(data.get("officer", "")).strip()
            try:
                parsed_date = datetime.date.fromisoformat(date_val)
            except ValueError:
                return jsonify({"error": "Invalid appointment date format. Use YYYY-MM-DD."}), 400

            today = datetime.date.today()
            if parsed_date <= today:
                return jsonify({"error": "Appointments must be booked at least 24 hours in advance."}), 400

            # Check if officer is explicitly marked unavailable on this date
            unavail = UnavailableDate.query.filter_by(role=officer_val, date=date_val).first()
            if unavail:
                reason_msg = f" (Reason: {unavail.reason})" if unavail.reason else ""
                return jsonify({
                    "error": f"The {officer_val} is unavailable on {date_val}{reason_msg}. Please choose another available Public Day."
                }), 400

            # Official Public Day is Monday (weekday == 0 in Python)
            is_monday = (parsed_date.weekday() == 0)
            is_explicitly_allowed = (AllowedDate.query.filter_by(role=officer_val, date=date_val).first() is not None)

            if not is_monday and not is_explicitly_allowed:
                return jsonify({
                    "error": "Public citizen appointments can only be booked on designated Public Days (Every Monday)."
                }), 400

    # For Minister consultations (public citizen bookings), available for morning session only
    officer_val = str(data.get("officer", "")).strip()
    time_val = str(data.get("time", "")).strip()
    if officer_val == "Minister" and (meeting_type == "Public Consultation" or not is_admin):
        upper_time = time_val.upper()
        is_afternoon = False
        if "PM" in upper_time:
            match = re.match(r"^(\d{1,2}):(\d{2})", upper_time)
            if match:
                hour = int(match.group(1))
                minute = int(match.group(2))
                # 12:00 PM and 12:30 PM are morning session. 01:00 PM onwards is afternoon.
                if hour != 12 or minute > 30:
                    is_afternoon = True
        elif ":" in upper_time:
            match = re.match(r"^(\d{1,2}):(\d{2})", upper_time)
            if match:
                hour = int(match.group(1))
                minute = int(match.group(2))
                if hour > 12 or (hour == 12 and minute > 30):
                    is_afternoon = True

        if is_afternoon:
            return jsonify({
                "error": "The Hon. Minister is available for public consultations during the morning session only (09:00 AM - 12:30 PM)."
            }), 400

    # Validate phone format
    phone_val = str(data.get("phone", "")).strip()
    clean_phone = re.sub(r"[\s\-()]", "", phone_val)
    if not re.match(r"^(?:0|(?:\+94|0094|94))[1-9]\d{8}$", clean_phone) and not (is_admin and re.match(r"^\+?[0-9]{8,15}$", clean_phone)):
        return jsonify({
            "error": "Invalid phone format. Must be a valid Sri Lankan phone number (e.g. 07X XXX XXXX or +94 7X XXX XXXX)."
        }), 400

    # Cooldown check: prevent the same citizen (by NIC) from booking appointments
    # across any officer within the cooldown window (10 minutes)
    if not is_admin and meeting_type != "Official Meeting":
        clean_nic = str(data.get("nic", "")).strip().upper()
        if clean_nic:
            now_sec = time.time()
            prev_officer = None

            # 1. Fast in-memory cache check
            if clean_nic in RECENT_NIC_BOOKINGS:
                cached = RECENT_NIC_BOOKINGS[clean_nic]
                if now_sec - cached.get("timestamp", 0) < NIC_COOLDOWN_SECONDS:
                    prev_officer = cached.get("officer")

            # 2. Check recent database appointments from the last 10 minutes
            if not prev_officer:
                cutoff_ms = int((now_sec - NIC_COOLDOWN_SECONDS) * 1000)
                recent_appts = Appointment.query.filter(
                    Appointment.id >= cutoff_ms,
                    Appointment.status.in_(["Pending", "Confirmed", "Completed"])
                ).all()
                for past_appt in recent_appts:
                    try:
                        decrypted_nic = decrypt_field(past_appt.nic).strip().upper()
                        if decrypted_nic == clean_nic:
                            prev_officer = past_appt.officer
                            RECENT_NIC_BOOKINGS[clean_nic] = {
                                "timestamp": (past_appt.id / 1000.0) if past_appt.id > 1000000000000 else now_sec,
                                "officer": prev_officer,
                            }
                            break
                    except Exception:
                        pass

            if prev_officer:
                return jsonify({
                    "error": f"You have already placed an appointment for {prev_officer}."
                }), 400

    try:
        appt_id: int = int(data.get("id", int(time.time() * 1000)))

        # For official meetings, populate safe defaults for citizen demographic columns
        nic_val = data.get("nic") or ("OFFICIAL" if meeting_type == "Official Meeting" else "")
        district_val = data.get("district") or ("N/A" if meeting_type == "Official Meeting" else "")
        province_val = data.get("province") or ("N/A" if meeting_type == "Official Meeting" else "")
        council_val = data.get("council") or data.get("districtSecretariat") or (data.get("organization"))
        gs_div_val = data.get("gsDivision", "").strip() if data.get("gsDivision") else ""
        address_val = data.get("address") or data.get("permanentAddress") or (data.get("venue"))
        postal_val = data.get("postalCode") or ""
        org_val = data.get("organization") or ""
        venue_val = data.get("venue") or ("Hon. Minister's Office" if data.get("officer") == "Minister" else "Ministry Boardroom")
        initial_status = data.get("status") or ("Confirmed" if (meeting_type == "Official Meeting" and is_admin) else "Pending")
        duration_val = int(data.get("duration", 15)) if data.get("duration") else 15

        # Check time slot conflict against existing active appointments
        existing_active = Appointment.query.filter(
            Appointment.date == data["date"],
            Appointment.officer == data["officer"],
            Appointment.status.in_(["Pending", "Confirmed", "Completed"])
        ).all()
        for ex in existing_active:
            ex_dur = getattr(ex, "duration", 15) or 15
            if check_time_overlap(data["time"], duration_val, ex.time, ex_dur):
                return jsonify({
                    "error": f"Scheduling Conflict: The slot {data['time']} ({duration_val}m) overlaps with an existing appointment ({ex.time}, {ex_dur}m) for {data['officer']}."
                }), 409

        appt = Appointment(
            id=appt_id,
            name=data["name"],
            reason=data["reason"],
            phone=phone_val,
            email=data.get("email", "").strip() if data.get("email") else "",
            date=data["date"],
            time=data["time"],
            duration=duration_val,
            status=initial_status,
            refNo=data["refNo"],
            nic=nic_val,
            district=district_val,
            province=province_val,
            council=council_val,
            gsDivision=gs_div_val,
            address=address_val,
            postalCode=postal_val,
            officer=data["officer"],
            meetingType=meeting_type,
            organization=org_val,
            venue=venue_val,
            language=(data.get("language") or "en").strip().lower(),
            completionRemark=data.get("completionRemark") or data.get("meetingNotes") or None,
        )
        db.session.add(appt)
        db.session.commit()

        # Record citizen booking by NIC for the cooldown tracker
        if not is_admin and meeting_type != "Official Meeting" and nic_val:
            clean_nic = nic_val.strip().upper()
            RECENT_NIC_BOOKINGS[clean_nic] = {
                "timestamp": time.time(),
                "officer": data.get("officer", ""),
            }

        # Asynchronously dispatch confirmation email & SMS
        appt_dict = appt.to_dict()
        notify_appointment_created(appt_dict)

        return jsonify(appt_dict), 201

    except Exception as exc:  # noqa: BLE001
        db.session.rollback()
        return jsonify({"error": str(exc)}), 500


# ──────────────────────────────────────────────────────────────────────────────
# PUT /api/appointments/<id>/status
# ──────────────────────────────────────────────────────────────────────────────

@appointments_bp.put("/<int:appt_id>/status")
@jwt_required
def update_appointment_status(appt_id: int):
    """
    Update the status of an existing appointment.

    Request body (JSON):
        {
          "status": "Confirmed" | "Pending" | "Cancelled",
          "cancellationRemark": "optional remark when cancelling"
        }
    """
    data = request.get_json(silent=True)
    if not data or "status" not in data:
        return jsonify({"error": 'Field "status" is required'}), 400

    new_status: str = data["status"]
    if new_status not in VALID_STATUSES:
        return jsonify({"error": f"Invalid status. Must be one of: {', '.join(VALID_STATUSES)}"}), 400

    try:
        appt = db.session.get(Appointment, appt_id)
        if appt is None:
            return jsonify({"error": "Appointment not found"}), 404

        user_role = getattr(g, "user_role", None)
        if user_role and user_role in VALID_OFFICER_ROLES and appt.officer != user_role:
            return jsonify({
                "error": "Forbidden",
                "message": f"Access denied: You are only authorized to manage appointments for your assigned office ({user_role})."
            }), 403

        # Disallow reverting a Confirmed appointment back to Pending
        if (appt.status or "").casefold() == "confirmed" and new_status.casefold() == "pending":
            return jsonify({"error": "Confirmed appointments cannot be reverted to Pending status"}), 400

        remark = None
        if new_status == "Cancelled":
            remark = data.get("cancellationRemark") or data.get("remark") or ""
            appt.cancellationRemark = remark
        elif new_status == "Completed":
            remark = data.get("completionRemark") or data.get("remark") or ""
            appt.completionRemark = encrypt_field(remark)

        appt.status = new_status
        db.session.commit()

        # Asynchronously notify user about confirmation or cancellation
        appt_dict = appt.to_dict()
        notify_appointment_status_updated(appt_dict, new_status=new_status, remark=remark or "")

        return jsonify(appt_dict), 200

    except Exception as exc:  # noqa: BLE001
        db.session.rollback()
        return jsonify({"error": str(exc)}), 500


# ──────────────────────────────────────────────────────────────────────────────
# PUT /api/appointments/<id>/time
# ──────────────────────────────────────────────────────────────────────────────

@appointments_bp.put("/<int:appt_id>/time")
@appointments_bp.put("/<int:appt_id>/schedule")
@jwt_required
def update_appointment_time(appt_id: int):
    """
    Adjust the date, time, and/or duration of an existing appointment.
    Validates that the new time window does not overlap with other active appointments.

    Request body (JSON):
        {
          "time": "09:00 AM",
          "duration": 45,        # in minutes (e.g. 15, 30, 45, 60, 90, 120)
          "date": "2026-10-05"   # optional
        }
    """
    data = request.get_json(silent=True)
    if not data:
        return jsonify({"error": "No JSON payload provided"}), 400

    try:
        appt = db.session.get(Appointment, appt_id)
        if appt is None:
            return jsonify({"error": "Appointment not found"}), 404

        user_role = getattr(g, "user_role", None)
        if user_role and user_role in VALID_OFFICER_ROLES and appt.officer != user_role:
            return jsonify({
                "error": "Forbidden",
                "message": f"Access denied: You are only authorized to manage appointments for your assigned office ({user_role})."
            }), 403

        new_time = str(data.get("time") or appt.time).strip()
        new_date = str(data.get("date") or appt.date).strip()

        if "duration" in data and data["duration"] is not None:
            try:
                new_duration = int(data["duration"])
            except (ValueError, TypeError):
                return jsonify({"error": "Duration must be a valid integer between 5 and 480 minutes."}), 400
        else:
            new_duration = int(getattr(appt, "duration", 15) or 15)

        if new_duration < 5 or new_duration > 480:
            return jsonify({"error": "Duration must be between 5 and 480 minutes."}), 400

        # Check overlap with other active appointments on that date for this officer
        other_appts = Appointment.query.filter(
            Appointment.id != appt_id,
            Appointment.date == new_date,
            Appointment.officer == appt.officer,
            Appointment.status.in_(["Pending", "Confirmed", "Completed"])
        ).all()

        for other in other_appts:
            other_dur = getattr(other, "duration", 15) or 15
            if check_time_overlap(new_time, new_duration, other.time, other_dur):
                return jsonify({
                    "error": f"Schedule Conflict: Time slot ({new_time}, {new_duration}m) overlaps with an existing appointment ({other.time}, {other_dur}m) for {appt.officer} on {new_date}."
                }), 409

        appt.date = new_date
        appt.time = new_time
        appt.duration = new_duration
        db.session.commit()

        appt_dict = appt.to_dict()
        return jsonify(appt_dict), 200

    except Exception as exc:  # noqa: BLE001
        db.session.rollback()
        return jsonify({"error": str(exc)}), 500


# ──────────────────────────────────────────────────────────────────────────────
# POST /api/appointments/<id>/resend-notification
# ──────────────────────────────────────────────────────────────────────────────

@appointments_bp.post("/<int:appt_id>/resend-notification")
@jwt_required
@limiter.limit("10 per minute; 30 per hour")
def resend_appointment_notification(appt_id: int):
    """
    Re-dispatch email and SMS confirmation notification for an existing appointment.
    """
    try:
        appt = db.session.get(Appointment, appt_id)
        if appt is None:
            return jsonify({"error": "Appointment not found"}), 404

        user_role = getattr(g, "user_role", None)
        if user_role and user_role in VALID_OFFICER_ROLES and appt.officer != user_role:
            return jsonify({
                "error": "Forbidden",
                "message": f"Access denied: You are only authorized to manage appointments for your assigned office ({user_role})."
            }), 403

        appt_dict = appt.to_dict()
        if appt.status == "Confirmed":
            notify_appointment_status_updated(appt_dict, new_status="Confirmed")
        elif appt.status == "Cancelled":
            notify_appointment_status_updated(appt_dict, new_status="Cancelled", remark=appt.cancellationRemark or "")
        else:
            notify_appointment_created(appt_dict)

        return jsonify({
            "success": True,
            "message": f"Notification dispatched for appointment {appt.refNo}",
            "appointment": appt_dict,
            "isLiveEmail": is_smtp_configured(),
            "isLiveSms": is_sms_configured(),
        }), 200

    except Exception as exc:  # noqa: BLE001
        return jsonify({"error": str(exc)}), 500


# ──────────────────────────────────────────────────────────────────────────────
# POST /api/appointments/test-email
# ──────────────────────────────────────────────────────────────────────────────

@appointments_bp.post("/test-email")
def test_email_endpoint():
    """
    Diagnostic endpoint to test live email delivery with currently configured SMTP credentials.
    Optional JSON payload: { "email": "recipient@example.com" }
    """
    data = request.get_json(silent=True) or {}
    target_email = data.get("email")
    success, msg = test_smtp_connection(target_email)
    return jsonify({
        "success": success,
        "message": msg,
        "isLiveEmail": is_smtp_configured(),
    }), (200 if success else 400)


# ──────────────────────────────────────────────────────────────────────────────
# DELETE /api/appointments/<id>
# ──────────────────────────────────────────────────────────────────────────────

@appointments_bp.delete("/<int:appt_id>")
@jwt_required
def delete_appointment(appt_id: int):
    """Permanently remove an appointment record."""
    try:
        appt = db.session.get(Appointment, appt_id)
        if appt is None:
            return jsonify({"error": "Appointment not found"}), 404

        user_role = getattr(g, "user_role", None)
        if user_role and user_role in VALID_OFFICER_ROLES and appt.officer != user_role:
            return jsonify({
                "error": "Forbidden",
                "message": f"Access denied: You are only authorized to manage appointments for your assigned office ({user_role})."
            }), 403

        db.session.delete(appt)
        db.session.commit()
        return jsonify({"success": True}), 200

    except Exception as exc:  # noqa: BLE001
        db.session.rollback()
        return jsonify({"error": str(exc)}), 500
