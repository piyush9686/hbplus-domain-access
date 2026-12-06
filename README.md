HBPlus Access – Secure Workspace

About the Project

HBPlus Access is a cross-platform application developed using React Native and React Native Web. It allows users to log in using their Google account and provides access only to people who have an official HBPlus email address.

The application has two types of users:

- User: Can access the normal dashboard.
- Admin: Has access to administrator features.

Technologies Used

Frontend

- React Native
- Expo
- React Native Web
- JavaScript

Backend

- Node.js
- Express.js
- JSON Web Token (JWT)

Authentication and Database

- Firebase Authentication
- Google Sign-In
- Cloud Firestore

Project Structure

domain-access-platform/
│
├── frontend/
│   ├── App.js
│   ├── src/
│   │   ├── config/
│   │   └── services/
│   ├── package.json
│   └── .env
│
├── backend/
│   ├── config/
│   │   └── serviceAccountKey.json
│   ├── src/
│   │   ├── config/
│   │   ├── middleware/
│   │   ├── routes/
│   │   └── server.js
│   ├── package.json
│   └── .env
│
├── .gitignore
└── README.md

Setup Instructions

1. Requirements

Before running the project, install:

- Node.js
- npm
- Visual Studio Code
- Git

You also need a Firebase project.

2. Clone the Repository

Download the project from GitHub or clone it using:

git clone YOUR_GITHUB_REPOSITORY_URL

Open the project folder in VS Code.

3. Setup the Frontend

Open a terminal and run:

cd frontend
npm install

Create a ".env" file inside the frontend folder and add the Firebase configuration and Google OAuth Web Client ID.

Also configure the backend API URL:

EXPO_PUBLIC_API_URL=http://localhost:5000

Run the frontend:

npx expo start --web

The application will open in the browser.

4. Setup the Backend

Open another terminal:

cd backend
npm install

Create a ".env" file inside the backend folder.

Add the required settings:

PORT=5000
NODE_ENV=development
ALLOWED_DOMAIN=hbplus.fit
ALLOW_TEST_EMAILS=false
JWT_SECRET=YOUR_SECRET_KEY
JWT_EXPIRES_IN=7d
ADMIN_EMAILS=
FRONTEND_ORIGIN=http://localhost:8081

Add your Firebase Admin service account JSON file inside:

backend/config/serviceAccountKey.json

The Firebase service account file is private and should never be uploaded to GitHub.

Start the backend:

npm start

The backend will run on port 5000.

Authentication Flow

The application uses Google Sign-In through Firebase Authentication.

The login process works in the following way:

1. The user opens the application and clicks on Continue with Google.
2. Google asks the user to select an account.
3. Firebase Authentication verifies the Google account.
4. The frontend receives a Firebase ID token.
5. The frontend sends this token to the backend.
6. The backend verifies the token using Firebase Admin SDK.
7. The backend checks the user's email address and whether the email is verified.
8. If the email is allowed, the backend creates a JWT session.
9. The user's details and role are stored in Firestore.
10. The user is redirected to the dashboard.

For web users, the session is stored in a secure HTTP-only cookie. For mobile users, the session token is stored using Expo SecureStore.

How Domain Restriction Works

The main purpose of this project is to allow only official HBPlus email accounts.

The application checks whether the user's email address ends with:

@hbplus.fit

For example:

Email address| Access
user@hbplus.fit| Allowed
admin@hbplus.fit| Allowed
user@gmail.com| Denied
user@yahoo.com| Denied

The backend performs this check after verifying the Firebase ID token.

If the email does not belong to the allowed domain, the backend returns an access-denied message:

Access restricted. Please login using your official domain email.

This check is also performed by the authentication middleware when a user tries to access protected routes.

Therefore, users cannot access protected backend features just by opening a dashboard URL.

User and Admin Roles

The application supports two roles:

User

- Can log in using an authorized HBPlus email.
- Can access the normal dashboard.
- Cannot access administrator-only routes.

Admin

- Can log in using an authorized HBPlus email.
- Can access administrator-only routes.
- Has additional permissions compared to a normal user.

Admin email addresses are configured in the backend ".env" file:

ADMIN_EMAILS=admin@hbplus.fit

The backend checks the logged-in user's email against this list and assigns the appropriate role.

Security Features

The project includes:

- Google Authentication.
- Firebase ID token verification on the backend.
- Official email domain restriction.
- JWT-based session authentication.
- HTTP-only cookies for web sessions.
- SecureStore for mobile session tokens.
- Protected routes using authentication middleware.
- Separate User and Admin roles.
- Environment variables for private configuration.
- Rate limiting on authentication routes.

Logout

When a user clicks the Logout button, the application sends a logout request to the backend.

The session cookie is cleared on web, and the stored session token is cleared on mobile.

The user is then returned to the login screen.

Deployment

The project uses separate hosting for the frontend and backend:

- Netlify: Frontend hosting.
- Render: Backend hosting.
- Firebase: Authentication and database.

Both frontend and backend are maintained in the same GitHub repository.

Conclusion

HBPlus Access provides a simple and secure way for authorized HBPlus members to access a common workspace. Google Authentication makes login easy, while backend domain verification ensures that only official "@hbplus.fit" accounts can access the application.