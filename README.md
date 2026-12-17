# Smart Study Planner

## Project Overview
Smart Study Planner is a MERN Stack web application that helps students organize their study schedules, manage study sessions, set reminders, and track their daily study progress.

## Features
- User Registration and Login
- Secure Authentication using JWT
- Add, View, Edit, and Delete Study Sessions
- Mark Sessions as Complete or Pending
- Daily Study Progress Tracking
- Reminder Overview
- Overdue Reminder Detection
- Separate Study Sessions for Each User
- Protected Dashboard

## Technologies Used

**Frontend**
- React.js
- CSS
- Axios
- React Router

**Backend**
- Node.js
- Express.js

**Database**
- MongoDB
- Mongoose

**Authentication**
- JSON Web Token (JWT)
- bcryptjs

## Project Structure

```text
Smart Study Planner/
├── client/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── App.jsx
│   │   ├── App.css
│   │   ├── api.js
│   │   └── main.jsx
│   └── package.json
│
├── server/
│   ├── config/
│   ├── models/
│   ├── routes/
│   ├── middleware/
│   ├── index.js
│   └── package.json
│
├── Screenshots/
└── README.md
```

## Installation and Setup

### 1. Clone the Repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
```

### 2. Install Frontend Dependencies

```bash
cd client
npm install
```

### 3. Install Backend Dependencies

```bash
cd server
npm install
```

### 4. Environment Variables

Create a `.env` file inside the server folder.

Required variables:

```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_secret_key
```

Do not upload your actual `.env` file to GitHub.

### 5. Run the Application

Start the backend from the server folder:

```bash
node index.js
```

Start the frontend from the client folder:

```bash
npm run dev
```

## API Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| POST | /api/auth/register | Register user |
| POST | /api/auth/login | Login user |
| GET | /api/sessions | Get sessions |
| POST | /api/sessions | Add session |
| PUT | /api/sessions/:id | Update session |
| DELETE | /api/sessions/:id | Delete session |

## Testing

The application was tested for:
- User registration and login
- Session creation and editing
- Session deletion
- Complete and Pending status
- Reminder and overdue detection
- Data persistence after refresh
- Separate user accounts
- Protected dashboard access

## Conclusion

Smart Study Planner provides an organized and convenient way for students to manage their study schedules and monitor their daily progress using a web-based application.