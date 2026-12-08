
# UrbanPool

**A Smart Carpooling Platform**

UrbanPool is a full-stack carpooling web application that connects drivers with passengers travelling along similar routes. It allows drivers to publish available rides and passengers to search, request, and book seats.

The platform provides role-based access for riders, drivers, and administrators, along with driver verification and ride management.

## Live Demo

**Live Application:** [View UrbanPool](https://urbanpool.vercel.app/)

## Features

### User Authentication
- User registration and login.
- Secure password hashing using bcrypt.
- JWT-based authentication.
- Persistent login sessions.
- Profile management.

### Rider
- Search available rides by source, destination, and date.
- View ride details, driver information, and available seats.
- Send booking requests to drivers.
- Track booking status.

### Driver
- Apply for driver verification by submitting licence and vehicle details.
- Publish rides with route, departure time, available seats, and price.
- View booking requests from passengers.
- Accept or reject booking requests.
- Manage published rides and cancel rides.

### Admin Dashboard
- View platform statistics.
- Review and approve or reject driver applications.
- Manage users and monitor published rides.
- View booking information.

## System Architecture

UrbanPool follows a client-server architecture. The React frontend communicates with the Express backend through REST APIs. The backend handles authentication, business logic, authorization, and database operations.

```mermaid
flowchart TB
    U["Users<br/>Rider | Driver | Admin"]

    subgraph FRONTEND["Frontend - React + Vite"]
        UI["React Application"]
        ROUTER["React Router<br/>Protected Routes"]
        AUTH["AuthContext<br/>ToastContext"]
        API["Central API Client<br/>Fetch + JWT"]
        PAGES["Landing | Auth | Home | Admin"]
        
        UI --> ROUTER
        ROUTER --> PAGES
        PAGES --> AUTH
        PAGES --> API
    end

    subgraph BACKEND["Backend - Node.js + Express"]
        SERVER["Express Server"]
        MW["Middleware<br/>JWT Authentication<br/>Role Authorization"]
        
        subgraph ROUTES["REST API Routes"]
            AR["/api/auth"]
            RR["/api/rides"]
            DR["/api/driver"]
            ADR["/api/admin"]
        end
        
        LOGIC["Application Logic<br/>Validation | Booking<br/>Driver Verification"]
        
        SERVER --> MW
        MW --> ROUTES
        ROUTES --> LOGIC
    end

    subgraph DATA["Data Layer"]
        DB[("MySQL Database<br/>Users | Rides<br/>Bookings | Driver Applications")]
        FILES["Local Upload Storage<br/>Driver Licence Documents"]
    end

    U --> UI
    API <-->|"HTTP / JSON<br/>REST API"| SERVER
    LOGIC <--> DB
    LOGIC --> FILES
```

### Architecture Overview

1. **Presentation Layer:** React components provide the user interface for riders, drivers, and administrators.
2. **Routing and State Management:** React Router handles navigation and protected routes. Context API manages authentication and notifications.
3. **API Communication:** A centralized API client sends HTTP requests to the backend and attaches JWT tokens for authenticated requests.
4. **Backend Layer:** Express handles incoming requests, routes them to the appropriate controllers, and applies authentication and role-based authorization middleware.
5. **Data Layer:** MySQL stores user accounts, rides, bookings, and driver applications. Uploaded licence documents are stored in the server's upload directory.

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React.js, Vite, JavaScript |
| Routing | React Router |
| Maps | Leaflet, React Leaflet |
| Backend | Node.js, Express.js |
| Database | MySQL |
| Authentication | JWT, bcryptjs |
| File Uploads | Multer |
| API Communication | Fetch API, REST |
| Development | Nodemon, npm |

## Project Structure

```text
UrbanPool/
│
├── public/
│   ├── car.png
│   └── logo-carpool.png
│
├── src/
│   ├── components/
│   │   ├── AnimatedBackground.jsx
│   │   └── Navbar.jsx
│   │
│   ├── context/
│   │   ├── AuthContext.jsx
│   │   └── ToastContext.jsx
│   │
│   ├── pages/
│   │   ├── LandingPage.jsx
│   │   ├── AuthPage.jsx
│   │   ├── HomePage.jsx
│   │   └── AdminPage.jsx
│   │
│   ├── __tests__/
│   ├── api.js
│   ├── App.jsx
│   └── main.jsx
│
├── server/
│   ├── routes/
│   │   ├── auth.js
│   │   ├── rides.js
│   │   ├── driver.js
│   │   ├── admin.js
│   │   └── geocode.js
│   │
│   ├── uploads/
│   ├── db.js
│   ├── middleware.js
│   ├── schema.sql
│   └── index.js
│
├── .env.example
├── package.json
└── README.md
```

## Database Design

The application uses MySQL with four primary tables:

| Table | Purpose |
|---|---|
| `users` | Stores user details, credentials, roles, and ratings |
| `rides` | Stores ride routes, schedules, seats, prices, and status |
| `bookings` | Stores passenger booking requests and their status |
| `driver_applications` | Stores driver verification and vehicle details |

### Main Relationships

- A user can publish multiple rides.
- A ride can receive multiple booking requests.
- A passenger can book multiple rides.
- A user can submit driver verification details.
- An administrator reviews driver applications.

## API Overview

| Endpoint | Method | Description |
|---|---|---|
| `/api/auth/register` | POST | Register a new user |
| `/api/auth/login` | POST | Authenticate a user |
| `/api/auth/me` | GET | Retrieve current user |
| `/api/auth/profile` | PUT | Update user profile |
| `/api/rides` | GET | Search available rides |
| `/api/rides` | POST | Publish a ride |
| `/api/rides/:id/book` | POST | Request a ride booking |
| `/api/rides/my-published` | GET | Retrieve driver's rides |
| `/api/rides/my-bookings` | GET | Retrieve passenger bookings |
| `/api/driver/apply` | POST | Submit driver application |
| `/api/driver/status` | GET | Check driver application status |
| `/api/admin/stats` | GET | Retrieve platform statistics |
| `/api/admin/applications` | GET | View driver applications |
| `/api/admin/users` | GET | View registered users |
| `/api/admin/rides` | GET | View published rides |

## Security

- Passwords are hashed using bcrypt.
- JWT tokens are used for authentication.
- Middleware protects authenticated API routes.
- Role-based authorization restricts driver and administrator operations.
- Parameterized SQL queries are used for database operations.
- Driver licence uploads are restricted by file type and size.

## Future Scope

- Real-time notifications for booking updates.
- Advanced route-based ride matching.
- Integrated online payments.
- Ride ratings and reviews.
- Improved deployment and cloud-based document storage.
