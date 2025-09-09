# FitStream Mobile Authentication System

This document provides an overview of the authentication system implemented in the FitStream mobile application.

## Features

- **User Registration**: New users can create an account with email and password
- **User Login**: Existing users can login with their credentials
- **Password Reset**: Users can request a password reset link via email
- **Profile Management**: Users can update their display name and password
- **Logout**: Users can securely logout from the application

## Implementation Details

### Firebase Authentication

The authentication system utilizes Firebase Authentication for secure user management:

- Email/Password authentication
- Secure password storage and reset mechanism
- Real-time authentication state persistence

### User Data Storage

User profile data is stored in Firestore with the following structure:

```
users/
  ├── [user_id]/
  │     ├── name: string
  │     ├── email: string
  │     ├── createdAt: timestamp
```

### Authentication Flow

1. **Registration**:
   - User provides name, email, and password
   - Account created in Firebase Auth
   - User profile created in Firestore
   - User automatically logged in

2. **Login**:
   - User enters email and password
   - Firebase Auth validates credentials
   - On success, user is redirected to the main app

3. **Authentication State**:
   - `AuthContext` provides authentication state to the entire app
   - Real-time updates of authentication status
   - Automatic redirection based on auth state

## Components

- **Login Screen**: `/views/Auth/Login.tsx`
- **Register Screen**: `/views/Auth/Register.tsx`
- **Forgot Password Screen**: `/views/Auth/ForgotPassword.tsx`
- **Profile Settings Screen**: `/views/Auth/ProfileSettings.tsx`
- **Auth Context Provider**: `/models/AuthContext.tsx`
- **Logout Button Component**: `/components/Auth/LogoutButton.tsx`
- **User Avatar Component**: `/components/Auth/UserAvatar.tsx`

## Usage

To use the authentication system in other components:

```jsx
import { useAuth } from '../../models/AuthContext';

const MyComponent = () => {
  const { user, loading, signIn, signUp, logout, forgotPassword } = useAuth();

  // Now you can use these functions and values
  // For example, to check if a user is logged in:
  if (!user) {
    return <Text>Please login to continue</Text>;
  }

  return <Text>Welcome, {user.displayName}!</Text>;
};
```

## Security Considerations

- All authentication operations are performed on the server-side via Firebase
- Passwords are never stored in plain text
- Authentication state is securely maintained
- Sensitive operations (e.g., password change) require re-authentication 