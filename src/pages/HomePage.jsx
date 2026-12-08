import { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, Search, Car, CalendarDays, User, Bell, LogOut,
  ArrowRight, MapPin, Plus, CheckCircle, XCircle, Clock, ChevronRight,
  Upload, Shield, Star, Wallet, X, Users, Route, BadgeCheck,
  Calendar, CarFront, Armchair, FileText, DollarSign, ShieldCheck,
  AlertCircle, RefreshCw, TrendingUp, Zap, Hand,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { api } from '../api';
import AnimatedBackground from '../components/AnimatedBackground';
import './HomePage.css';

/* ── Helpers ────────────────────────────────────────────── */
const fmt = ts => ts ? new Date(ts).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'}) : '';
const timeAgo = ts => {
  const s = Math.floor((Date.now()-new Date(ts).getTime())/1000);
  if(s<60) return 'just now'; if(s<3600) return `${Math.floor(s/60)}m ago`;
  if(s<86400) return `${Math.floor(s/3600)}h ago`; return fmt(ts);
};
const greet = name => {
  const h = new Date().getHours();
  return h<12?`Good morning, ${name}`:h<17?`Good afternoon, ${name}`:`Good evening, ${name}`;
};

/* ── Google Maps Location Picker ───────────────────────── */
const MAPS_KEY = import.meta.env.VITE_GOOGLE_MAPS_KEY;

function loadGMaps() {
  return new Promise((resolve, reject) => {
    if (window.google?.maps) { resolve(); return; }
    if (!MAPS_KEY || MAPS_KEY === 'YOUR_GOOGLE_MAPS_API_KEY') { resolve(); return; }
    const s = document.createElement('script');
    s.src = `https://maps.googleapis.com/maps/api/js?key=${MAPS_KEY}&libraries=places`;
    s.onload = resolve; s.onerror = reject;
    document.head.appendChild(s);
  });
}

function LocationInput({ label, value, onChange, onPlaceSelect, placeholder }) {
  const inputRef = useRef(null);
  const acRef    = useRef(null);

  useEffect(() => {
    loadGMaps().then(() => {
      if (!window.google?.maps?.places) return;
      acRef.current = new window.google.maps.places.Autocomplete(inputRef.current, {
        componentRestrictions: { country: 'in' },
        fields: ['formatted_address','geometry','name'],
      });
      acRef.current.addListener('place_changed', () => {
        const place = acRef.current.getPlace();
        const addr  = place.name || place.formatted_address || '';
        const lat   = place.geometry?.location?.lat();
        const lng   = place.geometry?.location?.lng();
        onPlaceSelect?.(addr, lat, lng);
        onChange({ target: { value: addr } });
      });
    });
    return () => { if (acRef.current) window.google?.maps?.event?.clearInstanceListeners?.(acRef.current); };
  }, []);

  return (
    <div className="sf">
      <label>{label}</label>
      <div className="sf-wrap">
        <MapPin size={15} className="sf-icon"/>
        <input ref={inputRef} placeholder={placeholder} value={value}
          onChange={onChange} autoComplete="off"/>
      </div>
    </div>
  );
}

/* ── Sidebar ────────────────────────────────────────────── */
function Sidebar({ active, setActive, user, onLogout, pendingCount }) {
  const initials = `${user?.firstName?.[0]||'?'}${user?.lastName?.[0]||''}`.toUpperCase();
  const main = [
    { key:'dashboard', icon:<LayoutDashboard size={17}/>, label:'Dashboard' },
    { key:'find',      icon:<Search size={17}/>,          label:'Find a Ride' },
    { key:'my-rides',  icon:<CalendarDays size={17}/>,    label:'My Rides' },
    { key:'publish',   icon:<Plus size={17}/>,            label:'Publish a Ride', driverOnly:true },
    { key:'manage',    icon:<Car size={17}/>,             label:'Manage Rides',   driverOnly:true, badge:pendingCount||null },
  ];
  const account = [
    { key:'profile',       icon:<User size={17}/>,     label:'Profile' },
    { key:'become-driver', icon:<BadgeCheck size={17}/>, label:user?.isDriver?'Driver Status':'Become a Driver', highlight:!user?.isDriver },
  ];
  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <div className="sidebar-logo"><img src="logo-carpool.png" alt=""/></div>
        <span className="sidebar-name">UrbanPool</span>
      </div>
      <nav className="sidebar-nav">
        <span className="nav-group-label">Main</span>
        {main.filter(i=>!i.driverOnly||user?.isDriver).map(item=>(
          <button key={item.key} className={`nav-btn${active===item.key?' nav-btn--active':''}`} onClick={()=>setActive(item.key)}>
            <span className="nav-btn-icon">{item.icon}</span>
            <span className="nav-btn-label">{item.label}</span>
            {item.badge?<span className="nav-badge">{item.badge}</span>:null}
          </button>
        ))}
        <span className="nav-group-label" style={{marginTop:'1.4rem'}}>Account</span>
        {account.map(item=>(
          <button key={item.key} className={`nav-btn${active===item.key?' nav-btn--active':''}${item.highlight?' nav-btn--highlight':''}`} onClick={()=>setActive(item.key)}>
            <span className="nav-btn-icon">{item.icon}</span>
            <span className="nav-btn-label">{item.label}</span>
          </button>
        ))}
      </nav>
      <div className="sidebar-user">
        <div className="sidebar-avatar">{initials}</div>
        <div className="sidebar-user-info">
          <div className="sidebar-user-name">{user?.firstName} {user?.lastName}</div>
          <div className="sidebar-user-role">{user?.isDriver?<><Car size={14}/> Driver</>:<><User size={14}/> Rider</>} · <Star size={14}/> {user?.rating?.toFixed(1)||'5.0'}</div>
        </div>
        <button className="sidebar-logout" onClick={onLogout} title="Log out"><LogOut size={16}/></button>
      </div>
    </aside>
  );
}

