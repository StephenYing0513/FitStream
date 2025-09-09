import React, { useEffect, useState } from 'react';
import { NavigationContainer, DefaultTheme as NavigationDefaultTheme} from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Provider as PaperProvider } from 'react-native-paper';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { View, ActivityIndicator, LogBox } from 'react-native';
import auth, { FirebaseAuthTypes } from '@react-native-firebase/auth';
import { GoogleSignin } from '@react-native-google-signin/google-signin';
import { StripeProvider } from '@stripe/stripe-react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

import { theme } from './style/theme';
import CustomHeader from './components/Header/Header';
import Footer from './components/Footer/Footer';
import { AuthProvider, useAuth } from './models/AuthContext';

// Auth screens
import Login from './views/Auth/Login';
import Register from './views/Auth/Register';
import ForgotPassword from './views/Auth/ForgotPassword';
import ProfileSettings from './views/Auth/ProfileSettings';

// Main app screens
import HomeScreen from './views/HomeScreen';
import ClassScreen from './views/Class/Class';
import ProfileScreen from './views/Profile/Profile';
import BroadcastScreen from './views/LiveStream/BroadcastScreen';
import ViewScreen from './views/LiveStream/ViewScreen';
import Example from './views/Example';
import BecomeCoach from './views/Profile/BecomeCoach';
import TestPage from './views/TestPage';

// Session management screens
import SessionList from './views/LiveSession/SessionList';
import RegisterSession from './views/LiveSession/RegisterSession';
import CreateSession from './views/LiveSession/CreateSession';
import SessionDetails from './views/LiveSession/SessionDetails';

// Follow related screens
import FollowersList from './views/Profile/FollowersList';
import FollowingList from './views/Profile/FollowingList';

// Payment screens
import PaymentHistory from './views/Payment/PaymentHistory';

const Tab = createBottomTabNavigator();
const navTheme = {...NavigationDefaultTheme, colors: { ...NavigationDefaultTheme.colors, primary: theme.colors.primary }};
const Stack = createNativeStackNavigator();

// pages on footer
function MainTabs() {
  return (
    <Tab.Navigator tabBar={props => <Footer {...props} />}>
      <Tab.Screen name="Home" component={HomeScreen} options={{ header: () => <CustomHeader showRightIcons={false} />}}/>
      <Tab.Screen name="Class" component={ClassScreen} options={{header: () => <CustomHeader showRightIcons={false} />}}/>
      <Tab.Screen name="Profile" component={ProfileScreen} options={{header: () => <CustomHeader showRightIcons={false} />}}/>
    </Tab.Navigator>
  );
}

// Auth stack for unauthenticated users
function AuthStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Login" component={Login} />
      <Stack.Screen name="Register" component={Register} />
      <Stack.Screen name="ForgotPassword" component={ForgotPassword} />
    </Stack.Navigator>
  );
}

// App stack for authenticated users
function AppStack() {
  return (
    <Stack.Navigator>
      <Stack.Screen name="Main" component={MainTabs} options={{ headerShown: false }} />
      
      {/* regular pages */}
      <Stack.Screen name="Broadcast" component={BroadcastScreen} options={{ headerShown: false }} />
      <Stack.Screen 
        name="View" 
        component={ViewScreen} 
        options={{ headerShown: false }}
        initialParams={{ userId: "QV1JWxOuTYgZ4qaWd8bOt9od8yl2" }}
      />
      <Stack.Screen name="Example" component={Example} />
      <Stack.Screen name="ProfileSettings" component={ProfileSettings} />
      <Stack.Screen name="BecomeCoach" component={BecomeCoach} options={{ title: "Become a Coach" }} />
      <Stack.Screen name="TestPage" component={TestPage} options={{ title: "Test Page" }} />
      
      {/* Session management screens */}
      <Stack.Screen name="SessionList" component={SessionList} options={{ title: "Live Sessions" }} />
      <Stack.Screen name="RegisterSession" component={RegisterSession} options={{ title: "Register for Session" }} />
      <Stack.Screen name="CreateSession" component={CreateSession} options={{ title: "Create Session" }} />
      <Stack.Screen name="SessionDetails" component={SessionDetails} options={{ title: "Session Details" }} />
      
      {/* Payment screens */}
      <Stack.Screen name="PaymentHistory" component={PaymentHistory} options={{ headerShown: false }} />
      
      {/* Follow related screens */}
      <Stack.Screen name="FollowersList" component={FollowersList} options={{ title: "My Followers" }} />
      <Stack.Screen name="FollowingList" component={FollowingList} options={{ title: "Following" }} />
    </Stack.Navigator>
  );
}

// Router component to handle auth state
function Router() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
      </View>
    );
  }

  return (
    <NavigationContainer theme={navTheme}>
      {user ? <AppStack /> : <AuthStack />}
    </NavigationContainer>
  );
}

const App = () => {
  const [initializing, setInitializing] = useState(true);
  const [user, setUser] = useState<FirebaseAuthTypes.User | null>(null);

  // Handle user state changes
  function onAuthStateChanged(user: FirebaseAuthTypes.User | null) {
    setUser(user);
    if (initializing) setInitializing(false);
  }

  useEffect(() => {
    // Configure Google Sign-In
    GoogleSignin.configure({
      webClientId: '933576639383-c4cl4a05t6m8eq9l20a3o93qiheudgc0.apps.googleusercontent.com',
    });

    // Subscribe to authentication state changes
    const subscriber = auth().onAuthStateChanged(onAuthStateChanged);
    return subscriber; // Unsubscribe on unmount
  }, []);

  // Show loading state
  if (initializing) return null;

  return (
    <SafeAreaProvider>
      <PaperProvider theme={theme}>
        <StripeProvider
          publishableKey="pk_test_51RGBHU4blA8KGZ2VvRN4r5ObhHOxdC8KFsuoTnkmFM0FLk5ovaLW5nuXCTPKxF2pYvzqfKFrdjHQONwtvzDg2P0L00gHx6Zbyq"
          merchantIdentifier="merchant.com.fitstream.app" // iOS only
        >
          <AuthProvider>
            <Router />
          </AuthProvider>
        </StripeProvider>
      </PaperProvider>
    </SafeAreaProvider>
  );
};

export default App;