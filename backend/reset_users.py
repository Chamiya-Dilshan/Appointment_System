"""
Reset and Seed 2 Accounts per Ministerial Role.
Run this script to wipe all users and establish the official 6 accounts.
"""
from app import create_app
from app.database import reset_and_seed_users, TARGET_ACCOUNTS
from app.models.user import User

if __name__ == "__main__":
    app = create_app()
    with app.app_context():
        print("Resetting all users to official 2 accounts per role...")
        from app.extensions import db
        from werkzeug.security import generate_password_hash

        User.query.delete()
        db.session.commit()

        for acct in TARGET_ACCOUNTS:
            new_u = User(
                username=acct["username"],
                name=acct["name"],
                role=acct["role"],
                password_hash=generate_password_hash(acct["password"])
            )
            db.session.add(new_u)
        db.session.commit()

        print("\n" + "=" * 65)
        print("              OFFICIAL USER CREDENTIALS")
        print("=" * 65)
        print(f"{'Role':<18} {'Username':<18} {'Password':<18} {'Full Name'}")
        print("-" * 65)
        for u in TARGET_ACCOUNTS:
            print(f"{u['role']:<18} {u['username']:<18} {u['password']:<18} {u['name']}")
        print("=" * 65)
        print("\nAll previous users removed. 6 new accounts ready for login.\n")