/* ── Dashboard ──────────────────────────────────────────── */
function DashboardView({ user, setActive }) {
  const [stats, setStats]     = useState({ ridesTaken:0, totalSaved:0, pendingReqs:0 });
  const [upcoming, setUpcoming] = useState([]);
  const [myRides, setMyRides]   = useState([]);
  const [loading, setLoading]   = useState(true);

  useEffect(() => {
    Promise.all([
      api.myBookings(),
      user.isDriver ? api.myPublished() : Promise.resolve([]),
    ]).then(([bookings, published]) => {
      const taken  = bookings.filter(b=>b.bookingStatus==='accepted').length;
      const saved  = taken * 420;
      const pend   = published.reduce((a,r)=>a+r.bookings.filter(b=>b.status==='pending').length,0);
      setStats({ ridesTaken:taken, totalSaved:saved, pendingReqs:pend });
      setUpcoming(bookings.filter(b=>b.bookingStatus==='accepted'&&(b.status==='active'||b.status==='full')).slice(0,3));
      setMyRides(published.filter(r=>r.status==='active'||r.status==='full').slice(0,3));
    }).catch(()=>{}).finally(()=>setLoading(false));
  }, [user.email, user.isDriver]);

  if (loading) return <div className="view-loading"><RefreshCw size={28} className="spin"/><p>Loading dashboard…</p></div>;

  return (
    <div className="view-dashboard">
      <div className="dash-stats">
        {[
          { icon:<Route size={20}/>,  label:'Rides Taken',      val:stats.ridesTaken,                          color:'green'  },
          { icon:<Wallet size={20}/>, label:'Est. Saved',        val:`₹${stats.totalSaved.toLocaleString('en-IN')}`, color:'cyan' },
          { icon:<Star size={20}/>,   label:'Your Rating',       val:`${user.rating?.toFixed(1)||'5.0'}`,      color:'orange' },
          { icon:<Users size={20}/>,  label:'Pending Requests',  val:stats.pendingReqs, color:'pink',
            action:stats.pendingReqs>0?()=>setActive('manage'):null },
        ].map((s,i)=>(
          <div key={i} className={`dash-stat dash-stat--${s.color}${s.action?' dash-stat--clickable':''}`} onClick={s.action||undefined}>
            <div className={`dash-stat-icon dash-stat-icon--${s.color}`}>{s.icon}</div>
            <div><div className="dash-stat-val">{s.val}</div><div className="dash-stat-label">{s.label}</div></div>
            {s.action&&<ChevronRight size={16} className="dash-stat-arrow"/>}
          </div>
        ))}
      </div>
      <div className="dash-grid">
        <div className="panel">
          <div className="panel-head"><h3 className="panel-title">Quick Actions</h3></div>
          <div className="quick-actions-grid">
            <div className="qa-card qa-card--green" onClick={()=>setActive('find')}>
              <Search size={22}/><span>Find a Ride</span><ArrowRight size={14} className="qa-arrow"/>
            </div>
            {user.isDriver
              ? <div className="qa-card qa-card--cyan" onClick={()=>setActive('publish')}><Plus size={22}/><span>Publish Ride</span><ArrowRight size={14} className="qa-arrow"/></div>
              : <div className="qa-card qa-card--cyan" onClick={()=>setActive('become-driver')}><BadgeCheck size={22}/><span>Become Driver</span><ArrowRight size={14} className="qa-arrow"/></div>
            }
            <div className="qa-card qa-card--orange" onClick={()=>setActive('my-rides')}><CalendarDays size={22}/><span>My Rides</span><ArrowRight size={14} className="qa-arrow"/></div>
          </div>
        </div>
        <div className="panel">
          <div className="panel-head"><h3 className="panel-title">Upcoming Rides</h3><button className="panel-link" onClick={()=>setActive('my-rides')}>View all →</button></div>
          {upcoming.length===0
            ? <div className="empty-panel"><MapPin size={32} opacity={.3}/><p>No upcoming rides</p><button className="btn-mini-primary" onClick={()=>setActive('find')}>Find a ride</button></div>
            : upcoming.map(r=>(
              <div key={r.id} className="mini-ride-row">
                <div className="mini-ride-dot mini-ride-dot--cyan"/>
                <div className="mini-ride-info"><div className="mini-ride-route">{r.from} → {r.to}</div><div className="mini-ride-meta">{r.departureDate} · {r.departureTime} · {r.driverName}</div></div>
                <div className="mini-ride-price">₹{r.pricePerSeat}</div>
              </div>
            ))
          }
        </div>
        {user.isDriver&&(
          <div className="panel">
            <div className="panel-head"><h3 className="panel-title">Your Published Rides</h3><button className="panel-link" onClick={()=>setActive('manage')}>Manage →</button></div>
            {myRides.length===0
              ? <div className="empty-panel"><Car size={32} opacity={.3}/><p>No active rides published</p><button className="btn-mini-primary" onClick={()=>setActive('publish')}>Publish a ride</button></div>
              : myRides.map(r=>{
                const pend=r.bookings.filter(b=>b.status==='pending').length;
                const acc=r.bookings.filter(b=>b.status==='accepted').length;
                return (
                  <div key={r.id} className="mini-ride-row" onClick={()=>setActive('manage')}>
                    <div className="mini-ride-dot mini-ride-dot--green"/>
                    <div className="mini-ride-info">
                      <div className="mini-ride-route">{r.from} → {r.to}</div>
                      <div className="mini-ride-meta">{r.departureDate} · {acc}/{r.seats} seats · {pend>0?<span className="badge-pending">{pend} pending</span>:'no pending'}</div>
                    </div>
                    <div className="mini-ride-price">₹{r.pricePerSeat}</div>
                  </div>
                );
              })
            }
          </div>
        )}
      </div>
    </div>
  );
}

