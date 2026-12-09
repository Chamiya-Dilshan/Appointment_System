"""Authentication blueprint — Login and Password Management."""
from flask import Blueprint, request, jsonify, g
from app.extensions import db, limiter
from app.models.user import User
from app.utils.auth_guard import generate_jwt, jwt_required

auth_bp = Blueprint("auth", __name__)


@auth_bp.post("/login")
@limiter.limit("5 per minute; 20 per hour")
def login():
    """
    Authenticate an admin user with anti-brute-force rate limiting.

    Request body (JSON):
        { "username": "sec_admin", "password": "Sec@2026!Admin" }

    Returns:
        200  { token, user: { id, username, name, role }, id, username, name, role }
        400  Missing fields
        401  Invalid credentials
        429  Rate limit exceeded
    """
    data = request.get_json(silent=True)
    if not data or "username" not in data or "password" not in data:
        return jsonify({"error": "Please provide username and password"}), 400

    username: str = str(data["username"]).strip().lower()
    password: str = str(data["password"]).strip()

    user = User.query.filter_by(username=username).first()
    if user and user.check_password(password):
        user_dict = user.to_dict()
        token = generate_jwt(user_dict)
        return jsonify({
            "token": token,
            "user": user_dict,
            "id": user_dict["id"],
            "username": user_dict["username"],
            "name": user_dict["name"],
            "role": user_dict["role"],
        }), 200

    return jsonify({"error": "Invalid credentials"}), 401


@auth_bp.post("/change-password")
@auth_bp.post("/auth/change-password")
@limiter.limit("5 per minute; 20 per hour")
@jwt_required
def change_password():
    """
    Change password for the currently logged-in account.

    Request body (JSON):
        {
            "currentPassword": "...",
            "newPassword": "...",
            "confirmPassword": "..."
        }
    """
    data = request.get_json(silent=True)
    if not data:
        return jsonify({"error": "Invalid request body"}), 400

    current_pwd = str(data.get("currentPassword") or "").strip()
    new_pwd = str(data.get("newPassword") or "").strip()
    confirm_pwd = str(data.get("confirmPassword") or "").strip()

    if not current_pwd:
        return jsonify({"error": "Current password is required"}), 400
    if not new_pwd:
        return jsonify({"error": "New password is required"}), 400
    if len(new_pwd) < 6:
        return jsonify({"error": "New password must be at least 6 characters long"}), 400
    if new_pwd != confirm_pwd:
        return jsonify({"error": "New password and confirmation password do not match"}), 400
    if current_pwd == new_pwd:
        return jsonify({"error": "New password cannot be the same as your current password"}), 400

    user_payload = getattr(g, "current_user", {})
    username = getattr(g, "username", None) or user_payload.get("username")
    user_id = getattr(g, "user_id", None) or user_payload.get("sub")

    user = None
    if user_id:
        try:
            user = db.session.get(User, int(user_id))
        except (ValueError, TypeError):
            pass
    if not user and username:
        user = User.query.filter_by(username=username).first()

    if not user:
        return jsonify({"error": "User account not found"}), 404

    if not user.check_password(current_pwd):
        return jsonify({"error": "Current password is incorrect"}), 400

    try:
        user.set_password(new_pwd)
        db.session.commit()

        user_dict = user.to_dict()
        new_token = generate_jwt(user_dict)

        return jsonify({
            "message": "Password updated successfully",
            "token": new_token,
            "user": user_dict
        }), 200
    except Exception as exc:
        db.session.rollback()
        return jsonify({"error": f"Failed to update password: {str(exc)}"}), 500


@auth_bp.get("/users/office")
@jwt_required
def get_office_users():
    """
    Get all active accounts belonging to the current user's ministerial office.
    e.g. A Secretary account sees both sec_admin and sec_staff.
    """
    user_role = getattr(g, "user_role", None)
    if not user_role:
        return jsonify({"error": "Unauthorized"}), 401

    users = User.query.filter_by(role=user_role).all()
    return jsonify([u.to_dict() for u in users]), 200


@auth_bp.post("/users/<string:target_username>/reset-password")
@limiter.limit("5 per minute; 20 per hour")
@jwt_required
def reset_staff_password(target_username: str):
    """
    Allow an executive administrator (e.g. sec_admin) to reset the password
    for a staff assistant account (e.g. sec_staff) in their own ministerial office
    when onboarding new personnel.

    Request body (JSON):
        {
            "newPassword": "...",
            "confirmPassword": "..."
        }
    """
    current_username = getattr(g, "username", "")
    current_role = getattr(g, "user_role", "")

    # Only executive accounts ending in _admin can reset office staff passwords
    if not current_username.endswith("_admin"):
        return jsonify({"error": "Unauthorized. Only executive admins can reset staff passwords."}), 403

    target_user = User.query.filter_by(username=target_username.strip().lower()).first()
    if not target_user:
        return jsonify({"error": f"Account '{target_username}' not found"}), 404

    # Target user must belong to the same ministerial role
    if target_user.role != current_role:
        return jsonify({"error": f"Unauthorized. You can only manage accounts within {current_role}."}), 403

    data = request.get_json(silent=True)
    if not data:
        return jsonify({"error": "Invalid request body"}), 400

    new_pwd = str(data.get("newPassword") or "").strip()
    confirm_pwd = str(data.get("confirmPassword") or "").strip()

    if not new_pwd:
        return jsonify({"error": "New password is required"}), 400
    if len(new_pwd) < 6:
        return jsonify({"error": "New password must be at least 6 characters long"}), 400
    if new_pwd != confirm_pwd:
        return jsonify({"error": "New password and confirmation password do not match"}), 400

    try:
        target_user.set_password(new_pwd)
        db.session.commit()
        return jsonify({
            "message": f"Password for {target_user.name} ({target_user.username}) successfully reset.",
            "username": target_user.username
        }), 200
    except Exception as exc:
        db.session.rollback()
        return jsonify({"error": f"Failed to reset password: {str(exc)}"}), 500
