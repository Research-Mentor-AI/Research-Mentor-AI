"""Manual UPI verification and Airtable/email delivery."""
import datetime as dt
import hmac, os, smtplib, sqlite3, ssl
from email.message import EmailMessage
from zoneinfo import ZoneInfo
import httpx
from fastapi import APIRouter, Depends, HTTPException, Header
from pydantic import BaseModel
from .. import auth, db, config
from .mentors import BookIn, checked_slot

router = APIRouter(prefix='/api/payments', tags=['payments'])

def env(k): return os.getenv(k, '')

class UpiPayment(BookIn):
    utr: str

@router.post('/upi')
def submit_payment(b: UpiPayment, user=Depends(auth.current_user)):
    import re
    utr = b.utr.strip()
    if not re.fullmatch(r'[0-9]{12}', utr):
        raise HTTPException(422, 'Enter a 12-digit UPI reference.')
    m = checked_slot(b)
    if m['price'] <= 0:
        raise HTTPException(422, 'Invalid mentor price.')
    # Serialize checks and insert to prevent duplicate UTRs and double bookings.
    c = db._conn()
    try:
        c.execute('BEGIN IMMEDIATE')
        existing = c.execute('SELECT * FROM bookings WHERE payment_id=?', (utr,)).fetchone()
        if existing:
            if existing['user_id'] != user['id'] or existing['mentor_id'] != b.mentor_id or existing['date'] != b.date or existing['slot'] != b.slot:
                raise HTTPException(409, 'Reference already submitted.')
            bid = existing['id']
        else:
            bid = c.execute("INSERT INTO bookings(user_id,mentor_id,date,slot,note,status,amount,payment_id) VALUES (?,?,?,?,?,'pending_verification',?,?)", (user['id'],b.mentor_id,b.date,b.slot,b.note[:500],m['price']*100,utr)).lastrowid
        c.commit()
    except sqlite3.IntegrityError:
        raise HTTPException(409, 'Slot already reserved. Contact support if you paid.')
    finally:
        c.close()
    booking = db.run('SELECT * FROM bookings WHERE id=?',(bid,),one=True)
    return {'id':bid,'status':booking['status'],**deliver(booking,user)}

def deliver(b, user):
    m = db.run('SELECT name FROM mentors WHERE id=?',(b['mentor_id'],),one=True)
    fields = {'Booking ID':str(b['id']),'Name':user['name'],'Email':user['email'],'Mentor':m['name'],'Date':b['date'],'Time':b['slot'],'Amount':b['amount']/100,'Payment ID':b['payment_id'],'Status':'Confirmed' if b['status']=='confirmed' else 'Pending Verification','Note':b['note']}
    if not b['airtable_synced'] and all(env(k) for k in ('AIRTABLE_TOKEN','AIRTABLE_BASE_ID','AIRTABLE_TABLE_ID')):
        try:
            from urllib.parse import quote
            r=httpx.patch(f"https://api.airtable.com/v0/{quote(env('AIRTABLE_BASE_ID'),safe='')}/{quote(env('AIRTABLE_TABLE_ID'),safe='')}",headers={'Authorization':'Bearer '+env('AIRTABLE_TOKEN')},json={'performUpsert':{'fieldsToMergeOn':['Booking ID']},'records':[{'fields':fields}]},timeout=15)
            r.raise_for_status(); db.run('UPDATE bookings SET airtable_synced=1 WHERE id=?',(b['id'],),write=True)
        except httpx.HTTPError: pass
    if b['status']=='confirmed' and not b['email_sent'] and all(env(k) for k in ('SMTP_HOST','SMTP_USER','SMTP_PASSWORD','SMTP_FROM')):
        try:
            msg=EmailMessage(); msg['From']=env('SMTP_FROM'); msg['To']=user['email']; msg['Subject']=f"Mentor booking confirmed #{b['id']}"
            msg.set_content(f"Hello {user['name']},\nYour one-hour session with {m['name']} is confirmed for {b['date']} at {b['slot']} (IST).\nPaid: INR {b['amount']/100:.2f}\nBooking reference: {b['id']}")
            with smtplib.SMTP(env('SMTP_HOST'),int(env('SMTP_PORT') or '587'),timeout=15) as s:
                s.starttls(context=ssl.create_default_context()); s.login(env('SMTP_USER'),env('SMTP_PASSWORD')); s.send_message(msg)
            db.run('UPDATE bookings SET email_sent=1 WHERE id=?',(b['id'],),write=True)
        except (OSError, smtplib.SMTPException, ValueError): pass
    r=db.run('SELECT email_sent,airtable_synced FROM bookings WHERE id=?',(b['id'],),one=True)
    return dict(r)

@router.post('/{bid}/approve')
def approve(bid: int, x_admin_key: str = Header('')):
    if not config.ADMIN_KEY or not hmac.compare_digest(x_admin_key, config.ADMIN_KEY):
        raise HTTPException(403, 'Admin key required.')
    b = db.run('SELECT * FROM bookings WHERE id=?',(bid,),one=True)
    if not b or b['status'] not in ('pending_verification','confirmed'):
        raise HTTPException(404, 'Booking not found.')
    db.run("UPDATE bookings SET status='confirmed',airtable_synced=0 WHERE id=? AND status='pending_verification'",(bid,),write=True)
    b = db.run('SELECT * FROM bookings WHERE id=?',(bid,),one=True)
    user = db.run('SELECT * FROM users WHERE id=?',(b['user_id'],),one=True)
    return {'id':bid,'status':'confirmed',**deliver(b,user)}

@router.post('/{bid}/retry')
def retry(bid:int,user=Depends(auth.current_user)):
    b=db.run("SELECT * FROM bookings WHERE id=? AND user_id=? AND status='confirmed'",(bid,user['id']),one=True)
    if not b: raise HTTPException(404,'Confirmed booking not found.')
    return deliver(b,user)