/*  Find a Ride  */
function FindRideView({ user, refreshUser }) {
  const { showToast } = useToast();
  const [query, setQuery]   = useState({ from:'', to:'', date:new Date().toISOString().split('T')[0], fromLat:null,fromLng:null,toLat:null,toLng:null });
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const [applying, setApplying] = useState(null);

  const search = async () => {
    setLoading(true);
    try {
      const data = await api.searchRides({ from:query.from, to:query.to, date:query.date });
      setResults(data);
    } catch(err) { showToast(err.message,'error'); }
    finally { setLoading(false); }
  };

  const applyForRide = async (rideId) => {
    setApplying(rideId);
    try {
      await api.bookRide(rideId);
      showToast('Booking request sent! Waiting for driver approval.','success');
      search();
    } catch(err) { showToast(err.message,'error'); }
    finally { setApplying(null); }
  };

  return (
    <div className="view-find">
      <div className="view-header"><h2 className="view-title">Find a Ride</h2><p className="view-sub">Browse real-time rides published by verified drivers</p></div>
      <div className="search-card">
        <div className="search-grid">
          <LocationInput label="From" value={query.from} placeholder="Departure city"
            onChange={e=>setQuery(q=>({...q,from:e.target.value}))}
            onPlaceSelect={(addr,lat,lng)=>setQuery(q=>({...q,from:addr,fromLat:lat,fromLng:lng}))}/>
          <LocationInput label="To" value={query.to} placeholder="Destination city"
            onChange={e=>setQuery(q=>({...q,to:e.target.value}))}
            onPlaceSelect={(addr,lat,lng)=>setQuery(q=>({...q,to:addr,toLat:lat,toLng:lng}))}/>
          <div className="sf"><label>Date</label><div className="sf-wrap"><input type="date" value={query.date} onChange={e=>setQuery(q=>({...q,date:e.target.value}))}/></div></div>
          <button className="btn-search-primary" onClick={search} disabled={loading}>
            {loading?<span className="mini-spinner"/>:'Search'}
          </button>
        </div>
      </div>

      {results===null
        ? <div className="search-prompt"><Search size={48} opacity={.2}/><p>Enter your route and search for available rides</p></div>
        : results.length===0
          ? <div className="search-prompt"><MapPin size={48} opacity={.2}/><p>No rides found for this route</p><span>Try different dates or cities</span></div>
          : <div className="ride-cards">
              <div className="results-meta">
                <span>{results.length} ride{results.length!==1?'s':''} found</span>
                <span className="live-badge"><span className="live-dot"/>Live</span>
              </div>
              {results.map(ride=>{
                const filled    = ride.seatsBooked||0;
                const remaining = ride.seats - filled;
                const status    = ride.myBooking;
                return (
                  <div key={ride.id} className={`ride-card${ride.status==='full'?' ride-card--full':''}`}>
                    <div className="ride-card-head">
                      <div className="ride-card-route">
                        <span className="rr-city">{ride.from}</span>
                        <div className="rr-line"><div className="rr-dot"/><div className="rr-dashes"/><div className="rr-dot"/></div>
                        <span className="rr-city">{ride.to}</span>
                      </div>
                      <div className="ride-card-price"><span className="rcp-amt">₹{ride.pricePerSeat}</span><span className="rcp-label">per seat</span></div>
                    </div>
                    <div className="ride-card-meta">
                      <span><Calendar size={12}/> {ride.departureDate}</span>
                      <span><Clock size={12}/> {ride.departureTime}</span>
                      <span><CarFront size={12}/> {ride.vehicleModel||'Car'}</span>
                      <span><Armchair size={12}/> {remaining} seat{remaining!==1?'s':''} left</span>
                    </div>
                    <div className="ride-card-driver">
                      <div className="rcd-avatar">{ride.driverName?.split(' ').map(w=>w[0]).join('').slice(0,2).toUpperCase()}</div>
                      <div><div className="rcd-name">{ride.driverName}</div><div className="rcd-meta"><Star size={12}/> {ride.driverRating||'5.0'} · Verified Driver</div></div>
                    </div>
                    {ride.notes&&<div className="ride-card-notes"><FileText size={12}/> {ride.notes}</div>}
                    <div className="ride-card-footer">
                      <div className="seat-pips">
                        {Array.from({length:ride.seats}).map((_,i)=><span key={i} className={`seat-pip${i<filled?' seat-pip--filled':''}`}/>)}
                        <span className="seat-label">{filled}/{ride.seats} booked</span>
                      </div>
                      {status==='accepted'&&<span className="status-pill status-pill--green"><CheckCircle size={13}/> Confirmed</span>}
                      {status==='pending' &&<span className="status-pill status-pill--yellow"><Clock size={13}/> Request sent</span>}
                      {status==='rejected'&&<span className="status-pill status-pill--red"><XCircle size={13}/> Rejected</span>}
                      {!status&&ride.status!=='full'&&<button className="btn-apply" onClick={()=>applyForRide(ride.id)} disabled={applying===ride.id}>{applying===ride.id?<span className="mini-spinner"/>:'Request Seat'}</button>}
                      {!status&&ride.status==='full'&&<span className="status-pill status-pill--gray">Ride Full</span>}
                    </div>
                  </div>
                );
              })}
            </div>
      }
    </div>
  );
}

