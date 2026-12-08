import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Eye, EyeOff, Mail, Lock, User, Phone, Car, Wallet, Shield, Leaf, Zap } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import AnimatedBackground from '../components/AnimatedBackground';
import Navbar from '../components/Navbar';
import './AuthPage.css';

function getStrength(val) {
  if (!val) return { score: 0, label: '', color: 'transparent', pct: '0%' };
  let s = 0;
  if (val.length >= 8) s++;
  if (/[A-Z]/.test(val)) s++;
  if (/[0-9]/.test(val)) s++;
  if (/[^A-Za-z0-9]/.test(val)) s++;
  const map = [
    { label: '',       color: 'transparent', pct: '0%'   },
    { label: 'Weak',   color: '#ff4567',     pct: '25%'  },
    { label: 'Fair',   color: '#ff6b35',     pct: '50%'  },
    { label: 'Good',   color: '#ffd700',     pct: '75%'  },
    { label: 'Strong', color: 'var(--green)', pct: '100%' },
  ];
  return { score: s, ...map[s] };
}

function Field({ label, id, type = 'text', placeholder, value, onChange, error, icon: Icon, suffix }) {
  return (
    <div className="auth-field">
      <label htmlFor={id} className="auth-label">{label}</label>
      <div className="auth-input-wrap">
        {Icon && <Icon size={16} className="auth-input-icon" />}
        <input id={id} type={type} placeholder={placeholder} value={value} onChange={onChange}
          className={`auth-input${Icon ? ' auth-input--icon' : ''}${error ? ' auth-input--error' : ''}`}
          autoComplete="off" />
        {suffix}
      </div>
      {error && <p className="auth-field-error">{error}</p>}
    </div>
  );
}

