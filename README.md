# FitStream - Mobile

## Prerequisites

- **Node.js & npm:** Install the latest LTS version from [Node.js](https://nodejs.org/).
- **React Native CLI:** Use the community CLI with:
  ```
  npx @react-native-community/cli
  ```
- **CocoaPods (for iOS)** install using:
  ```
  sudo gem install cocoapods
  ```
- **Note**: For iOS development, ensure Xcode is installed and up-to-date. (You can download it from the App Store)

## Installation
After cloning the repo, `cd FitStreamMobile`.

- install npm dependencies:
```
npm install
```
- Install CocoaPods dependencies (iOS only)
```
cd ios
pod install
cd ..
```
**Note: EVERYTIME you install new package via npm, you need to also do the above `pod install` to properly install the packages.**

## Running the app
First make sure in FitStreamMobile directory, then
To run on **iOS**:
```
npx react-native run-ios
```
or click on `FitStreamMobile.xcworkspace`, and click run in Xcode.


To run on **Android**:

```
npx react-native run-android
```
 You also need to create a `local.properties` file under `FitStreamMobile/android/` with the following content (replace path if your SDK is located elsewhere):

```
sdk.dir=/Users/your-username/Library/Android/sdk
```


# FitStream - Server
The server handles channels creation, payment process for the FitStream mobile app.

## Prerequisites
Node.js & npm: Install the latest LTS version from Node.js (https://nodejs.org/).

## Installation
After cloning the repo, follow these steps:

Navigate to the server directory: `cd Services`

Install npm dependencies: `npm install`

## Running the Server
Before running, make sure you pass your current computer IP Address to the `FitStreamMobile/utils/api.config.ts`. For example:
```
backendUrl: "http://192.0.0.3:3000/api"  // change the '192.0.0.3' to your current IP Address
```

After changing the IP Address, ensure you are in the Services directory, then:

Start the server: `npm start`

The server will run on http://localhost:3000.
