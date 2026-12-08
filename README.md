# UrbanPool – React Web App

A full-featured carpooling app with Landing Page, Auth (Login/Signup), and a Dashboard — built with React + Vite.

## Stack
- **React 18** + **React Router v6**
- **Vite** (dev server & bundler)
- **lucide-react** (icons)
- **localStorage** as the in-browser user database (no backend needed)

## Folder Structure
```
src/
├── main.jsx                  # Entry point
├── App.jsx                   # Router + providers
├── index.css                 # Global design tokens & shared styles
├── components/
│   ├── Navbar.jsx            # Shared navbar (adapts per page)
│   ├── Navbar.css
│   └── AnimatedBackground.jsx  # Neon grid/speed lines
├── context/
│   ├── AuthContext.jsx       # Auth state + localStorage DB
│   └── ToastContext.jsx      # Toast notifications
└── pages/
    ├── LandingPage.jsx / .css   # Public landing
    ├── AuthPage.jsx   / .css   # Login + Signup tabs
    └── HomePage.jsx   / .css   # Protected dashboard
```

## Quick Start
```bash
npm install
npm run dev
```
Open http://localhost:5173

## Features
- ✅ **Landing Page** – Hero, stats, features, how-it-works, CTA, footer
- ✅ **Auth Page** – Tab-based Login/Signup with validation, password strength, social login
- ✅ **Dashboard** – Sidebar nav, ride search, recent rides, stats, upcoming rides
- ✅ **Protected routes** – `/home` redirects to login if not authenticated
- ✅ **Persistent auth** – Accounts saved to localStorage; session survives refresh
- ✅ **Toast notifications** – Success / error / info feedback throughout
- ✅ **Fully responsive** – Mobile-friendly layouts on all pages

## Design System
Dark neon aesthetic matching original UrbanPool landing page:
- **Colors**: Neon green `#39ff14`, cyan `#00f5ff`, dark bg `#0a0a0f`
- **Fonts**: Bebas Neue (display) + Space Grotesk (body)
- **Effects**: Animated grid lines, speed lines, glassmorphic navbar, glow effects

## Pages Overview

### Landing Page (`/`)
The public landing page serves as the entry point for unauthenticated users. It includes:
- **Hero Section** – Full-screen hero with animated background, headline, and CTA buttons
- **Stats Bar** – Animated counters showing key metrics (users, rides, saved)
- **Features Grid** – Card-based layout showcasing app features with icons
- **How It Works** – Step-by-step guide with numbered illustrations
- **Call-to-Action** – Final push to sign up or login
- **Footer** – Links, social icons, and copyright

### Authentication Page (`/auth`)
Tab-based authentication interface with two modes:
- **Login Tab** – Email/password form with validation, remember me option
- **Signup Tab** – Registration form with password strength indicator, confirm password

Form Features:
- Real-time validation with error messages
- Password strength meter (weak/medium/strong)
- Social login buttons (Google, GitHub)
- Smooth tab transitions
- Redirect to dashboard on success

### Dashboard (`/home`)
Protected dashboard for authenticated users featuring:
- **Sidebar Navigation** – Collapsible sidebar with user profile, navigation links
- **User Profile Section** – Avatar, name, member since date
- **Quick Stats** – Total rides, carbon saved, rating
- **Ride Search** – Form to search available rides (from/to, date)
- **Recent Rides** – List of user's past rides with status
- **Upcoming Rides** – Future scheduled rides with details
- **Quick Actions** – Find ride, offer ride, view history buttons

## Components

### Navbar
Responsive navigation bar that adapts based on auth state:
- Unauthenticated: Logo, Login button, Sign up button
- Authenticated: Logo, Dashboard link, Profile dropdown, Logout

Features:
- Glassmorphic background with blur effect
- Sticky positioning on scroll
- Mobile hamburger menu
- Smooth transitions

### AnimatedBackground
Visual effects component creating immersive atmosphere:
- Neon grid lines animation
- Speed line particles
- Gradient overlays
- CSS-based animations (no canvas)

## State Management

### AuthContext
Manages user authentication state and localStorage persistence:
- `user` – Current logged-in user object or null
- `login(email, password)` – Validates and authenticates user
- `signup(userData)` – Creates new user account
- `logout()` – Clears session and redirects to landing
- `isAuthenticated` – Boolean for route protection

Data stored in localStorage:
- `urbanpool_users` – Array of registered users
- `urbanpool_currentUser` – Currently logged-in user session

