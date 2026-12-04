import argparse
from collections import defaultdict, deque
from datetime import date, datetime, timezone
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
import logging
import os
from pathlib import Path
import re
import sqlite3
import threading
import time
from urllib.parse import parse_qs, unquote, urlparse
import uuid


ROOT = Path(__file__).resolve().parent
DEFAULT_DB_PATH = Path.home() / ".nary-lifelink" / "registry.sqlite3"
DB_PATH = Path(os.environ.get("LIFELINK_DB_PATH", DEFAULT_DB_PATH)).expanduser()
GROUPS = {"A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"}
AVAILABILITY = {"Available now", "This week", "Unavailable"}
MAX_BODY_BYTES = 16_384
REVEALS_PER_HOUR = 10
_contact_reveals = defaultdict(deque)
_contact_reveals_lock = threading.Lock()

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
logger = logging.getLogger("lifelink")


def connect_database(db_path=DB_PATH):
    db_path = Path(db_path)
    db_path.parent.mkdir(parents=True, exist_ok=True)
    connection = sqlite3.connect(db_path, timeout=5)
    connection.row_factory = sqlite3.Row
    return connection


def initialize_database(db_path=DB_PATH):
    with connect_database(db_path) as connection:
        connection.execute("""
            CREATE TABLE IF NOT EXISTS donors (
                id TEXT PRIMARY KEY,
                phone TEXT NOT NULL UNIQUE,
                name TEXT NOT NULL,
                blood_group TEXT NOT NULL,
                city TEXT NOT NULL,
                area TEXT NOT NULL,
                status TEXT NOT NULL,
                last_donated TEXT,
                eligible INTEGER NOT NULL,
                verified INTEGER NOT NULL DEFAULT 0,
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL
            )
        """)
        connection.execute(
            "CREATE INDEX IF NOT EXISTS donors_blood_group_idx ON donors (blood_group)"
        )


def _eligibility(payload, last_donated):
    age = int(payload["age"])
    weight = float(payload["weight"])
    checklist = payload.get("healthChecklist", {})
    criteria_met = 18 <= age <= 65 and weight >= 50
    criteria_met = criteria_met and all(
        checklist.get(key) is True for key in ("healthy", "infection", "medication")
    )
    if last_donated:
        last_date = date.fromisoformat(last_donated)
        criteria_met = criteria_met and (date.today() - last_date).days >= 90
    return criteria_met


