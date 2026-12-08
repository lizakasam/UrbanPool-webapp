import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowRight,
  MapPin,
  Users,
  Shield,
  Clock,
  Zap,
  ChevronRight,
  Route,
  DollarSign,
  Leaf,
  Star,
  Minus,
  Plus,
  Car,
} from "lucide-react";
import Navbar from "../components/Navbar";
import "./LandingPage.css";

const features = [
  {
    icon: <DollarSign className="feat-icon" />,
    color: "green",
    title: "Split Costs Fairly",
    desc: "Fuel, tolls, and time calculated automatically so no one overpays.",
  },
  {
    icon: <Shield className="feat-icon" />,
    color: "pink",
    title: "Verified Riders",
    desc: "ID-verified profiles, ratings, and reviews on every driver and passenger.",
  },
  {
    icon: <Leaf className="feat-icon" />,
    color: "green",
    title: "Eco Friendly",
    desc: "Every shared ride takes a car off the road, cutting your carbon footprint.",
  },
];



const testimonials = [
  {
    name: "Priya S.",
    role: "Weekly commuter, Mumbai → Pune",
    quote:
      "UrbanPool cut my commute cost by 60%. I've made real friends on the road — something no solo drive ever gave me.",
    rating: 5,
    avatar: "PS",
  },
  {
    name: "Arjun M.",
    role: "Driver, Delhi → Jaipur",
    quote:
      "I cover my fuel on every trip. The route matching is eerily good — riders are always heading exactly my way.",
    rating: 4,
    avatar: "AM",
  },
  {
    name: "Kezia T.",
    role: "Student, Bengaluru",
    quote:
      "Verified profiles mean I actually feel safe. The app is clean, fast, and the cost split is always fair.",
    rating: 4,
    avatar: "KT",
  },
];