### ToastContext
Global notification system for user feedback:
- `showToast(message, type)` – Display toast with type (success/error/info)
- Toast auto-dismisses after 3 seconds
- Stacked toasts when multiple appear
- Smooth fade in/out animations

## Routing

Routes defined in `App.jsx`:
| Route | Component | Access |
|-------|-----------|--------|
| `/` | LandingPage | Public |
| `/auth` | AuthPage | Public (redirects if logged in) |
| `/home` | HomePage | Protected (redirects to `/auth` if not logged in) |

## localStorage Schema

```javascript
// urbanpool_users
[
  {
    id: string,
    fullName: string,
    email: string,
    password: string (hashed in production),
    createdAt: timestamp
  }
]

// urbanpool_currentUser
{
  id: string,
  fullName: string,
  email: string,
  createdAt: timestamp
}
```

## Environment
No environment variables required. All configuration is handled internally.

## Browser Support
- Chrome 90+
- Firefox 88+
- Safari 14+
- Edge 90+

## Future Enhancements
- Backend API integration with Node.js/Express
- Real-time ride matching algorithm
- Push notifications
- User profile customization
- Ride rating and review system
- Admin dashboard

---

## Mathematical Foundations

### Carbon Footprint Reduction

The environmental impact of carpooling is calculated using the following formula:

$$
C_{saved} = (N_{vehicles} - 1) \times D \times E_{car} \times F_{carbon}
$$

Where:
- $C_{saved}$ = Total carbon dioxide saved (kg CO₂)
- $N_{vehicles}$ = Number of individual vehicles replaced
- $D$ = Distance traveled (km)
- $E_{car}$ = Average car energy consumption (L/100km)
- $F_{carbon}$ = Carbon emission factor (2.31 kg CO₂/L)

**Example Calculation:**
For a 20km trip with 3 passengers sharing one vehicle instead of 3 cars:
$$
C_{saved} = (3-1) \times 20 \times 8 \times 2.31 = 739.2 \text{ kg CO}_2
$$

### Ride Matching Score Algorithm

The compatibility score between a rider and driver is computed using:

$$
S_{match} = w_1 \cdot D_{route} + w_2 \cdot T_{time} + w_3 \cdot P_{price} + w_4 \cdot R_{rating}
$$

Where:
- $S_{match}$ = Overall match score (0-100)
- $w_1, w_2, w_3, w_4$ = Weight coefficients (summing to 1)
- $D_{route}$ = Route deviation factor (0-100)
- $T_{time}$ = Time preference match (0-100)
- $P_{price}$ = Price competitiveness (0-100)
- $R_{rating}$ = User rating score (0-100)

**Weight Configuration:**
$$
w_1 = 0.35, \quad w_2 = 0.25, \quad w_3 = 0.25, \quad w_4 = 0.15
$$

### Cost Distribution Model

Fair cost splitting among $n$ passengers:

$$
C_{per\_person} = \frac{C_{total}}{n} = \frac{D \times F + T}{n}
$$

Where:
- $C_{per\_person}$ = Cost per passenger
- $C_{total}$ = Total trip cost
- $D$ = Distance (km)
- $F$ = Fuel cost per km
- $T$ = Toll charges
- $n$ = Number of passengers

### User Rating System

Bayesian average rating for reliability:

$$
\bar{R}_u = \frac{\sum_{i=1}^{n} R_i + m \times C}{\sum_{i=1}^{n} 1 + m}
$$

Where:
- $\bar{R}_u$ = Adjusted rating for user $u$
- $R_i$ = Individual ratings given
- $m$ = Minimum number of ratings for credibility (default: 5)
- $C$ = Mean rating across all users (default: 3.5)

---

## System Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                        CLIENT LAYER                          │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────────────┐   │
│  │  Landing    │  │   Auth      │  │     Dashboard       │   │
│  │   Page      │  │   Page      │  │      (Home)         │   │
│  └─────────────┘  └─────────────┘  └─────────────────────┘   │
│         │               │                    │               │
│         └───────────────┼────────────────────┘               │
│                         ▼                                     │
│              ┌─────────────────────┐                          │
│              │   React Router v6   │                          │
│              │   Route Guards      │                          │
│              └─────────────────────┘                          │
└─────────────────────────────────────────────────────────────┘
                           │
                           ▼
