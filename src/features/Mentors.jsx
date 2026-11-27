import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, CalendarDays, CheckCircle2, Search, ShieldCheck, Star, Users, X } from 'lucide-react';
import { SectionLabel, PageHero } from '../components/ui';
import { api } from '../api/client';

const GUIDE = { what: 'Connects you with research mentors for feedback on your gap, experiment plan or paper draft.', steps: [['Browse mentors', 'Search by name or expertise.'], ['Add a slot', 'Pick a date and a time that suits you.'], ['Confirm your details', 'Say what you want help with and confirm.'], ['Meet your mentor', 'Get a review and clear next steps.']] };
const today = () => new Intl.DateTimeFormat('en-CA', {timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const maxDate = () => { const d = new Date(today()+'T00:00:00Z'); d.setUTCDate(d.getUTCDate()+60); return d.toISOString().slice(0,10); };

export function Mentors({ user, notify }) {
  const [mentors, setMentors] = useState(null); const [error, setError] = useState(''); const [bookings, setBookings] = useState([]);
  const [q, setQ] = useState(''); const [exp, setExp] = useState('All');
  const [mentor, setMentor] = useState(null); const [step, setStep] = useState('slot'); const [date, setDate] = useState(today); const [slots, setSlots] = useState([]); const [slot, setSlot] = useState(null);
  const [note, setNote] = useState(''); const [busy, setBusy] = useState(false); const [formError, setFormError] = useState('');
  const [utr,setUtr] = useState('');
  const reload = () => api.mentors.mine().then(r => setBookings(r.bookings)).catch(() => {});
  useEffect(() => { api.mentors.list().then(r => setMentors(r.mentors)).catch(e => setError(e.message)); reload(); }, []);
  useEffect(() => { if (!mentor || !date) return; let alive=true; setSlot(null); setSlots([]); setFormError(''); api.mentors.slots(mentor.id,date).then(r => {if(alive)setSlots(r.slots)}).catch(e => {if(alive)setFormError(e.message)}); return ()=>{alive=false}; }, [mentor,date]);

  const chips = ['All', ...new Set((mentors || []).flatMap(m => m.expertise))];
  const shown = (mentors || []).filter(m => (exp === 'All' || m.expertise.includes(exp)) && `${m.name} ${m.role} ${m.expertise.join(' ')}`.toLowerCase().includes(q.toLowerCase()));
  const open = (m) => { setMentor(m); setStep('slot'); setDate(today()); setUtr(''); setSlot(null); setNote(''); setFormError(''); };
  const confirm = async () => {
    setBusy(true); setFormError('');
    try {
      const result = await api.mentors.submitPayment({mentor_id:mentor.id,date,slot,note,utr:utr.trim()});
      notify(result.airtable_synced ? 'Payment submitted. Awaiting verification.' : 'Payment submitted locally. Awaiting verification and Airtable sync.');
      setMentor(null); reload();
    } catch(e){setFormError(e.message);} finally{setBusy(false);}
  };
  return <>
    <PageHero icon={Users} tone="rose" guide={GUIDE} chips={['Research mentors', 'Add a slot', 'Gap, plan & draft reviews']} title="My mentors" description="Find a research mentor for gap, experiment-plan or draft review." />
    <div className="mentor-toolbar"><div className="search-box"><Search size={16} /><input value={q} onChange={e => setQ(e.target.value)} placeholder="Search mentors or expertise..." /></div><div className="filter-chips">{chips.map(f => <button className={exp === f ? 'selected' : ''} onClick={() => setExp(f)} key={f}>{f}</button>)}</div></div>
    {error && <div className="panel error-box">{error}</div>}
    {mentors && !mentors.length && <div className="panel empty-state"><Users size={26} /><strong>No mentors available yet</strong><span>Mentors will appear here as soon as they join the platform.</span></div>}
    <div className="mentor-grid">{shown.map(m => <article className="mentor-card" key={m.id}><div className="mentor-avatar">{m.initials}</div><span className="verified">Research mentor</span><h3>{m.name}</h3><p>{m.role}</p><p><strong>Qualification:</strong> {m.qualification || "Not provided"}</p><p>{m.bio}</p><div className="rating">{m.rating != null && <><Star size={13} fill="currentColor" /> {m.rating} <span>· </span></>}<span>₹{m.price}/hour</span></div><div className="mentor-tags">{m.expertise.map(e => <span key={e}>{e}</span>)}</div><div className="mentor-actions"><button className="secondary-btn" onClick={() => open(m)}><CalendarDays size={14} /> Book mentor</button></div></article>)}</div>
    {mentors && mentors.length > 0 && !shown.length && <div className="panel empty-state"><span>No mentors match your search.</span></div>}
    <section className="upcoming panel"><div><SectionLabel>UPCOMING SESSIONS</SectionLabel><h3>{bookings.length ? `${bookings.length} upcoming session${bookings.length === 1 ? '' : 's'}` : 'No upcoming sessions yet'}</h3></div>
      {bookings.map(b => { const d = new Date(b.date + 'T00:00'); return <div className="upcoming-session" key={b.id}><div className="date-tile"><strong>{d.getDate()}</strong><span>{d.toLocaleString('en', { month: 'short' }).toUpperCase()}</span></div><div><strong>{b.mentor}</strong><span>{d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}, {b.slot}{b.note ? ` · ${b.note}` : ''}</span></div>{b.status === 'pending_verification' ? <span>Pending verification</span> : <button className="text-btn" onClick={()=>api.mentors.retry(b.id).then(r=>{notify(r.email_sent && r.airtable_synced ? "Delivery complete" : "Delivery still pending");reload()}).catch(e=>notify(e.message))}>{b.email_sent && b.airtable_synced ? "Confirmed" : "Retry email / sync"}</button>}</div>; })}</section>
    {mentor && <div className="modal-overlay"><div className="booking-modal" role="dialog" aria-modal="true" aria-label="Book mentor">
      <div className="modal-head"><div><SectionLabel>{step === 'slot' ? 'ADD A SLOT' : 'PAYMENT DETAILS'}</SectionLabel><h3>{mentor.name}</h3><p>₹{mentor.price}/hour</p></div><button className="icon-button" disabled={busy} onClick={() => setMentor(null)}><X size={18} /></button></div>
      {step === 'slot' ? <>
        <label className="field"><span>Choose a date (India Standard Time)</span><input type="date" min={today()} max={maxDate()} value={date} onChange={e=>{setSlot(null);setDate(e.target.value)}} /></label>
        <div className="slot-label">Available times (IST)</div>
        <div className="slot-grid">{slots.map(s => <button key={s.time} disabled={s.booked} className={slot === s.time ? 'selected' : ''} onClick={() => setSlot(s.time)}>{s.booked ? `${s.time} · taken` : s.time}</button>)}</div>
        {formError && <p className="auth-error">{formError}</p>}
        <button className="primary-btn full" disabled={!slot} onClick={() => setStep('details')}>Continue to payment <ArrowRight size={15} /></button></> : <>
        <div className="booking-summary"><strong>{mentor.name}</strong><span>{mentor.role}</span><span>{date} · {slot} · 1 hour · ₹{mentor.price}</span></div>
        <div className="form-grid"><input value={user.name} readOnly aria-label="Name" /><input value={user.email} readOnly aria-label="Email" /></div>
        <textarea className="note-box" rows={3} maxLength={500} value={note} onChange={e => setNote(e.target.value)} placeholder="What would you like help with? (optional)" />
        {formError && <p className="auth-error">{formError}</p>}
        <div style={{textAlign:'center'}}>
          <strong>Pay ₹{mentor.price}</strong>
          <img src={`${import.meta.env.BASE_URL}upi-qr.jpeg`} alt="PhonePe payment QR" style={{display:'block',width:220,maxWidth:'100%',margin:'12px auto'}} />
          <p>UPI ID: 9728115355@axl</p>
          <a href={`upi://pay?pa=9728115355%40axl&pn=Mayank%20Goyal&am=${mentor.price}&cu=INR`}>Open UPI app</a>
          <p>Verify the recipient and enter the exact amount. Payment is manually verified.</p>
        </div>
        <label className="field"><span>UPI transaction reference (12 digits)</span><input inputMode="numeric" maxLength={12} value={utr} onChange={e=>setUtr(e.target.value.replace(/\D/g,''))} /></label>
        <button className="primary-btn full" disabled={busy || !/^\d{12}$/.test(utr)} onClick={confirm}>{busy ? 'Submitting…' : 'Submit payment details'}</button>
        <button className="text-btn full" disabled={busy} onClick={() => setStep('slot')}>Back to slots</button></>}
    </div></div>}
  </>;
}