const LandingPage = () => {
  const navigate = useNavigate();
  const heroRef = useRef(null);
  const [passengers, setPassengers] = useState(1);
  const [showPassengerDropdown, setShowPassengerDropdown] = useState(false);
  const [search, setSearch] = useState({
    from: "",
    to: "",
    date: new Date().toISOString().split("T")[0],
  });

  useEffect(() => {
    const handleMouseMove = (e) => {
      if (heroRef.current) {
        const { clientX, clientY } = e;
        const { innerWidth, innerHeight } = window;
        const x = (clientX / innerWidth - 0.5) * 20;
        const y = (clientY / innerHeight - 0.5) * 20;
        heroRef.current.style.setProperty("--mouse-x", `${x}px`);
        heroRef.current.style.setProperty("--mouse-y", `${y}px`);
      }
    };

    window.addEventListener("mousemove", handleMouseMove);
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, []);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (!e.target.closest(".passenger-wrapper")) {
        setShowPassengerDropdown(false);
      }
    };
    document.addEventListener("click", handleClickOutside);
    return () => document.removeEventListener("click", handleClickOutside);
  }, []);

  const handleSearch = () => {
    console.log("Search:", { ...search, passengers });
  };

  return (
    <div className="design-1" ref={heroRef}>
      {/* Animated Background Grid */}
      <div className="bg-grid">
        {[...Array(20)].map((_, i) => (
          <div
            key={i}
            className="grid-line"
            style={{ animationDelay: `${i * 0.1}s` }}
          />
        ))}
      </div>

      {/* Floating Speed Lines */}
      <div className="speed-lines">
        {[...Array(8)].map((_, i) => (
          <div
            key={i}
            className="speed-line"
            style={{
              top: `${10 + i * 12}%`,
              animationDelay: `${i * 0.3}s`,
              animationDuration: `${2 + Math.random() * 2}s`,
            }}
          />
        ))}
      </div>

      <Navbar variant="landing" />

      {/* Hero Section */}
      <section className="hero-d1">
        <div className="hero-d1-content">
          <h1 className="hero-d1-title">
            <span className="hero-d1-word">Share</span>
            <span className="hero-d1-word hero-d1-accent">Rides.</span>
            <br />
            <span className="hero-d1-word">Split</span>
            <span className="hero-d1-word hero-d1-accent">Costs.</span>
          </h1>

          <p className="hero-d1-subtitle">
            Connect with travelers heading your way. Save up to 60% on
            long-distance trips while meeting interesting people along the
            journey.
          </p>

          <div className="hero-d1-cta-group">
            <button className="hero-d1-btn hero-d1-btn-primary">
              Find a Ride
              <ArrowRight className="hero-d1-btn-icon" />
            </button>
            <button className="hero-d1-btn hero-d1-btn-secondary">
              Offer a Seat
            </button>
          </div>
        </div>

        <div className="hero-d1-visual">
          <div className="hero-d1-car">
            <div className="hero-d1-car-body" />
            <div className="hero-d1-car-glow" />
            <img src="car.png" alt="Car" className="hero-d1-car-img" />
          </div>
          <div className="hero-d1-route">
            <div
              className="hero-d1-route-point"
              style={{ animationDelay: `0s` }}
            >
              <MapPin className="hero-d1-route-icon" />
            </div>
            <div
              className="hero-d1-route-point"
              style={{ animationDelay: `0.4s` }}
            >
              <MapPin className="hero-d1-route-icon" />
            </div>
          </div>
        </div>
      </section>
      
      <section className="features-d1" id="features">
        <div className="section-header">
          <span className="section-tag">Why UrbanPool</span>
          <h2 className="section-title">
            Everything you need for a{" "}
            <span className="d1-gradient-text">smarter ride</span>
          </h2>
          <p className="section-sub">
            Built for long-distance travel. Designed around trust, savings, and
            the open road.
          </p>
        </div>

        <div className="features-d1-grid">
          {features.map((f, i) => (
            <div key={i} className={`feat-card feat-card--${f.color}`}>
              <div className={`feat-icon-wrap feat-icon-wrap--${f.color}`}>
                {f.icon}
              </div>
              <h3 className="feat-title">{f.title}</h3>
              <p className="feat-desc">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>
      <section className="cta-d1">
        <div className="cta-d1-glow" />
        <div className="cta-d1-content">
          <span className="section-tag">Get Started Today</span>
          <h2 className="cta-d1-title">
            Your next trip should cost{" "}
            <span className="d1-gradient-text">half as much</span>
          </h2>
          <p className="cta-d1-sub">
            Join thousands of smart travelers who ride together and split every
            rupee fairly.
          </p>
          <div className="cta-d1-actions">
            <button className="hero-d1-btn hero-d1-btn-primary" onClick={() => navigate('/auth?tab=signup')}>
              Start for Free
              <ArrowRight className="hero-d1-btn-icon" />
            </button>
            <button className="hero-d1-btn hero-d1-btn-secondary">
              See How It Works
            </button>
          </div>
        </div>
      </section>
      <section className="testimonials-d1" id="testimonials">
        <div className="section-header">
          <span className="section-tag">Rider Stories</span>
          <h2 className="section-title">
            Real journeys,{" "}
            <span className="d1-gradient-text">real savings</span>
          </h2>
        </div>

        <div className="testimonials-d1-grid">
          {testimonials.map((t, i) => (
            <div key={i} className="testi-card">
              <div className="testi-stars">
                {[...Array(t.rating)].map((_, j) => (
                  <Star key={j} className="testi-star" />
                ))}
              </div>
              <p className="testi-quote">&ldquo;{t.quote}&rdquo;</p>
              <div className="testi-author">
                <div className="testi-avatar">{t.avatar}</div>
                <div>
                  <div className="testi-name">{t.name}</div>
                  <div className="testi-role">{t.role}</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
      <footer className="footer-d1" id="footer">
        <div className="footer-d1-inner">
          <div className="footer-d1-brand">
            <span className="footer-d1-logo">UrbanPool</span>
            <p className="footer-d1-tagline">
              Share the road. Split the cost. Arrive together.
            </p>
          </div>
          <div className="footer-d1-links">
            <div className="footer-col">
              <h4>Product</h4>
              <ul>
                <li>
                  <a href="#">Find a Ride</a>
                </li>
                <li>
                  <a href="#">Offer a Seat</a>
                </li>
                <li>
                  <a href="#">How It Works</a>
                </li>
                <li>
                  <a href="#">Pricing</a>
                </li>
              </ul>
            </div>
            <div className="footer-col">
              <h4>Company</h4>
              <ul>
                <li>
                  <a href="#">About Us</a>
                </li>
                <li>
                  <a href="#">Blog</a>
                </li>
                <li>
                  <a href="#">Careers</a>
                </li>
                <li>
                  <a href="#">Press</a>
                </li>
              </ul>
            </div>
            <div className="footer-col">
              <h4>Support</h4>
              <ul>
                <li>
                  <a href="#">Help Center</a>
                </li>
                <li>
                  <a href="#">Safety</a>
                </li>
                <li>
                  <a href="#">Community</a>
                </li>
                <li>
                  <a href="#">Contact Us</a>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="footer-d1-bottom">
          <span>© 2026 UrbanPool. All rights reserved.</span>
          <div className="footer-d1-legal">
            <a href="#">Privacy Policy</a>
            <a href="#">Terms of Service</a>
            <a href="#">Cookie Settings</a>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
