# GetFly Personal To-Do App

A personal task management web application developed as part of the **GetFly Technologies Full Stack Developer Intern – Web Assignment (December 2026)**.

## 1. Project Overview

GetFly Personal To-Do App is a multi-user task management application that allows users to register, log in and manage their personal tasks.

Each user has a separate account and can access only their own tasks. Task ownership and access restrictions are enforced by the backend.

## 2. Features

### User Accounts
- User registration.
- User login and logout.
- Secure password hashing.
- JWT-based authentication.
- Protected application routes.

### Task Management
- Create, view, edit and delete personal tasks.
- Mark tasks as completed.
- Reopen completed tasks.
- Task title and description.
- Low, Medium and High priority.
- Due date and time.

### Task Overview
- View pending tasks.
- View completed tasks.
- View overdue tasks.
- View upcoming tasks.
- Search tasks by title and description.
- Filter tasks by status and priority.

### Profile Management
- View profile details.
- Update name and email.
- Change password using the current password.

### User Privacy
- Every task belongs to the user who created it.
- Backend-enforced task ownership.
- Users cannot read, edit, complete or delete another user's tasks.
- No admin login, task sharing or task assignment.

## 3. Technology Stack

| Component | Technology |
|---|---|
| Frontend | React.js |
| Frontend tooling | Vite |
| Routing | React Router DOM |
| Styling | CSS |
| Backend | Node.js |
| Backend framework | Express.js |
| Database | MongoDB Atlas |
| Database ODM | Mongoose |
| Authentication | JSON Web Token (JWT) |
| Password hashing | bcryptjs |
| API communication | REST API using Fetch |
| Version control | Git and GitHub |

## 4. Project Structure

```text
getfly-personal-todo/
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── hooks/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── utils/
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── index.html
│   └── package.json
│
├── backend/
│   ├── src/
│   │   ├── config/
│   │   ├── middleware/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── bootstrap.js
│   │   └── server.js
│   ├── .env.example
│   └── package.json
│
├── .gitignore
└── README.md
```

## 5. Requirements

- Node.js and npm.
- MongoDB Atlas account or a MongoDB instance.
- Git.

## 6. Installation and Setup

### Step 1: Clone the Repository

```bash
git clone https://github.com/ayush3038/getfly-personal-todo.git
cd getfly-personal-todo
```

### Step 2: Backend Setup

Navigate to the backend directory:

```bash
cd backend
npm install
```

Create a `.env` file using the provided example:

**Windows PowerShell:**

```powershell
Copy-Item .env.example .env
```

Configure the environment variables inside `backend/.env`:

```env
PORT=5000
CLIENT_URL=http://localhost:5173
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_random_secret
```

Replace the example values with your own configuration.

| Variable | Description |
|---|---|
| PORT | Backend server port |
| CLIENT_URL | Frontend application origin |
| MONGODB_URI | MongoDB connection string |
| JWT_SECRET | Secret used to sign and verify JWTs |

Never upload actual database credentials, passwords or secrets to GitHub.

Start the backend:

```bash
npm run dev
```

The backend runs at:

`http://localhost:5000`

### Step 3: Frontend Setup

Open another terminal and navigate to the frontend directory:

```bash
cd frontend
npm install
npm run dev
```

The frontend runs at:

`http://localhost:5173`

### Step 4: Production Build

From the frontend directory:

```bash
npm run build
npm run preview
```

## 7. API Endpoints

All task and profile endpoints require an authenticated JWT Bearer token.

### Authentication

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/register` | Register a new user |
| POST | `/api/auth/login` | User login |
| GET | `/api/auth/me` | Get authenticated user |
| POST | `/api/auth/logout` | Logout endpoint |

### Task Management

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/tasks` | Get personal tasks |
| POST | `/api/tasks` | Create a task |
| GET | `/api/tasks/:id` | Get task details |
| PATCH | `/api/tasks/:id` | Update task details |
| PATCH | `/api/tasks/:id/status` | Complete or reopen a task |
| DELETE | `/api/tasks/:id` | Delete a task |

Task listing supports the following query parameters:

- `status`: pending, completed, overdue or upcoming.
- `priority`: Low, Medium or High.
- `q`: Search by task title or description.

### Profile Management

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/profile` | View profile |
| PATCH | `/api/profile` | Update name or email |
| PUT | `/api/profile/password` | Change password |

## 8. Authentication and User Privacy

### Authentication

- Passwords are hashed using bcryptjs before being stored.
- JWT tokens are generated after successful registration or login.
- Protected backend routes verify JWT tokens using authentication middleware.
- The frontend stores the authentication token in sessionStorage.
- Protected API requests send the token through the Authorization Bearer header.

### Task Ownership

Every task document contains a reference to its owner through the `user` field.

The authenticated user's ID is obtained from the verified JWT.

Every task operation checks the task ID together with the authenticated user ID.

Example:

```javascript
const task = await Task.findOne({
  _id: req.params.id,
  user: req.user.id
});
```

Task creation assigns ownership using the authenticated user's ID rather than accepting an arbitrary owner from the frontend.

Task updates only accept permitted task fields, preventing ownership changes through the request body.

These ownership restrictions apply to listing, reading, editing, completing and deleting tasks.

Frontend visibility restrictions are not used as a replacement for backend authorization.

## 9. Testing and Verification

The following tests were performed during development:

- MongoDB Atlas database connection.
- Frontend production build.
- ESLint validation.
- Backend JavaScript syntax checks.
- User registration and login.
- Task creation and viewing.
- Task editing and deletion.
- Task completion and reopening.
- Search and priority filtering.
- Pending, completed, overdue and upcoming filtering.
- Profile viewing and updating.
- Password change and subsequent login.

### Multi-User Privacy Testing

Two separate test accounts were used to verify task isolation.

All six privacy checks passed:

1. A second user could not list another user's tasks.
2. A second user could not read another user's task.
3. A second user could not edit another user's task.
4. A second user could not complete another user's task.
5. A second user could not delete another user's task.
6. The original owner retained access to their own task.

## 10. Security Notes

- Keep `.env` outside version control.
- Never publish database credentials or JWT secrets.
- Use a strong, randomly generated JWT secret.
- Configure MongoDB network access appropriately.
- Enforce authorization on the backend for every protected task operation.

## 11. Assignment Information

**Organization:** GetFly Technologies  
**Assignment:** Personal To-Do App  
**Role:** Full Stack Developer Intern – Web  
**Date:** December 2026

**Frontend:** React.js  
**Backend:** Node.js and Express.js  
**Database:** MongoDB Atlas
