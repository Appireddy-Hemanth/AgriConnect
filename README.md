# AgriLink Pro

Smart Agricultural Workforce and Machinery Management Platform - connecting farmers with labour teams and machine owners.

## Features

### Farmer Dashboard
- **Upload Labour Work**: Post jobs requiring labourers with details like number needed, work type (seeding, grass removal, etc.), payment per labour, schedule, and contact info
- **Upload Machine Work**: Post jobs for tractors, harvesters, drones, or JCBs with specific work types, acres, and payment details
- **Current Works**: View all posted works awaiting acceptance
- **Accepted Works**: Track works that have been accepted by labour teams or machine owners

### Labour Team Dashboard
- **Current Works**: Browse available labour jobs posted by farmers
- **Accept Work**: Select specific team members for each job based on farmer requirements
- **Accepted Works**: View jobs the team has committed to

### Machine Owner Dashboard
- **Current Works**: View machine work requests matching your machine type
- **Accept Work**: Accept jobs for your registered machinery
- **Accepted Works**: Track accepted machine work assignments

## Local Setup

### Prerequisites
- Node.js 18+
- PostgreSQL 14+

### Database
1. Create a database named `agrilink`.
2. Create a user and set a password, or reuse an existing user.
3. Run the schema in `backend\sql\schema.sql`.

### Backend
1. Copy `backend\.env.example` to `backend\.env` and update values.
2. Install dependencies:
   - `cd backend`
   - `npm install`
3. Start the API:
   - `npm run dev`

### Frontend
1. Copy `frontend\.env.example` to `frontend\.env` and update values if needed.
2. Install dependencies:
   - `cd frontend`
   - `npm install`
3. Start the app:
   - `npm run dev`

## User Registration

### Farmer Registration
Required fields: Full name, Age, Phone (10 digits), Village, Mandal, District, Username, Password

### Labour Team Registration
Required fields: Team size (3-15 members), Team leader name, Mobile, Village, Mandal, District, Team name (username), Password, Worker list

### Machine Owner Registration
Required fields: Owner name, Mobile, Village, Mandal, District, Machine type (Tractor/Harvester/Drone/JCB), Machine capacity, Availability status, Username, Password

## Work Types

### Labour Work Types
- Seeding
- Grass Removal
- Harvesting
- Weeding
- Transplanting

### Machine Work Types
- **Tractor**: Ploughing, Seeding, Leveling, Tilling
- **Harvester**: Crop harvesting by type and acres
- **Drone**: Spraying, Surveying, Seeding
- **JCB**: Digging, Leveling, Loading

## Default Roles
- Farmer
- Labour Team Leader
- Machine Owner
- Admin

## Notes
- Admin registration is available at `/register/admin` and requires `ADMIN_INVITE_CODE`.
- The API uses JWT with 8-hour expiry.
- Password and confirm password must match during registration.
