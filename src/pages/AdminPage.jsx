import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, Users, Car, FileText, CheckCircle, XCircle,
  Clock, LogOut, RefreshCw, Eye, Shield, TrendingUp, BadgeCheck,
  AlertCircle, ChevronRight, X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { api } from '../api';
import AnimatedBackground from '../components/AnimatedBackground';
import './AdminPage.css';

const fmt = ts => ts ? new Date(ts).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'}) : '—';
const fmtDt = ts => ts ? new Date(ts).toLocaleString('en-IN',{day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'}) : '—';

/* ── Admin Sidebar ──────────────────────────────────────── */
function AdminSidebar({ active, setActive, onLogout, pendingCount }) {
  const nav = [
    { key:'overview',     icon:<LayoutDashboard size={17}/>, label:'Overview' },
    { key:'applications', icon:<FileText size={17}/>,        label:'Driver Applications', badge:pendingCount||null },
    { key:'users',        icon:<Users size={17}/>,           label:'All Users' },
    { key:'rides',        icon:<Car size={17}/>,             label:'All Rides' },
  ];
  return (
    <aside className="admin-sidebar">
      <div className="admin-sidebar-brand">
        <div className="admin-sidebar-logo"><Shield size={18} color="var(--bg)"/></div>
        <div>
          <span className="admin-sidebar-name">UrbanPool</span>
          <span className="admin-sidebar-sub">Admin Panel</span>
        </div>
      </div>
      <nav className="admin-nav">
        {nav.map(item=>(
          <button key={item.key} className={`admin-nav-btn${active===item.key?' admin-nav-btn--active':''}`} onClick={()=>setActive(item.key)}>
            <span>{item.icon}</span>
            <span>{item.label}</span>
            {item.badge&&<span className="admin-nav-badge">{item.badge}</span>}
          </button>
        ))}
      </nav>
      <button className="admin-logout-btn" onClick={onLogout}><LogOut size={16}/> Sign Out</button>
    </aside>
  );
}

/* ── Overview ───────────────────────────────────────────── */
function OverviewView({ setActive }) {
  const [stats, setStats]   = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(()=>{
    api.adminStats().then(setStats).catch(()=>{}).finally(()=>setLoading(false));
  },[]);

  if(loading) return <div className="admin-loading"><RefreshCw size={28} className="spin-admin"/></div>;

  const cards = [
    { icon:<Users size={22}/>,      label:'Total Users',       val:stats?.totalUsers||0,    color:'cyan'   },
    { icon:<Car size={22}/>,        label:'Active Drivers',     val:stats?.totalDrivers||0,  color:'green'  },
    { icon:<TrendingUp size={22}/>, label:'Total Rides',        val:stats?.totalRides||0,    color:'orange' },
    { icon:<CheckCircle size={22}/>,label:'Confirmed Bookings', val:stats?.totalBookings||0, color:'pink'   },
  ];

  return (
    <div className="admin-view">
      <div className="admin-view-header"><h2 className="admin-view-title">Overview</h2><p className="admin-view-sub">Platform-wide statistics and quick actions</p></div>
      <div className="admin-stat-cards">
        {cards.map((c,i)=>(
          <div key={i} className={`admin-stat-card admin-stat-card--${c.color}`}>
            <div className={`asc-icon asc-icon--${c.color}`}>{c.icon}</div>
            <div className="asc-val">{c.val}</div>
            <div className="asc-label">{c.label}</div>
          </div>
        ))}
      </div>
      {(stats?.pendingApps||0)>0&&(
        <div className="admin-alert-banner" onClick={()=>setActive('applications')}>
          <AlertCircle size={20} color="#ffd700"/>
          <span><strong>{stats.pendingApps}</strong> driver application{stats.pendingApps!==1?'s':''} awaiting review</span>
          <ChevronRight size={18} style={{marginLeft:'auto'}}/>
        </div>
      )}
    </div>
  );
}

/* ── Driver Applications ────────────────────────────────── */
function ApplicationsView() {
  const { showToast } = useToast();
  const [apps,    setApps]    = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter,  setFilter]  = useState('pending');
  const [selected,setSelected]= useState(null);
  const [note,    setNote]    = useState('');
  const [acting,  setActing]  = useState(null);
  const SERVER = 'http://localhost:5000';

  const load = useCallback(async () => {
    setLoading(true);
    try { setApps(await api.adminApps(filter)); }
    catch(err){ showToast(err.message,'error'); }
    finally { setLoading(false); }
  },[filter]);

  useEffect(()=>{ load(); },[filter]);

  const review = async (id, status) => {
    setActing(id+status);
    try {
      await api.adminReview(id,{ status, adminNote:note });
      showToast(status==='approved'?'Driver approved! User can now publish rides.':'Application rejected.','success');
      setSelected(null); setNote('');
      load();
    } catch(err){ showToast(err.message,'error'); }
    finally { setActing(null); }
  };

  const statusColor = s => s==='pending'?'yellow':s==='approved'?'green':'red';
  const StatusIcon  = s => s==='pending'?<Clock size={13}/>:s==='approved'?<CheckCircle size={13}/>:<XCircle size={13}/>;

  return (
    <div className="admin-view">
      <div className="admin-view-header"><h2 className="admin-view-title">Driver Applications</h2><p className="admin-view-sub">Review licence uploads and approve or reject driver applications</p></div>
      <div className="admin-filter-bar">
        {['pending','approved','rejected',''].map(f=>(
          <button key={f} className={`admin-filter-btn${filter===f?' admin-filter-btn--active':''}`} onClick={()=>setFilter(f)}>
            {f===''?'All':f.charAt(0).toUpperCase()+f.slice(1)}
          </button>
        ))}
        <button className="admin-refresh-btn" onClick={load}><RefreshCw size={15}/></button>
      </div>

      {loading
        ? <div className="admin-loading"><RefreshCw size={24} className="spin-admin"/></div>
        : apps.length===0
          ? <div className="admin-empty"><FileText size={44} opacity={.2}/><p>No {filter} applications</p></div>
          : <div className="apps-table">
              <div className="apps-table-head">
                <span>Applicant</span><span>Vehicle</span><span>Licence</span><span>Submitted</span><span>Status</span><span>Action</span>
              </div>
              {apps.map(app=>(
                <div key={app.id} className="apps-table-row">
                  <div className="app-applicant">
                    <div className="app-avatar">{app.firstName?.[0]}{app.lastName?.[0]}</div>
                    <div><div className="app-name">{app.firstName} {app.lastName}</div><div className="app-email">{app.email}</div></div>
                  </div>
                  <div className="app-cell">
                    <div className="app-vehicle">{app.vehicleModel}</div>
                    <div className="app-plate">{app.vehiclePlate}</div>
                  </div>
                  <div className="app-cell">
                    <div className="app-licence">{app.licenseNumber}</div>
                    <div className="app-expiry">Exp: {fmt(app.licenseExpiry)}</div>
                  </div>
                  <div className="app-cell app-date">{fmtDt(app.submittedAt)}</div>
                  <div className="app-cell">
                    <span className={`app-status app-status--${statusColor(app.status)}`}>{StatusIcon(app.status)} {app.status}</span>
                  </div>
                  <div className="app-actions">
                    <button className="app-btn-view" onClick={()=>{ setSelected(app); setNote(app.adminNote||''); }}><Eye size={14}/> Review</button>
                  </div>
                </div>
              ))}
            </div>
      }

      {/* Detail modal */}
      {selected&&(
        <div className="modal-overlay" onClick={e=>{ if(e.target===e.currentTarget) setSelected(null); }}>
          <div className="app-modal">
            <div className="app-modal-header">
              <h3>Application Review</h3>
              <button className="modal-close" onClick={()=>setSelected(null)}><X size={18}/></button>
            </div>
            <div className="app-modal-body">
              <div className="app-modal-grid">
                <div className="app-modal-section">
                  <h4>Applicant Details</h4>
                  {[['Name',`${selected.firstName} ${selected.lastName}`],['Email',selected.email],['Phone',selected.phone||'—'],['Submitted',fmtDt(selected.submittedAt)]].map(([l,v])=>(
                    <div key={l} className="app-detail-row"><span className="adr-label">{l}</span><span className="adr-val">{v}</span></div>
                  ))}
                </div>
                <div className="app-modal-section">
                  <h4>Vehicle & Licence</h4>
                  {[['Licence No.',selected.licenseNumber],['Expiry',fmt(selected.licenseExpiry)],['Vehicle',selected.vehicleModel],['Plate',selected.vehiclePlate],['Year',selected.vehicleYear||'—']].map(([l,v])=>(
                    <div key={l} className="app-detail-row"><span className="adr-label">{l}</span><span className="adr-val">{v}</span></div>
                  ))}
                </div>
              </div>

              {selected.licenseImage&&(
                <div className="app-licence-img">
                  <h4>Uploaded Licence</h4>
                  <a href={`${SERVER}/uploads/${selected.licenseImage}`} target="_blank" rel="noreferrer">
                    <img src={`${SERVER}/uploads/${selected.licenseImage}`} alt="Driving Licence" onError={e=>{e.target.style.display='none';}}/>
                    <span className="view-file-link">Open full image ↗</span>
                  </a>
                </div>
              )}

              {selected.adminNote&&selected.status!=='pending'&&(
                <div className="app-admin-note-display">
                  <span>Admin note:</span> {selected.adminNote}
                </div>
              )}

              {selected.status==='pending'&&(
                <div className="app-review-actions">
                  <div className="field-group">
                    <label>Admin Note (optional)</label>
                    <textarea rows={2} placeholder="Reason for approval/rejection, feedback…" value={note} onChange={e=>setNote(e.target.value)}/>
                  </div>
                  <div className="app-review-btns">
                    <button className="btn-approve" disabled={acting===selected.id+'approved'} onClick={()=>review(selected.id,'approved')}>
                      {acting===selected.id+'approved'?<span className="mini-spin"/>:<CheckCircle size={16}/>} Approve Driver
                    </button>
                    <button className="btn-reject" disabled={acting===selected.id+'rejected'} onClick={()=>review(selected.id,'rejected')}>
                      {acting===selected.id+'rejected'?<span className="mini-spin"/>:<XCircle size={16}/>} Reject
                    </button>
                  </div>
                </div>
              )}
              {selected.status!=='pending'&&(
                <div className={`app-reviewed-badge app-reviewed-badge--${selected.status}`}>
                  {selected.status==='approved'?<CheckCircle size={16}/>:<XCircle size={16}/>}
                  This application was <strong>{selected.status}</strong>{selected.reviewedBy?` by ${selected.reviewedBy}`:''}
                  {selected.reviewedAt?` on ${fmtDt(selected.reviewedAt)}`:''}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ── Users Table ────────────────────────────────────────── */
function UsersView() {
  const [users, setUsers]   = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch]   = useState('');

  useEffect(()=>{
    api.adminUsers().then(setUsers).catch(()=>{}).finally(()=>setLoading(false));
  },[]);

  const filtered = users.filter(u=>
    `${u.firstName} ${u.lastName} ${u.email}`.toLowerCase().includes(search.toLowerCase())
  );
  const roleColor = r => r==='driver'?'green':r==='admin'?'pink':'cyan';

  if(loading) return <div className="admin-loading"><RefreshCw size={24} className="spin-admin"/></div>;

  return (
    <div className="admin-view">
      <div className="admin-view-header"><h2 className="admin-view-title">All Users</h2><p className="admin-view-sub">{users.length} registered users</p></div>
      <div className="admin-search-bar">
        <input placeholder="Search by name or email…" value={search} onChange={e=>setSearch(e.target.value)}/>
      </div>
      <div className="users-table">
        <div className="users-table-head"><span>User</span><span>Phone</span><span>Role</span><span>Rating</span><span>Rides as Driver</span><span>Rides Taken</span><span>Joined</span></div>
        {filtered.map(u=>(
          <div key={u.id} className="users-table-row">
            <div className="ut-user">
              <div className="ut-avatar">{u.firstName?.[0]}{u.lastName?.[0]}</div>
              <div><div className="ut-name">{u.firstName} {u.lastName}</div><div className="ut-email">{u.email}</div></div>
            </div>
            <div className="ut-cell">{u.phone||'—'}</div>
            <div className="ut-cell"><span className={`ut-role ut-role--${roleColor(u.role)}`}>{u.role}</span></div>
            <div className="ut-cell">⭐ {parseFloat(u.rating).toFixed(1)}</div>
            <div className="ut-cell">{u.ridesPublished}</div>
            <div className="ut-cell">{u.ridesTaken}</div>
            <div className="ut-cell">{fmt(u.createdAt)}</div>
          </div>
        ))}
        {filtered.length===0&&<div className="admin-empty" style={{gridColumn:'1/-1'}}><p>No users found</p></div>}
      </div>
    </div>
  );
}

/* ── Rides Table ────────────────────────────────────────── */
function RidesView() {
  const [rides, setRides]   = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch]   = useState('');

  useEffect(()=>{
    api.adminRides().then(setRides).catch(()=>{}).finally(()=>setLoading(false));
  },[]);

  const filtered = rides.filter(r=>
    `${r.from} ${r.to} ${r.driverName}`.toLowerCase().includes(search.toLowerCase())
  );
  const statusColor = s => s==='active'?'green':s==='full'?'cyan':s==='cancelled'?'red':'muted';

  if(loading) return <div className="admin-loading"><RefreshCw size={24} className="spin-admin"/></div>;

  return (
    <div className="admin-view">
      <div className="admin-view-header"><h2 className="admin-view-title">All Rides</h2><p className="admin-view-sub">{rides.length} total rides published</p></div>
      <div className="admin-search-bar">
        <input placeholder="Search by route or driver…" value={search} onChange={e=>setSearch(e.target.value)}/>
      </div>
      <div className="rides-admin-table">
        <div className="rides-admin-head"><span>Route</span><span>Driver</span><span>Date & Time</span><span>Seats</span><span>Price</span><span>Status</span></div>
        {filtered.map(r=>(
          <div key={r.id} className="rides-admin-row">
            <div className="rat-route">{r.from} → {r.to}</div>
            <div className="rat-cell">{r.driverName}</div>
            <div className="rat-cell">{r.departureDate} · {r.departureTime}</div>
            <div className="rat-cell">{r.seatsBooked}/{r.seats}</div>
            <div className="rat-cell">₹{r.pricePerSeat}</div>
            <div className="rat-cell"><span className={`rat-status rat-status--${statusColor(r.status)}`}>{r.status}</span></div>
          </div>
        ))}
        {filtered.length===0&&<div className="admin-empty"><p>No rides found</p></div>}
      </div>
    </div>
  );
}

/* ── Admin Page Root ────────────────────────────────────── */
export default function AdminPage() {
  const { user, logout }  = useAuth();
  const { showToast }     = useToast();
  const navigate          = useNavigate();
  const [active, setActive]         = useState('overview');
  const [pendingCount, setPendingCount] = useState(0);

  useEffect(()=>{
    api.adminApps('pending').then(apps=>setPendingCount(apps.length)).catch(()=>{});
    const t = setInterval(()=>{
      api.adminApps('pending').then(apps=>setPendingCount(apps.length)).catch(()=>{});
    }, 15000);
    return ()=>clearInterval(t);
  },[]);

  const handleLogout = () => {
    logout();
    showToast('Signed out','info');
    navigate('/');
  };

  const renderView = () => {
    switch(active){
      case 'applications': return <ApplicationsView/>;
      case 'users':        return <UsersView/>;
      case 'rides':        return <RidesView/>;
      default:             return <OverviewView setActive={setActive}/>;
    }
  };

  return (
    <div className="admin-page">
      <AnimatedBackground/>
      <AdminSidebar active={active} setActive={setActive} onLogout={handleLogout} pendingCount={pendingCount}/>
      <main className="admin-main">
        <div className="admin-topbar">
          <div>
            <h1 className="admin-topbar-title">Admin Dashboard</h1>
            <p className="admin-topbar-sub">Logged in as <strong>{user?.firstName} {user?.lastName}</strong></p>
          </div>
          {pendingCount>0&&(
            <button className="admin-pending-badge" onClick={()=>setActive('applications')}>
              <AlertCircle size={15}/> {pendingCount} pending application{pendingCount!==1?'s':''}
            </button>
          )}
        </div>
        {renderView()}
      </main>
    </div>
  );
}