┌─────────────────────────────────────────────────────────────┐
│                     STATE LAYER                              │
│  ┌───────────────────┐        ┌───────────────────────────┐  │
│  │   AuthContext     │◄──────►│     ToastContext          │  │
│  │   - User State    │        │     - Notifications       │  │
│  │   - Login/Logout  │        │     - Message Queue       │  │
│  └───────────────────┘        └───────────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
                           │
                           ▼
┌─────────────────────────────────────────────────────────────┐
│                   PERSISTENCE LAYER                         │
│  ┌─────────────────────────────────────────────────────┐    │
│  │                   localStorage                        │    │
│  │  ┌─────────────┐  ┌─────────────┐  ┌──────────────┐  │    │
│  │  │urbanpool_   │  │urbanpool_   │  │urbanpool_    │  │    │
│  │  │users        │  │currentUser  │  │rides         │  │    │
│  │  └─────────────┘  └─────────────┘  └──────────────┘  │    │
│  └─────────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────────┘
```

---

## Performance Metrics

### React Optimization Techniques

| Metric | Target | Implementation |
|--------|--------|----------------|
| First Contentful Paint | < 1.5s | Code splitting with React.lazy |
| Time to Interactive | < 3s | Lazy loading routes |
| Bundle Size (main) | < 150KB | Tree shaking, Vite optimization |
| Lighthouse Score | > 90 | Optimized assets, proper sizing |

### State Update Complexity

$$
O(\text{re-render}) = O(\text{component depth}) \times O(\text{context providers})
$$

Using React.memo and useMemo:
$$
O(\text{optimized}) = O(1) \quad \text{for unchanged branches}
$$

---

## LaTeX Formulas Reference

### Distance Calculation (Haversine Formula)
$$
d = 2R \cdot \arcsin\left(\sqrt{\sin^2\left(\frac{\phi_2 - \phi_1}{2}\right) + \cos(\phi_1) \cdot \cos(\phi_2) \cdot \sin^2\left(\frac{\lambda_2 - \lambda_1}{2}\right)}\right)
$$

### Surge Pricing Model
$$
P_{surge} = P_{base} \times \left(1 + \frac{D_{demand} - S_{supply}}{S_{supply} \times K}\right)
$$
Where $K$ is the sensitivity constant.

### Arrival Time Estimation
$$
T_{arrival} = T_{departure} + \frac{D}{V_{avg}} + \sum_{i=1}^{n} W_i
$$
Where $W_i$ represents waiting time at each stop.

---

## Security Considerations

### Password Strength Scoring

$$
S_{password} = \sum_{i=1}^{6} w_i \cdot c_i
$$

| Check $c_i$ | Condition | Weight $w_i$ |
|-------------|-----------|--------------|
| Length ≥ 8 | Boolean | 0.15 |
| Length ≥ 12 | Boolean | 0.10 |
| Has uppercase | Boolean | 0.15 |
| Has lowercase | Boolean | 0.15 |
| Has numbers | Boolean | 0.20 |
| Has special chars | Boolean | 0.25 |

**Thresholds:**
- $S < 0.5$: Weak (Red)
- $0.5 \leq S < 0.75$: Medium (Yellow)
- $S \geq 0.75$: Strong (Green)

### Session Token Management
In production, JWT tokens should follow:
$$
\text{TTL} = T_{issued} + 3600 \text{ seconds} \quad \text{(1 hour expiry)}
$$

---

## API Contract (Future Backend)

### Endpoints

```
POST   /api/auth/register     - Create new user account
POST   /api/auth/login         - Authenticate user
POST   /api/auth/logout        - End user session
GET    /api/rides              - List available rides
POST   /api/rides              - Create new ride offer
GET    /api/rides/:id          - Get ride details
PUT    /api/rides/:id          - Update ride
DELETE /api/rides/:id          - Cancel ride
POST   /api/rides/:id/book     - Book a ride seat
GET    /api/users/profile      - Get user profile
PUT    /api/users/profile      - Update profile
```

### Response Format

```json
{
  "success": true,
  "data": { },
  "meta": {
    "page": 1,
    "total": 100
  },
  "error": null
}
```

---

## Deployment

### Vercel (Recommended)
```bash
npm run build
vercel --prod
```

### Netlify
```bash
npm run build
netlify deploy --prod --dir=dist
```

### Docker
```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build
EXPOSE 3000
CMD ["npm", "start"]
```

---

## License

MIT License - See LICENSE file for details.

---

## Contributors

Built with ❤️ by the UrbanPool Team
