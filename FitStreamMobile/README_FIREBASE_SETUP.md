# Firebase Setup Guide for FitStream Mobile

This guide explains how to properly set up Firebase in your FitStream Mobile React Native app.

## Prerequisites

- Firebase account
- React Native project (FitStreamMobile)
- Basic knowledge of iOS and Android development

## Step 1: Create a Firebase Project

1. Go to the [Firebase Console](https://console.firebase.google.com/)
2. Click "Add project" and follow the setup steps
3. Give your project a name (e.g., "FitStream")
4. Follow the prompts to complete the project creation

## Step 2: Register Your Apps

### Android Setup

1. In the Firebase console, click the Android icon to add an Android app
2. Enter your app's package name (found in `android/app/build.gradle` as `applicationId`)
3. Download the `google-services.json` file
4. Place this file in your project's `android/app/` directory

### iOS Setup

1. In the Firebase console, click the iOS icon to add an iOS app
2. Enter your app's Bundle ID (found in Xcode project settings)
3. Download the `GoogleService-Info.plist` file
4. Place this file in your Xcode project (open Xcode and drag the file into your project)

## Step 3: Install Required Dependencies

The project already has these dependencies, but if you're starting from scratch:

```bash
# Install base Firebase package
npm install @react-native-firebase/app

# Install Auth and Firestore packages
npm install @react-native-firebase/auth @react-native-firebase/firestore
```

## Step 4: Update Native Configurations

### Android Configuration

1. Modify `android/build.gradle` to include the Google services plugin:

```gradle
buildscript {
  dependencies {
    // ... other dependencies
    classpath 'com.google.gms:google-services:4.3.15'
  }
}
```

2. Modify `android/app/build.gradle` to apply the plugin:

```gradle
apply plugin: 'com.android.application'
apply plugin: 'com.google.gms.google-services' // Add this line
```

### iOS Configuration

1. Install pods:

```bash
cd ios && pod install && cd ..
```

## Step 5: Initialize Firebase

Firebase is automatically initialized in React Native when you import the package. Make sure your `index.js` file includes:

```javascript
import '@react-native-firebase/app';
```

## Troubleshooting

### "No Firebase app has been initialized" Error

This error typically occurs when:

1. Firebase hasn't been properly initialized
2. The native configuration files (`google-services.json` or `GoogleService-Info.plist`) are missing or incorrectly placed
3. The app ID in these files doesn't match your app's ID

Solutions:

1. Double-check the placement of configuration files
2. Ensure all dependencies are correctly installed
3. Clean and rebuild your project:

```bash
# For Android
cd android && ./gradlew clean && cd ..
npx react-native run-android

# For iOS
cd ios && pod install && cd ..
npx react-native run-ios
```

## Verification

To verify your Firebase setup is working correctly:

1. Add a simple Firebase operation in your app (e.g., log a test user in)
2. Check the Firebase console to see if the operation is recorded
3. Verify that no Firebase initialization errors appear in your console

## Resources

- [React Native Firebase Documentation](https://rnfirebase.io/)
- [Firebase Documentation](https://firebase.google.com/docs) 