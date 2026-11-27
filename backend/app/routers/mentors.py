import datetime as dt, json, sqlite3
from zoneinfo import ZoneInfo
from fastapi import APIRouter, Depends, Header, HTTPException
from pydantic import BaseModel
from .. import auth, config, db

router = APIRouter(prefix="/api", tags=["mentors"])


class BookIn(BaseModel):
    mentor_id: int
    date: str
    slot: str
    note: str = ""


class MentorIn(BaseModel):
    name: str
    role: str
    bio: str = ""
    qualification: str = ""
    expertise: list[str]
    price: int = 0
    rating: float | None = None
    slots: list[str] = ["09:00 AM", "10:00 AM", "11:00 AM", "02:00 PM", "03:00 PM", "05:00 PM"]


def mentor_out(r) -> dict:
    parts = r["name"].replace("Dr.", "").split()
    return {"id": r["id"], "name": r["name"], "role": r["role"], "bio": r["bio"], "qualification": r["qualification"], "expertise": json.loads(r["expertise"]), "price": r["price"],
            "rating": r["rating"], "slots": json.loads(r["slots"]), "initials": "".join(w[0] for w in parts[:2]).upper()}


def now():
    return dt.datetime.now(ZoneInfo('Asia/Kolkata'))

def today(): return now().date()

def expired(date, slot):
    try: return dt.datetime.combine(dt.date.fromisoformat(date), dt.datetime.strptime(slot, '%I:%M %p').time(), tzinfo=ZoneInfo('Asia/Kolkata')) <= now()
    except ValueError: return True

def valid_date(s: str) -> dt.date:
    try:
        d = dt.date.fromisoformat(s)
    except ValueError:
        raise HTTPException(422, "Invalid date.")
    if not today() <= d <= today() + dt.timedelta(days=60):
        raise HTTPException(422, "Choose a date within the next 60 days.")
    return d


@router.get("/mentors")
def list_mentors(user: dict = Depends(auth.current_user)):
    return {"mentors": [mentor_out(r) for r in db.run("SELECT * FROM mentors ORDER BY id")]}


@router.get("/mentors/{mid}/slots")
def slots(mid: int, date: str, user: dict = Depends(auth.current_user)):
    valid_date(date)
    m = db.run("SELECT * FROM mentors WHERE id=?", (mid,), one=True)
    if not m:
        raise HTTPException(404, "Mentor not found.")
    taken = {r["slot"] for r in db.run("SELECT slot FROM bookings WHERE mentor_id=? AND date=? ", (mid, date))}
    return {"slots": [{"time": s, "booked": s in taken or expired(date,s)} for s in json.loads(m["slots"])]}


def checked_slot(b):
    valid_date(b.date)
    m = db.run("SELECT * FROM mentors WHERE id=?", (b.mentor_id,), one=True)
    if not m or b.slot not in json.loads(m["slots"]):
        raise HTTPException(404, "That mentor or time slot does not exist.")
    if expired(b.date,b.slot): raise HTTPException(422,"Choose a future time slot.")
    return m

@router.post("/bookings")
def book(b: BookIn, user: dict = Depends(auth.current_user)):
    checked_slot(b)
    raise HTTPException(402, "Payment required. Use /api/payments/upi.")

@router.get("/bookings")
def my_bookings(user: dict = Depends(auth.current_user)):
    rows = db.run("SELECT b.id,b.date,b.slot,b.note,b.status,b.email_sent,b.airtable_synced,b.amount,m.name AS mentor,m.role FROM bookings b JOIN mentors m ON m.id=b.mentor_id "
                  "WHERE b.user_id=? AND b.status IN ('confirmed','pending_verification') AND b.date>=? ORDER BY b.date,b.slot", (user["id"], today().isoformat()))
    return {"bookings": [dict(r) for r in rows]}


@router.post("/admin/mentors")
def add_mentor(m: MentorIn, x_admin_key: str = Header("")):
    if not config.ADMIN_KEY or x_admin_key != config.ADMIN_KEY:
        raise HTTPException(403, "Admin key required.")
    mid = db.run("INSERT INTO mentors(name,role,bio,expertise,price,rating,slots,qualification) VALUES (?,?,?,?,?,?,?,?)",
                 (m.name, m.role, m.bio, json.dumps(m.expertise), m.price, m.rating, json.dumps(m.slots), m.qualification), write=True)
    return {"id": mid}