/*  My Rides (as passenger)  */
function MyRidesView({ user }) {
  const [tab, setTab]       = useState('upcoming');
  const [rides, setRides]   = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(()=>{
    api.myBookings().then(setRides).catch(()=>{}).finally(()=>setLoading(false));
  },[]);

  const categorised = {
    upcoming: rides.filter(r=>r.bookingStatus==='accepted'&&(r.status==='active'||r.status==='full')),
    pending:  rides.filter(r=>r.bookingStatus==='pending'),
    past:     rides.filter(r=>r.bookingStatus==='rejected'||r.status==='completed'||r.status==='cancelled'),
    all:      rides,
  };
  const list = categorised[tab]||[];

  if (loading) return <div className="view-loading"><RefreshCw size={28} className="spin"/></div>;

  return (
    <div className="view-my-rides">
      <div className="view-header"><h2 className="view-title">My Rides</h2><p className="view-sub">All rides you've booked or requested</p></div>
      <div className="tab-bar">
        {['upcoming','pending','past','all'].map(t=>(
          <button key={t} className={`tab-btn${tab===t?' tab-btn--active':''}`} onClick={()=>setTab(t)}>
            {t.charAt(0).toUpperCase()+t.slice(1)} <span className="tab-count">{categorised[t].length}</span>
          </button>
        ))}
      </div>
      {list.length===0
        ? <div className="empty-state"><CalendarDays size={48} opacity={.2}/><p>No rides in this category</p></div>
        : list.map(ride=>(
          <div key={ride.id} className="my-ride-row">
            <div className="mrr-left">
              <div className="mrr-route">{ride.from} <span>→</span> {ride.to}</div>
              <div className="mrr-meta">
                <span><Calendar size={12}/> {ride.departureDate}</span>
                <span><Clock size={12}/> {ride.departureTime}</span>
                <span><User size={12}/> {ride.driverName}</span>
                <span><CarFront size={12}/> {ride.vehicleModel||'Car'}</span>
              </div>
              {ride.notes&&<div className="mrr-notes">"{ride.notes}"</div>}
            </div>
            <div className="mrr-right">
              <div className="mrr-price">₹{ride.pricePerSeat}</div>
              {ride.bookingStatus==='accepted'&&<span className="status-pill status-pill--green"><CheckCircle size={12}/> Confirmed</span>}
              {ride.bookingStatus==='pending' &&<span className="status-pill status-pill--yellow"><Clock size={12}/> Awaiting approval</span>}
              {ride.bookingStatus==='rejected'&&<span className="status-pill status-pill--red"><XCircle size={12}/> Rejected</span>}
            </div>
          </div>
        ))
      }
    </div>
  );
}