def register_donor(payload, db_path=DB_PATH):
    if not isinstance(payload, dict):
        raise ValueError("Registration data must be a JSON object.")

    name = " ".join(str(payload.get("name", "")).split())
    city = " ".join(str(payload.get("city", "")).split())
    blood_group = str(payload.get("bloodGroup", "")).strip()
    status = str(payload.get("status", "")).strip()
    phone = re.sub(r"\D", "", str(payload.get("phone", "")))
    if len(phone) == 12 and phone.startswith("91"):
        phone = phone[2:]

    if not name or len(name) > 100:
        raise ValueError("Enter a name between 1 and 100 characters.")
    if blood_group not in GROUPS:
        raise ValueError("Choose a valid blood group.")
    if not city or len(city) > 100:
        raise ValueError("Enter a city between 1 and 100 characters.")
    if status not in AVAILABILITY:
        raise ValueError("Choose a valid availability.")
    if len(phone) != 10:
        raise ValueError("Enter a valid 10-digit phone number.")
    if payload.get("listingConsent") is not True:
        raise ValueError("Consent is required to appear in the donor list.")
    if not isinstance(payload.get("healthChecklist"), dict):
        raise ValueError("Complete the health checklist.")

    try:
        age = int(payload.get("age"))
        weight = float(payload.get("weight"))
    except (TypeError, ValueError) as error:
        raise ValueError("Enter a valid age and weight.") from error
    if not 1 <= age <= 120 or not 1 <= weight <= 500:
        raise ValueError("Enter a valid age and weight.")

    last_donated = str(payload.get("lastDonationDate", "")).strip()
    if last_donated:
        try:
            date.fromisoformat(last_donated)
        except ValueError as error:
            raise ValueError("Enter the last donation date as YYYY-MM-DD.") from error

    donor_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat(timespec="seconds")
    eligible = _eligibility(
        {
            "age": age,
            "weight": weight,
            "healthChecklist": payload.get("healthChecklist", {}),
        },
        last_donated,
    )

    with connect_database(db_path) as connection:
        existing = connection.execute(
            "SELECT id, verified FROM donors WHERE phone = ?", (phone,)
        ).fetchone()
        created = existing is None
        if created:
            connection.execute(
                """
                INSERT INTO donors (
                    id, phone, name, blood_group, city, area, status, last_donated,
                    eligible, created_at, updated_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    donor_id, phone, name, blood_group, city, "Community", status,
                    last_donated or None, int(eligible), now, now,
                ),
            )
        else:
            donor_id = existing["id"]
            connection.execute(
                """
                UPDATE donors
                SET name = ?, blood_group = ?, city = ?, status = ?,
                    last_donated = ?, eligible = ?, updated_at = ?
                WHERE id = ?
                """,
                (
                    name, blood_group, city, status, last_donated or None,
                    int(eligible), now, donor_id,
                ),
            )
        donor = connection.execute(
            """
            SELECT id, name, blood_group, city, area, status, last_donated,
                   eligible, verified, created_at, updated_at
            FROM donors WHERE id = ?
            """,
            (donor_id,),
        ).fetchone()
    return {"donor": _public_donor(donor), "created": created}


def _public_donor(row):
    return {
        "id": row["id"],
        "name": row["name"],
        "bloodGroup": row["blood_group"],
        "city": row["city"],
        "area": row["area"],
        "status": row["status"],
        "lastDonated": row["last_donated"],
        "eligible": bool(row["eligible"]),
        "verified": bool(row["verified"]),
        "registeredAt": row["created_at"],
    }


def list_registered_donors(db_path=DB_PATH, blood_group=""):
    query = """
        SELECT id, name, blood_group, city, area, status, last_donated,
               eligible, verified, created_at, updated_at
        FROM donors
    """
    parameters = ()
    if blood_group:
        if blood_group not in GROUPS:
            raise ValueError("Choose a valid blood group.")
        query += " WHERE blood_group = ?"
        parameters = (blood_group,)
    query += " ORDER BY updated_at DESC, name COLLATE NOCASE"
    with connect_database(db_path) as connection:
        rows = connection.execute(query, parameters).fetchall()
    return [_public_donor(row) for row in rows]


def get_donor_contact(donor_id, db_path=DB_PATH):
    with connect_database(db_path) as connection:
        row = connection.execute(
            "SELECT phone FROM donors WHERE id = ?", (donor_id,)
        ).fetchone()
    if row is None:
        return None
    phone = row["phone"]
    return phone[:5] + " " + phone[5:]


class RegistryHTTPServer(ThreadingHTTPServer):
    daemon_threads = True
    allow_reuse_address = True

    def __init__(self, address, handler, db_path=DB_PATH):
        self.db_path = Path(db_path)
        super().__init__(address, handler)


class RequestHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def _send_json(self, status, payload):
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.end_headers()
        self.wfile.write(body)

    def translate_path(self, path):
        resolved = Path(super().translate_path(path)).resolve()
        database_path = Path(self.server.db_path).resolve()
        private_extensions = {".db", ".py", ".pyc", ".shm", ".sqlite", ".sqlite3", ".wal"}
        if (
            resolved == database_path
            or ".git" in resolved.parts
            or "tests" in resolved.parts
            or resolved.suffix.lower() in private_extensions
        ):
            return str(ROOT / "__blocked_resource__")
        return str(resolved)

    def list_directory(self, path):
        self.send_error(403, "Directory listing is disabled.")
        return None

    def do_GET(self):
        request = urlparse(self.path)
        if request.path == "/api/health":
            self._send_json(200, {"status": "ok"})
            return
        if request.path == "/api/donors":
            query = parse_qs(request.query)
            blood_group = query.get("group", [""])[0].strip()
            try:
                donors = list_registered_donors(self.server.db_path, blood_group)
            except ValueError as error:
                self._send_json(400, {"error": str(error)})
                return
            except sqlite3.Error:
                logger.exception("Could not read the donor registry.")
                self._send_json(500, {"error": "The donor registry could not be read."})
                return
            self._send_json(200, {"donors": donors})
            return
        if request.path.startswith("/api/"):
            self._send_json(404, {"error": "API route not found."})
            return
        super().do_GET()

    def do_POST(self):
        request = urlparse(self.path)
        if request.path == "/api/donors":
            payload = self._read_json()
            if payload is None:
                return
            try:
                result = register_donor(payload, self.server.db_path)
            except ValueError as error:
                self._send_json(400, {"error": str(error)})
                return
            except sqlite3.Error:
                logger.exception("Could not save the donor registration.")
                self._send_json(500, {"error": "The donor registration could not be saved."})
                return
            self._send_json(201 if result["created"] else 200, result)
            return

        match = re.fullmatch(r"/api/donors/([0-9a-fA-F-]+)/contact", request.path)
        if match:
            if not self._allow_contact_reveal():
                self._send_json(429, {"error": "Contact reveal limit reached. Try again later."})
                return
            try:
                phone = get_donor_contact(match.group(1), self.server.db_path)
            except sqlite3.Error:
                logger.exception("Could not retrieve donor contact details.")
                self._send_json(500, {"error": "Contact details could not be retrieved."})
                return
            if phone is None:
                self._send_json(404, {"error": "Donor profile was not found."})
                return
            self._send_json(200, {"phone": phone})
            return

        self._send_json(404, {"error": "API route not found."})

    def _read_json(self):
        if self.headers.get_content_type() != "application/json":
            self._send_json(415, {"error": "Send registration data as JSON."})
            return None
        try:
            length = int(self.headers.get("Content-Length", "0"))
        except ValueError:
            self._send_json(400, {"error": "Invalid request length."})
            return None
        if length < 1 or length > MAX_BODY_BYTES:
            self._send_json(413, {"error": "Registration data is too large or empty."})
            return None
        try:
            payload = json.loads(self.rfile.read(length).decode("utf-8"))
        except (UnicodeDecodeError, json.JSONDecodeError):
            self._send_json(400, {"error": "Registration data must be valid JSON."})
            return None
        return payload

    def _allow_contact_reveal(self):
        address = self.client_address[0]
        now = time.monotonic()
        cutoff = now - 3600
        with _contact_reveals_lock:
            attempts = _contact_reveals[address]
            while attempts and attempts[0] < cutoff:
                attempts.popleft()
            if len(attempts) >= REVEALS_PER_HOUR:
                return False
            attempts.append(now)
        return True


def main():
    parser = argparse.ArgumentParser(description="Run the NARY LifeLink donor registry.")
    parser.add_argument("--host", default="127.0.0.1", help="Bind address (default: localhost).")
    parser.add_argument("--port", type=int, default=8000, help="HTTP port (default: 8000).")
    parser.add_argument("--db", type=Path, default=DB_PATH, help="SQLite database path.")
    args = parser.parse_args()

    initialize_database(args.db)
    server = RegistryHTTPServer((args.host, args.port), RequestHandler, args.db)
    logger.info("Serving LifeLink at http://%s:%s", args.host, args.port)
    logger.info("Donor registry database: %s", args.db)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        logger.info("Stopping the donor registry.")
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
