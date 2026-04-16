# AgriLink Pro - Copilot Instructions

## Project Overview
AgriLink Pro is a smart agricultural workforce and machinery management platform that connects farmers with labour teams and machine owners.

## Tech Stack
- **Frontend**: React + Vite + Tailwind CSS
- **Backend**: Node.js + Express
- **Database**: PostgreSQL

## Project Structure
```
backend/
  src/
    app.js          - Express app setup
    db/pool.js      - PostgreSQL connection pool
    middleware/auth.js - JWT authentication
    routes/auth.js  - Registration and login endpoints
    routes/works.js - Work posting and management
  sql/schema.sql    - Database schema
  server.js         - Server entry point

frontend/
  src/
    App.jsx         - Main router
    routes/
      Login.jsx             - Login page
      RegisterFarmer.jsx    - Farmer registration
      RegisterLabour.jsx    - Labour team registration  
      RegisterMachine.jsx   - Machine owner registration
      FarmerDashboard.jsx   - Farmer work management
      LabourDashboard.jsx   - Labour team work view
      MachineDashboard.jsx  - Machine owner work view
    components/
      Sidebar.jsx       - Navigation sidebar
      StatCard.jsx      - Statistics display card
      ProtectedRoute.jsx - Auth route wrapper
```

## Key Features
1. **User Registration**: Three user types - Farmer, Labour Team, Machine Owner
2. **Work Posting**: Farmers can post labour or machine work
3. **Work Acceptance**: Labour teams/machine owners can accept posted works
4. **Worker Selection**: Labour team leaders can select specific workers for jobs

## API Endpoints
- `POST /api/auth/register/:role` - Register user
- `POST /api/auth/login` - Login
- `GET /api/auth/me` - Get current user profile
- `POST /api/works` - Create work (farmers only)
- `GET /api/works` - List works (filtered by role)
- `PATCH /api/works/:id/status` - Update work status

## Running the Project
1. Start PostgreSQL and run the schema
2. Backend: `cd backend && npm run dev`
3. Frontend: `cd frontend && npm run dev`

## Environment Variables
- Backend requires: `PORT`, `DATABASE_URL`, `JWT_SECRET`, `CORS_ORIGIN`
- Frontend requires: `VITE_API_BASE`
