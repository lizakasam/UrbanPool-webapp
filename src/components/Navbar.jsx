import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useState } from 'react';
import './Navbar.css';

export default function Navbar({ variant = 'landing' }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuth();
  const [activeSection, setActiveSection] = useState('home');

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <nav className="navbar">
      <div className="nav-container">
        {/* Brand */}
        <div className="nav-brand" onClick={() => navigate('/')} role="button" tabIndex={0}>
          <img src="/logo-carpool.png" alt="UrbanPool" />
          <span className="brand-name">UrbanPool</span>
        </div>

        {/* Center links */}
        <ul className="nav-center">
          {variant === 'landing' && (
            <>
              <li className={activeSection === 'home' ? 'active' : ''} onClick={() => { setActiveSection('home'); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>Home</li>
              <li className={activeSection === 'features' ? 'active' : ''} onClick={() => { setActiveSection('features'); document.getElementById('features')?.scrollIntoView({ behavior: 'smooth' }); }}>Features</li>
              <li className={activeSection === 'contact' ? 'active' : ''} onClick={() => { setActiveSection('contact'); document.getElementById('footer')?.scrollIntoView({ behavior: 'smooth' }); }}>Contact</li>
            </>
          )}
          {variant === 'auth' && (
            <li onClick={() => navigate('/')} style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              ← Back to Home
            </li>
          )}
          {variant === 'home' && (
            <>
              <li className="active">Dashboard</li>
              <li onClick={() => navigate('/')}>Landing</li>
            </>
          )}
        </ul>

        {/* Right actions */}
        <div className="nav-right">
          {user ? (
            <>
              <span className="user-chip">
                <span className="user-chip-avatar">
                  {(user.firstName?.[0] || 'U').toUpperCase()}{(user.lastName?.[0] || '').toUpperCase()}
                </span>
                <span className="user-chip-name">{user.firstName}</span>
              </span>
              <button className="btn-nav-logout" onClick={handleLogout}>Log Out</button>
            </>
          ) : (
            <>
              <button className="btn-nav-login" onClick={() => navigate('/auth?tab=login')}>Log In</button>
              <button className="btn-nav-signup" onClick={() => navigate('/auth?tab=signup')}>Sign Up</button>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}