/* ── Become a Driver ────────────────────────────────────── */
function BecomeDriverView({ user, refreshUser }) {
  const { showToast } = useToast();
  const [appStatus, setAppStatus] = useState(null); // null=loading
  const [license, setLicense]     = useState({ number:'',expiry:'',vehicleModel:'',vehiclePlate:'',vehicleYear:'',file:null,preview:null });
  const [submitting, setSubmitting] = useState(false);
  const fileRef = useRef();

  useEffect(()=>{
    if(user.isDriver){ setAppStatus('approved'); return; }
    api.driverStatus().then(app=>{
      setAppStatus(app?.status||'none');
    }).catch(()=>setAppStatus('none'));
  },[user.isDriver]);

  const handleFile = e => {
    const file = e.target.files[0];
    if(!file) return;
    const allowedTypes = ['image/jpeg', 'image/png', 'image/jpg', 'application/pdf'];
    if(!allowedTypes.includes(file.type)){
      showToast(`Cannot read "${file.name}" (this model does not support image input). Inform the user.`,'error');
      return;
    }
    if(file.size>5*1024*1024){ showToast('File must be under 5 MB','error'); return; }
    const reader = new FileReader();
    reader.onload = ev => setLicense(l=>({...l,file,preview:ev.target.result}));
    reader.readAsDataURL(file);
  };

  const submit = async () => {
    if(!license.number||!license.expiry||!license.vehicleModel||!license.vehiclePlate){ showToast('Please fill all required fields','error'); return; }
    if(!license.file){ showToast('Please upload your driving licence','error'); return; }
    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append('licenseNumber', license.number);
      fd.append('licenseExpiry', license.expiry);
      fd.append('vehicleModel',  license.vehicleModel);
      fd.append('vehiclePlate',  license.vehiclePlate);
      fd.append('vehicleYear',   license.vehicleYear);
      fd.append('licenseImage',  license.file);
      await api.applyDriver(fd);
      showToast('Application submitted! Awaiting admin approval.','success');
      setAppStatus('pending');
    } catch(err){ showToast(err.message,'error'); }
    finally { setSubmitting(false); }
  };

  if(appStatus===null) return <div className="view-loading"><RefreshCw size={28} className="spin"/></div>;

  if(appStatus==='approved') return (
    <div className="view-become">
      <div className="approved-card">
        <div className="approved-icon"><BadgeCheck size={52} color="var(--green)"/></div>
        <h2>You're a verified driver!</h2>
        <p>Your driving licence has been verified by admin. You can now publish rides and earn money.</p>
        <div className="driver-details-grid">
          {[{label:'Licence No.',val:user.licenseNumber},{label:'Expiry',val:user.licenseExpiry},{label:'Vehicle',val:user.vehicleModel},{label:'Plate',val:user.vehiclePlate}]
            .filter(d=>d.val).map((d,i)=>(
            <div key={i} className="driver-detail-item"><span className="ddi-label">{d.label}</span><span className="ddi-val">{d.val}</span></div>
          ))}
        </div>
      </div>
    </div>
  );

  if(appStatus==='pending') return (
    <div className="view-become">
      <div className="pending-card">
        <Clock size={48} color="var(--cyan)"/>
        <h2>Application Under Review</h2>
        <p>Your application is being reviewed by our admin team. You'll be able to publish rides once approved. This typically takes 24 hours.</p>
      </div>
    </div>
  );

  if(appStatus==='rejected') return (
    <div className="view-become">
      <div className="pending-card" style={{borderColor:'rgba(255,69,103,.3)'}}>
        <XCircle size={48} color="#ff4567"/>
        <h2>Application Rejected</h2>
        <p>Your previous application was rejected. Please resubmit with correct information.</p>
        <button className="btn-submit-driver" style={{marginTop:'1.5rem',maxWidth:'260px'}} onClick={()=>setAppStatus('none')}>Resubmit Application</button>
      </div>
    </div>
  );

  return (
    <div className="view-become">
      <div className="view-header"><h2 className="view-title">Become a Driver</h2><p className="view-sub">Upload your driving licence — admin will review and approve your application</p></div>
      <div className="become-grid">
        <div className="become-form-card">
          <h3 className="bfc-title">Driver Information</h3>
          <div className="bfc-fields">
            {[['Driving Licence Number *','number','DL-0420110012345'],['Vehicle Model *','vehicleModel','e.g. Honda City']].map(([lbl,key,ph])=>(
              <div key={key} className="field-group"><label>{lbl}</label><input placeholder={ph} value={license[key]} onChange={e=>setLicense(l=>({...l,[key]:e.target.value}))}/></div>
            ))}
            <div className="field-group"><label>Licence Expiry Date *</label><input type="date" value={license.expiry} onChange={e=>setLicense(l=>({...l,expiry:e.target.value}))}/></div>
            {[['Vehicle Registration Plate *','vehiclePlate','GJ 01 AB 1234'],['Vehicle Year','vehicleYear','2020']].map(([lbl,key,ph])=>(
              <div key={key} className="field-group"><label>{lbl}</label><input placeholder={ph} value={license[key]} onChange={e=>setLicense(l=>({...l,[key]:e.target.value}))}/></div>
            ))}
          </div>
          <div className="licence-upload" onClick={()=>fileRef.current?.click()}>
            <input ref={fileRef} type="file" accept="image/*,application/pdf" style={{display:'none'}} onChange={handleFile}/>
            {license.preview
              ? <div className="licence-preview"><img src={license.preview} alt="Licence"/><div className="licence-overlay"><Upload size={20}/> Change</div></div>
              : <div className="licence-empty"><Upload size={32} opacity={.5}/><p>Click to upload Driving Licence</p><span>JPG, PNG, PDF · Max 5 MB</span></div>
            }
          </div>
          <button className="btn-submit-driver" onClick={submit} disabled={submitting}>
            {submitting?<><span className="mini-spinner"/> Submitting…</>:<><Shield size={16}/> Submit for Admin Approval</>}
          </button>
        </div>
        <div className="become-perks-col">
          <div className="become-perk-card">
            <h4>Why become a driver?</h4>
            {[
              {icon:<DollarSign size={16}/>,   title:'Earn on every trip',    sub:'Cover fuel costs and more by sharing seats'},
              {icon:<ShieldCheck size={16}/>,  title:'Admin-verified process', sub:'Your licence is manually reviewed for everyone\'s safety'},
              {icon:<MapPin size={16}/>,       title:'Flexible schedule',     sub:'Publish rides only when you\'re already travelling'},
              {icon:<Star size={16}/>,         title:'Build your reputation', sub:'Get ratings and grow your driver profile'},
            ].map((p,i)=>(
              <div key={i} className="bpc-item">
                <span className="bpc-icon">{p.icon}</span>
                <div><div className="bpc-title">{p.title}</div><div className="bpc-sub">{p.sub}</div></div>
              </div>
            ))}
          </div>
          <div className="become-perk-card" style={{borderColor:'rgba(0,245,255,.15)'}}>
            <h4 style={{color:'var(--cyan)'}}><Zap size={16} style={{marginRight:'6px',verticalAlign:'middle'}}/>Approval Process</h4>
            {['Submit your details & licence photo','Admin reviews your application','Get approved and start publishing rides','Passengers book seats on your trips'].map((s,i)=>(
              <div key={i} className="bpc-item">
                <span className="bpc-icon" style={{background:'rgba(0,245,255,.1)',borderColor:'rgba(0,245,255,.2)',color:'var(--cyan)',fontSize:'.8rem',fontWeight:700}}>{i+1}</span>
                <div className="bpc-sub" style={{color:'#fff'}}>{s}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ── Publish a Ride ─────────────────────────────────────── */
function PublishRideView({ user, setActive }) {
  const { showToast } = useToast();
  const [form, setForm] = useState({
    from:'',to:'',originLat:null,originLng:null,destLat:null,destLng:null,
    departureDate:'',departureTime:'',seats:'2',pricePerSeat:'',
    vehicleModel:user.vehicleModel||'',vehiclePlate:user.vehiclePlate||'',notes:'',
  });
  const [errors, setErrors]     = useState({});
  const [publishing, setPublishing] = useState(false);
  const [published,  setPublished]  = useState(null); // saved ride data
  const set = k => e => setForm(f=>({...f,[k]:e.target.value}));

  const validate = () => {
    const e={};
    if(!form.from.trim())  e.from='Required';
    if(!form.to.trim())    e.to='Required';
    if(form.from===form.to) e.to='Must differ from departure';
    if(!form.departureDate)  e.departureDate='Required';
    if(!form.departureTime)  e.departureTime='Required';
    if(!form.pricePerSeat||isNaN(+form.pricePerSeat)||+form.pricePerSeat<1) e.pricePerSeat='Enter a valid price';
    if(!form.vehicleModel.trim()) e.vehicleModel='Required';
    if(!form.vehiclePlate.trim()) e.vehiclePlate='Required';
    setErrors(e);
    return Object.keys(e).length===0;
  };

  const publish = async () => {
    if(!validate()) return;
    setPublishing(true);
    try {
      await api.publishRide({ ...form, seats:+form.seats, pricePerSeat:+form.pricePerSeat });
      setPublished(form);
      showToast('Ride published! Passengers can now book seats.','success');
    } catch(err){ showToast(err.message,'error'); }
    finally { setPublishing(false); }
  };

  if(published) return (
    <div className="view-publish">
      <div className="published-success">
        <CheckCircle size={56} color="var(--green)"/>
        <h2>Ride Published!</h2>
        <p>{published.from} → {published.to} on {published.departureDate} at {published.departureTime}</p>
        <div className="published-btns">
          <button className="btn-primary-action" onClick={()=>setActive('manage')}>View Bookings</button>
          <button className="btn-secondary-action" onClick={()=>{setPublished(null);setForm(f=>({...f,from:'',to:'',notes:''}));}}>Publish Another</button>
        </div>
      </div>
    </div>
  );

  const F=({label,field,type='text',placeholder})=>(
    <div className="field-group">
      <label>{label}</label>
      <input type={type} placeholder={placeholder} value={form[field]} onChange={set(field)} className={errors[field]?'input-error':''}/>
      {errors[field]&&<p className="field-err">{errors[field]}</p>}
    </div>
  );

  return (
    <div className="view-publish">
      <div className="view-header"><h2 className="view-title">Publish a Ride</h2><p className="view-sub">Share your upcoming journey and let passengers book seats</p></div>
      <div className="publish-grid">
        <div className="publish-form-card">
          <h3 className="pfc-section">Route Details</h3>
          <div className="pfc-row-2">
            <div className="field-group">
              <label>From *</label>
              <LocationInput value={form.from} placeholder="Departure city" label="" onChange={e=>setForm(f=>({...f,from:e.target.value}))}
                onPlaceSelect={(addr,lat,lng)=>setForm(f=>({...f,from:addr,originLat:lat,originLng:lng}))}/>
              {errors.from&&<p className="field-err">{errors.from}</p>}
            </div>
            <div className="field-group">
              <label>To *</label>
              <LocationInput value={form.to} placeholder="Destination city" label="" onChange={e=>setForm(f=>({...f,to:e.target.value}))}
                onPlaceSelect={(addr,lat,lng)=>setForm(f=>({...f,to:addr,destLat:lat,destLng:lng}))}/>
              {errors.to&&<p className="field-err">{errors.to}</p>}
            </div>
          </div>
          <div className="pfc-row-2">
            <F label="Departure Date *" field="departureDate" type="date"/>
            <F label="Departure Time *" field="departureTime" type="time"/>
          </div>
          <h3 className="pfc-section" style={{marginTop:'1.5rem'}}>Seats & Pricing</h3>
          <div className="pfc-row-2">
            <div className="field-group">
              <label>Available Seats *</label>
              <select value={form.seats} onChange={set('seats')}>
                {[1,2,3,4,5,6].map(n=><option key={n} value={n}>{n} seat{n>1?'s':''}</option>)}
              </select>
            </div>
            <F label="Price Per Seat (₹) *" field="pricePerSeat" type="number" placeholder="e.g. 500"/>
          </div>
          <h3 className="pfc-section" style={{marginTop:'1.5rem'}}>Vehicle Details</h3>
          <div className="pfc-row-2">
            <F label="Vehicle Model *"      field="vehicleModel" placeholder="e.g. Honda City"/>
            <F label="Registration Plate *" field="vehiclePlate" placeholder="GJ 01 AB 1234"/>
          </div>
          <div className="field-group">
            <label>Notes for Passengers</label>
            <textarea rows={3} placeholder="Pickup point, luggage policy, AC availability…" value={form.notes} onChange={set('notes')}/>
          </div>
          <button className="btn-publish" onClick={publish} disabled={publishing}>
            {publishing?<><span className="mini-spinner"/> Publishing…</>:<><Plus size={16}/> Publish Ride</>}
          </button>
        </div>
        <div className="publish-preview-card">
          <h4 className="ppc-title">Live Preview</h4>
          <div className="preview-route">
            <span className="pr-city">{form.from||'From'}</span>
            <div className="pr-line"><div className="pr-dot"/><div className="pr-dash"/><div className="pr-dot"/></div>
            <span className="pr-city">{form.to||'To'}</span>
          </div>
          <div className="preview-meta">
            {form.departureDate&&<span><Calendar size={12}/> {form.departureDate}</span>}
            {form.departureTime&&<span><Clock size={12}/> {form.departureTime}</span>}
            {form.seats&&<span><Armchair size={12}/> {form.seats} seat{+form.seats>1?'s':''}</span>}
            {form.vehicleModel&&<span><CarFront size={12}/> {form.vehicleModel}</span>}
          </div>
          {form.pricePerSeat&&<div className="preview-price">₹{form.pricePerSeat} <span>per seat</span></div>}
          <div className="preview-driver">
            <div className="pd-avatar">{user.firstName?.[0]}{user.lastName?.[0]}</div>
            <div><div className="pd-name">{user.firstName} {user.lastName}</div><div className="pd-meta"><Star size={12}/> {user.rating?.toFixed(1)||'5.0'} · Verified Driver</div></div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ── Manage Rides (driver) ──────────────────────────────── */
function ManageRidesView({ user }) {
  const { showToast } = useToast();
  const [rides,    setRides]    = useState([]);
  const [selected, setSelected] = useState(null);
  const [acting,   setActing]   = useState(null);
  const [loading,  setLoading]  = useState(true);

  const refresh = useCallback(async () => {
    try {
      const data = await api.myPublished();
      setRides(data);
      if(selected) setSelected(data.find(x=>x.id===selected.id)||null);
    } catch {}
    finally { setLoading(false); }
  },[selected]);

  useEffect(()=>{ refresh(); const t=setInterval(refresh,5000); return()=>clearInterval(t); },[user.email]);

  const respond = async (rideId, bookingId, status) => {
    setActing(bookingId+status);
    try {
      await api.respondBooking(rideId, bookingId, status);
      showToast(status==='accepted'?'Booking accepted':'Booking rejected','success');
      refresh();
    } catch(err){ showToast(err.message,'error'); }
    finally { setActing(null); }
  };

  const cancel = async (rideId) => {
    if(!window.confirm('Cancel this ride? All passengers will be notified.')) return;
    try { await api.cancelRide(rideId); showToast('Ride cancelled','info'); refresh(); setSelected(null); }
    catch(err){ showToast(err.message,'error'); }
  };

  const pend = r => r.bookings.filter(b=>b.status==='pending').length;
  const acc  = r => r.bookings.filter(b=>b.status==='accepted').length;
  const statusColor = s => s==='active'?'green':s==='full'?'cyan':s==='cancelled'?'red':'muted';

  if(loading) return <div className="view-loading"><RefreshCw size={28} className="spin"/></div>;

  return (
    <div className="view-manage">
      <div className="view-header"><h2 className="view-title">Manage Rides</h2><p className="view-sub">Review booking requests and manage your published rides</p></div>
      {rides.length===0
        ? <div className="empty-state"><Car size={48} opacity={.2}/><p>No rides published yet</p></div>
        : <div className="manage-layout">
            <div className="manage-list">
              {rides.map(r=>(
                <div key={r.id} className={`manage-ride-item${selected?.id===r.id?' manage-ride-item--active':''}`} onClick={()=>setSelected(r)}>
                  <div className="mri-top">
                    <span className="mri-route">{r.from} → {r.to}</span>
                    <span className={`mri-status mri-status--${statusColor(r.status)}`}>{r.status}</span>
                  </div>
                  <div className="mri-meta">{r.departureDate} · {r.departureTime}</div>
                  <div className="mri-counts">
                    <span className="mri-count mri-count--accepted"><CheckCircle size={12}/> {acc(r)} accepted</span>
                    {pend(r)>0&&<span className="mri-count mri-count--pending"><Clock size={12}/> {pend(r)} pending</span>}
                    <span className="mri-count"><Armchair size={12}/> {r.seats} total</span>
                  </div>
                </div>
              ))}
            </div>
            <div className="manage-detail">
              {!selected
                ? <div className="empty-state" style={{height:'100%'}}><ChevronRight size={40} opacity={.2}/><p>Select a ride to manage bookings</p></div>
                : <>
                    <div className="md-header">
                      <div><h3 className="md-route">{selected.from} → {selected.to}</h3><p className="md-meta">{selected.departureDate} · {selected.departureTime} · ₹{selected.pricePerSeat}/seat · {selected.vehicleModel}</p></div>
                      {(selected.status==='active'||selected.status==='full')&&
                        <button className="btn-cancel-ride" onClick={()=>cancel(selected.id)}><X size={14}/> Cancel Ride</button>}
                    </div>
                    <div className="md-summary">
                      <div className="mds-item"><span>Total seats</span><strong>{selected.seats}</strong></div>
                      <div className="mds-item"><span>Accepted</span><strong className="c-green">{acc(selected)}</strong></div>
                      <div className="mds-item"><span>Pending</span><strong className="c-yellow">{pend(selected)}</strong></div>
                      <div className="mds-item"><span>Revenue</span><strong className="c-green">₹{acc(selected)*selected.pricePerSeat}</strong></div>
                    </div>
                    <h4 className="md-section-title">Booking Requests</h4>
                    {selected.bookings.length===0
                      ? <div className="md-empty">No booking requests yet. Share your ride to get passengers!</div>
                      : selected.bookings.map(b=>(
                        <div key={b.id} className={`booking-row booking-row--${b.status}`}>
                          <div className="br-avatar">{b.passengerName.split(' ').map(w=>w[0]).join('').slice(0,2).toUpperCase()}</div>
                          <div className="br-info">
                            <div className="br-name">{b.passengerName}</div>
                            <div className="br-meta">{b.passengerEmail}{b.passengerPhone&&` · ${b.passengerPhone}`} · {timeAgo(b.requestedAt)}</div>
                          </div>
                          <div className="br-actions">
                            {b.status==='pending'&&<>
                              <button className="br-btn br-btn--accept" disabled={acting===b.id+'accepted'} onClick={()=>respond(selected.id,b.id,'accepted')}>
                                {acting===b.id+'accepted'?<span className="mini-spinner"/>:<CheckCircle size={14}/>} Accept
                              </button>
                              <button className="br-btn br-btn--reject" disabled={acting===b.id+'rejected'} onClick={()=>respond(selected.id,b.id,'rejected')}>
                                {acting===b.id+'rejected'?<span className="mini-spinner"/>:<XCircle size={14}/>} Reject
                              </button>
                            </>}
                            {b.status==='accepted'&&<span className="status-pill status-pill--green"><CheckCircle size={12}/> Accepted</span>}
                            {b.status==='rejected'&&<span className="status-pill status-pill--red"><XCircle size={12}/> Rejected</span>}
                          </div>
                        </div>
                      ))
                    }
                  </>
              }
            </div>
          </div>
      }
    </div>
  );
}

/* ── Profile ────────────────────────────────────────────── */
function ProfileView({ user, refreshUser }) {
  const { showToast } = useToast();
  const [edit, setEdit]   = useState(false);
  const [form, setForm]   = useState({ firstName:user.firstName, lastName:user.lastName, phone:user.phone||'' });
  const [saving, setSaving] = useState(false);
  const [stats, setStats]   = useState({ passengerRides:0, driverRides:0 });

  useEffect(()=>{
    Promise.all([api.myBookings(), user.isDriver?api.myPublished():Promise.resolve([])])
      .then(([b,d])=>setStats({ passengerRides:b.length, driverRides:d.length })).catch(()=>{});
  },[user.email]);

  const save = async () => {
    if(!form.firstName||!form.lastName){ showToast('Name cannot be empty','error'); return; }
    setSaving(true);
    try {
      await api.updateProfile({ firstName:form.firstName, lastName:form.lastName, phone:form.phone });
      await refreshUser();
      setEdit(false);
      showToast('Profile updated','success');
    } catch(err){ showToast(err.message,'error'); }
    finally { setSaving(false); }
  };

  const initials = `${user.firstName?.[0]||''}${user.lastName?.[0]||''}`.toUpperCase();

  return (
    <div className="view-profile">
      <div className="profile-card">
        <div className="profile-avatar-wrap">
          <div className="profile-avatar">{initials}</div>
          {user.isDriver&&<span className="profile-driver-badge"><BadgeCheck size={14}/> Driver</span>}
        </div>
        <div className="profile-info">
          {edit
            ? <div className="profile-edit-form">
                <div className="pef-row">
                  <div className="field-group"><label>First Name</label><input value={form.firstName} onChange={e=>setForm(f=>({...f,firstName:e.target.value}))}/></div>
                  <div className="field-group"><label>Last Name</label><input value={form.lastName} onChange={e=>setForm(f=>({...f,lastName:e.target.value}))}/></div>
                </div>
                <div className="field-group"><label>Phone</label><input value={form.phone} onChange={e=>setForm(f=>({...f,phone:e.target.value}))}/></div>
                <div className="pef-btns">
                  <button className="btn-primary-action" onClick={save} disabled={saving}>{saving?'Saving…':'Save Changes'}</button>
                  <button className="btn-secondary-action" onClick={()=>setEdit(false)}>Cancel</button>
                </div>
              </div>
            : <>
                <h2 className="profile-name">{user.firstName} {user.lastName}</h2>
                <p className="profile-email">{user.email}</p>
                <p className="profile-phone">{user.phone||'No phone added'}</p>
                <p className="profile-joined">Member since {fmt(user.createdAt||Date.now())}</p>
                <button className="btn-edit-profile" onClick={()=>setEdit(true)}>Edit Profile</button>
              </>
          }
        </div>
      </div>
      <div className="profile-stats-row">
        {[
          {label:'Rating',              val:`${user.rating?.toFixed(1)||'5.0'}`, color:'orange'},
          {label:'Rides as Passenger',  val:stats.passengerRides,                  color:'cyan'},
          {label:'Rides as Driver',     val:stats.driverRides,                     color:'green'},
          {label:'Member Status',       val:user.isDriver?'Driver':'Rider',        color:'pink'},
        ].map((s,i)=>(
          <div key={i} className={`prof-stat prof-stat--${s.color}`}>
            <div className="prof-stat-val">{s.val}</div>
            <div className="prof-stat-label">{s.label}</div>
          </div>
        ))}
      </div>
      {user.isDriver&&(
        <div className="panel" style={{marginTop:'1.5rem'}}>
          <div className="panel-head"><h3 className="panel-title">Driver Details</h3></div>
          <div className="driver-details-grid" style={{padding:'1.2rem 1.4rem'}}>
            {[{label:'Licence No.',val:user.licenseNumber},{label:'Expiry',val:user.licenseExpiry},{label:'Vehicle',val:user.vehicleModel},{label:'Plate',val:user.vehiclePlate},{label:'Year',val:user.vehicleYear}]
              .filter(d=>d.val).map((d,i)=>(
              <div key={i} className="driver-detail-item"><span className="ddi-label">{d.label}</span><span className="ddi-val">{d.val}</span></div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/* ── Root HomePage ──────────────────────────────────────── */
export default function HomePage() {
  const { user, logout, refreshUser } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [activeNav, setActiveNav] = useState('dashboard');
  const [pendingCount, setPendingCount] = useState(0);

  useEffect(()=>{
    if(!user?.isDriver) return;
    const fetch = () => api.myPublished()
      .then(rides => setPendingCount(rides.reduce((a,r)=>a+r.bookings.filter(b=>b.status==='pending').length,0)))
      .catch(()=>{});
    fetch();
    const t = setInterval(fetch, 6000);
    return () => clearInterval(t);
  },[user?.isDriver]);

  const handleLogout = () => {
    logout();
    showToast('Signed out. See you soon!','info');
    setTimeout(()=>navigate('/'),400);
  };

  const today = new Date().toLocaleDateString('en-IN',{weekday:'long',year:'numeric',month:'long',day:'numeric'});

  const renderView = () => {
    switch(activeNav){
      case 'find':          return <FindRideView     user={user} refreshUser={refreshUser}/>;
      case 'my-rides':      return <MyRidesView      user={user}/>;
      case 'publish':       return <PublishRideView  user={user} setActive={setActiveNav}/>;
      case 'manage':        return <ManageRidesView  user={user}/>;
      case 'become-driver': return <BecomeDriverView user={user} refreshUser={refreshUser}/>;
      case 'profile':       return <ProfileView      user={user} refreshUser={refreshUser}/>;
      default:              return <DashboardView    user={user} setActive={setActiveNav}/>;
    }
  };

  return (
    <div className="home-page">
      <AnimatedBackground/>
      <Sidebar active={activeNav} setActive={setActiveNav} user={user} onLogout={handleLogout} pendingCount={pendingCount}/>
      <main className="home-main">
        <div className="topbar">
          <div>
            <h2 className="topbar-greeting">{greet(user?.firstName||'Rider')} <Hand size={20} style={{marginLeft:'6px',verticalAlign:'middle'}}/></h2>
            <p className="topbar-date">{today}</p>
          </div>
          <div className="topbar-actions">
            {pendingCount>0&&<button className="notif-btn" onClick={()=>setActiveNav('manage')}><Bell size={16}/> {pendingCount} pending</button>}
            <button className="icon-btn" onClick={handleLogout} title="Log out"><LogOut size={16}/></button>
          </div>
        </div>
        <div className="view-container">{renderView()}</div>
      </main>
    </div>
  );
}
