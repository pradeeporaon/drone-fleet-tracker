# Drone Fleet Tracker

A full-stack web application for managing drone fleet records through a web interface and RESTful API. The application supports drone registration, retrieval, updating and deletion, with MongoDB for persistent data storage.

**Live Demo:** https://drone-fleet-tracker-frontend.onrender.com/

**GitHub:** https://github.com/pradeeporaon/drone-fleet-tracker

## Features

- Register new drones.
- View all registered drones.
- Retrieve individual drone records.
- Update existing drone information.
- Delete drone records.
- Store drone information in MongoDB.
- Interact with the backend through a React-based interface.
- Access the deployed application through Render.

## Technology Stack

**Frontend**
- React.js
- Vite
- JavaScript
- HTML5
- CSS3

**Backend**
- Node.js
- Express.js
- REST API

**Database**
- MongoDB
- Mongoose

**Deployment and Tools**
- Render
- Git
- GitHub
- VS Code
- Thunder Client / Postman

## System Architecture

The application follows a client-server architecture.

```text
React Frontend (Vite)
        |
        | HTTP Requests / JSON
        |
Express.js REST API
        |
        | Mongoose
        |
    MongoDB
```

### Request Flow

1. The user performs an operation through the React frontend.
2. The frontend sends an HTTP request to the Express backend.
3. Express processes the request through the appropriate API route.
4. Mongoose interacts with MongoDB.
5. The backend returns a JSON response to the frontend.
6. The frontend updates the displayed information.

## API Endpoints

Base URL (local): `http://localhost:3000`

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/health` | Check API health |
| GET | `/api/drones` | Retrieve all drones |
| GET | `/api/drones/:id` | Retrieve a drone by ID |
| POST | `/api/drones` | Register a new drone |
| PUT | `/api/drones/:id` | Update a drone |
| DELETE | `/api/drones/:id` | Delete a drone |

## Drone Data Model

The drone records use the following fields:

| Field | Type | Description |
|---|---|---|
| serialNumber | String | Unique drone identifier |
| model | String | Drone model name |
| status | String | Operational status |
| flightHours | Number | Recorded flight hours |

Supported status values:
- active
- under_maintenance
- retired

## Local Installation and Setup

### Prerequisites

- Node.js 22 or newer
- MongoDB local installation or MongoDB Atlas account
- Git
- VS Code

### 1. Clone the repository

```bash
git clone https://github.com/pradeeporaon/drone-fleet-tracker.git
cd drone-fleet-tracker
```

### 2. Configure the backend

```bash
cd server
npm install
```

Create a `.env` file using `.env.example` as a reference.

Configure your MongoDB connection string:

```env
MONGODB_URI=your_mongodb_connection_string
PORT=3000
```

Keep your `.env` file private. Never commit database credentials to GitHub.

### 3. Start the backend

```bash
npm run dev
```

The API runs locally at:

`http://localhost:3000`

Check the health endpoint:

`http://localhost:3000/api/health`

### 4. Start the frontend

Open another terminal:

```bash
cd client
npm install
```

Configure the frontend API URL in the appropriate Vite environment file:

```env
VITE_API_URL=http://localhost:3000
```

Start the frontend:

```bash
npm run dev
```

Open the local URL displayed by Vite in your browser.

## Deployment

The application is deployed using Render.

- Frontend: https://drone-fleet-tracker-frontend.onrender.com/
- Backend: Deployed separately on Render.
- Database: MongoDB Atlas.

The frontend communicates with the deployed backend through REST API requests.

## Future Improvements

- Automated API testing using Jest and Supertest.
- Input validation and centralized error handling.
- Pagination and filtering.
- Authentication and authorization.
- Flight record management.
- Maintenance scheduling and tracking.
- CI/CD using GitHub Actions.
- Docker containerization.

## Learning Outcomes

- Developed RESTful APIs using Node.js and Express.
- Implemented CRUD operations.
- Worked with MongoDB and Mongoose for data persistence.
- Integrated a React frontend with backend APIs.
- Debugged frontend and backend integration issues.
- Deployed a full-stack application using Render.

## Author

**Pradeep Oraon**

GitHub: https://github.com/pradeeporaon

LinkedIn: https://linkedin.com/in/pradeep-oroan/