function LoginPanel({ onSwitch }) {
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [email, setEmail]   = useState('');
  const [pass,  setPass]    = useState('');
  const [showPw, setShowPw] = useState(false);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  const validate = () => {
    const e = {};
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) e.email = 'Enter a valid email address.';
    if (!pass) e.pass = 'Password is required.';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleLogin = async () => {
    if (!validate()) return;
    setLoading(true);
    try {
      const result = await login(email.trim(), pass);
      showToast(`Welcome back, ${result.user.firstName}!`, 'success');
      setTimeout(() => navigate(result.user.role === 'admin' ? '/admin' : '/home'), 500);
    } catch (err) {
      showToast(err.message, 'error');
      setErrors({ pass: err.message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-panel">
      <h2 className="auth-form-title">Welcome back!</h2>
      <p className="auth-form-sub">Sign in to your UrbanPool account.</p>
      <Field label="Email Address" id="l-email" type="email" placeholder="you@example.com"
        value={email} onChange={e => setEmail(e.target.value)} error={errors.email} icon={Mail} />
      <Field label="Password" id="l-pass" type={showPw ? 'text' : 'password'} placeholder="Your password"
        value={pass} onChange={e => setPass(e.target.value)} error={errors.pass} icon={Lock}
        suffix={<button type="button" className="pw-toggle" onClick={() => setShowPw(v => !v)}>
          {showPw ? <EyeOff size={16}/> : <Eye size={16}/>}
        </button>} />
      <div className="auth-forgot-row">
        <a className="auth-forgot" onClick={() => showToast('Password reset link sent!', 'info')}>Forgot password?</a>
      </div>
      <button className="auth-submit-btn" onClick={handleLogin} disabled={loading}>
        {loading ? <span className="auth-spinner"/> : 'Sign In'}
      </button>
      <p className="auth-switch-text">
        Don't have an account?{' '}
        <button className="auth-switch-link" onClick={onSwitch}>Sign up free</button>
      </p>
    </div>
  );
}

function SignupPanel({ onSwitch }) {
  const { signup } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [form, setForm] = useState({ fname:'', lname:'', email:'', phone:'', pass:'' });
  const [terms, setTerms]   = useState(false);
  const [showPw, setShowPw] = useState(false);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const strength = getStrength(form.pass);
  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }));

  const validate = () => {
    const e = {};
    if (!form.fname.trim()) e.fname = 'First name is required.';
    if (!form.lname.trim()) e.lname = 'Last name is required.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email = 'Enter a valid email address.';
    if (!form.phone || form.phone.trim().length < 7) e.phone = 'Enter a valid phone number.';
    if (form.pass.length < 8) e.pass = 'Password must be at least 8 characters.';
    if (!terms) e.terms = 'You must accept the Terms & Privacy Policy.';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSignup = async () => {
    if (!validate()) return;
    setLoading(true);
    try {
      const result = await signup({
        firstName: form.fname.trim(), lastName: form.lname.trim(),
        email: form.email.trim(), phone: form.phone.trim(), password: form.pass,
      });
      showToast(`Account created! Welcome to UrbanPool`, 'success');
      setTimeout(() => navigate('/home'), 600);
    } catch (err) {
      showToast(err.message, 'error');
      setErrors({ email: err.message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-panel">
      <h2 className="auth-form-title">Create Account</h2>
      <p className="auth-form-sub">Join 120,000+ smart travelers on UrbanPool.</p>
      <div className="auth-row-2">
        <Field label="First Name" id="s-fname" placeholder="Rahul"
          value={form.fname} onChange={set('fname')} error={errors.fname} icon={User}/>
        <Field label="Last Name" id="s-lname" placeholder="Kumar"
          value={form.lname} onChange={set('lname')} error={errors.lname} icon={User}/>
      </div>
      <Field label="Email Address" id="s-email" type="email" placeholder="you@example.com"
        value={form.email} onChange={set('email')} error={errors.email} icon={Mail}/>
      <Field label="Phone Number" id="s-phone" type="tel" placeholder="+91 98765 43210"
        value={form.phone} onChange={set('phone')} error={errors.phone} icon={Phone}/>
      <Field label="Password" id="s-pass" type={showPw ? 'text' : 'password'} placeholder="Min. 8 characters"
        value={form.pass} onChange={set('pass')} error={errors.pass} icon={Lock}
        suffix={<button type="button" className="pw-toggle" onClick={() => setShowPw(v => !v)}>
          {showPw ? <EyeOff size={16}/> : <Eye size={16}/>}
        </button>}/>
      {form.pass && (
        <div className="strength-wrap">
          <div className="strength-bar"><div className="strength-fill" style={{width:strength.pct,background:strength.color}}/></div>
          <span className="strength-label" style={{color:strength.color}}>{strength.label}</span>
        </div>
      )}
      <label className={`auth-terms${errors.terms?' auth-terms--error':''}`}>
        <input type="checkbox" checked={terms} onChange={e => setTerms(e.target.checked)}/>
        <span>I agree to the <a href="#" onClick={e=>e.preventDefault()}>Terms of Service</a> and <a href="#" onClick={e=>e.preventDefault()}>Privacy Policy</a></span>
      </label>
      {errors.terms && <p className="auth-field-error" style={{marginTop:'-0.5rem',marginBottom:'0.75rem'}}>{errors.terms}</p>}
      <button className="auth-submit-btn" onClick={handleSignup} disabled={loading}>
        {loading ? <span className="auth-spinner"/> : 'Create Account'}
      </button>
      <p className="auth-switch-text">
        Already have an account?{' '}
        <button className="auth-switch-link" onClick={onSwitch}>Log in</button>
      </p>
    </div>
  );
}

export default function AuthPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const tab = searchParams.get('tab') || 'login';
  const switchTo = t => setSearchParams({ tab: t });

  return (
    <div className="auth-page">
      <AnimatedBackground/>
      <Navbar variant="auth"/>
      <div className="auth-split">
        <div className="auth-left">
          <div className="auth-left-inner">
            <span className="auth-left-brand">UrbanPool</span>
            <p className="auth-left-tagline">The smarter way to travel. Share rides, split costs, and arrive together.</p>
            <ul className="auth-perks">
              {[
                { icon:<Wallet size={18}/>, text:<><strong>Save up to 60%</strong> on every long-distance trip</> },
                { icon:<Shield size={18}/>, text:<><strong>Verified community</strong> – ID checked &amp; admin reviewed</> },
                { icon:<Leaf size={18}/>, text:<><strong>Reduce your footprint</strong> – one less car on the road</> },
                { icon:<Zap size={18}/>, text:<><strong>Instant matching</strong> across 850+ city routes</> },
              ].map((p,i) => (
                <li key={i} className="auth-perk">
                  <span className="perk-icon">{p.icon}</span>
                  <span className="perk-text">{p.text}</span>
                </li>
              ))}
            </ul>
            <div className="auth-mini-card">
              <span className="mini-car-emoji"><Car size={24}/></span>
              <div className="mini-card-info">
                <div className="mini-route">Ahmedabad → Mumbai</div>
                <div className="mini-savings">Saved ₹1,240 this month</div>
              </div>
              <div className="mini-avatars">
                {['RK','AP','NR'].map((a,i) => <span key={i} className="mini-av">{a}</span>)}
              </div>
            </div>
          </div>
        </div>
        <div className="auth-right">
          <div className="auth-tabs">
            <button className={`auth-tab${tab==='login'?' auth-tab--active':''}`} onClick={()=>switchTo('login')}>Log In</button>
            <button className={`auth-tab${tab==='signup'?' auth-tab--active':''}`} onClick={()=>switchTo('signup')}>Sign Up</button>
          </div>
          {tab==='login'
            ? <LoginPanel  onSwitch={()=>switchTo('signup')}/>
            : <SignupPanel onSwitch={()=>switchTo('login')}/>
          }
        </div>
      </div>
    </div>
  );
}
