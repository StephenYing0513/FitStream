import React, {useState} from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Alert,
} from 'react-native';
import {Text, TextInput, Button, Snackbar, Chip} from 'react-native-paper';
import {
  useNavigation,
  NavigationProp,
  ParamListBase,
} from '@react-navigation/native';
import {theme} from '../../style/theme';
import AuthService, {USE_MOCK_AUTH} from '../../models/AuthService';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [visible, setVisible] = useState(false);
  const navigation = useNavigation<NavigationProp<ParamListBase>>();

  const handleLogin = async () => {
    if (!email || !password) {
      setError('Email and password are required');
      setVisible(true);
      return;
    }

    try {
      setLoading(true);
      console.log('Attempting to sign in with:', email);

      // Use AuthService instead of direct Firebase auth
      await AuthService.signIn(email, password);
      console.log('Login successful');
      // Navigation will be handled by the auth state listener in AuthProvider
    } catch (error: any) {
      // console.error('LOGIN ERROR:', error);

      // if (error.code) {
      //   console.error('Error code:', error.code);
      // }

      // if (error.message) {
      //   console.error('Error message:', error.message);
      // }

      // More detailed error logging
      // console.error('Error details:', JSON.stringify(error, null, 2));

      // Display specific error message based on error code
      let errorMessage = 'Login failed: ';

      switch (error.code) {
        case 'auth/invalid-credential':
          errorMessage += 'Invalid credentials provided.';
          break;
        case 'auth/invalid-email':
          errorMessage += 'Invalid email format.';
          break;
        case 'auth/user-disabled':
          errorMessage += 'This account has been disabled.';
          break;
        case 'auth/user-not-found':
          errorMessage += 'No account found with this email.';
          break;
        case 'auth/wrong-password':
          errorMessage += 'Incorrect password.';
          break;
        case 'auth/network-request-failed':
          errorMessage += 'Network error. Check your connection.';
          break;
        case 'auth/too-many-requests':
          errorMessage += 'Too many failed login attempts. Try again later.';
          break;
        case 'auth/internal-error':
          errorMessage += 'An internal error occurred. Please try again.';
          break;
        default:
          errorMessage += error.message || 'Unknown error occurred';
      }

      setError(errorMessage);
      setVisible(true);

      // Show more details in an alert for debugging
      // Alert.alert(
      //   'Login Error Details',
      //   `Code: ${error.code || 'unknown'}\nMessage: ${error.message || 'No message'}\nStack: ${error.stack || 'No stack'}`,
      //   [{ text: 'OK' }]
      // );
    } finally {
      setLoading(false);
    }
  };

  const navigateToRegister = () => {
    navigation.navigate('Register');
  };

  const navigateToForgotPassword = () => {
    navigation.navigate('ForgotPassword');
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContainer}>
        {USE_MOCK_AUTH && (
          <Chip icon="information" mode="outlined" style={styles.mockChip}>
            Mock Auth Mode - Use test accounts
          </Chip>
        )}

        <View style={styles.logoWrapper}>
          <Image
            source={require('../../public/assets/logo.png')}
            style={styles.logo}
            resizeMode="contain"
            defaultSource={require('../../public/assets/logo.png')}
            onError={() => console.error('Failed to load logo image')}
          />
        </View>
        <Text style={styles.title}>FitStream</Text>


        <View style={styles.formContainer}>
          <TextInput
            label="Email"
            value={email}
            onChangeText={setEmail}
            mode="outlined"
            style={styles.input}
            keyboardType="email-address"
            autoCapitalize="none"
          />
          <TextInput
            label="Password"
            value={password}
            onChangeText={setPassword}
            mode="outlined"
            style={styles.input}
            secureTextEntry
          />

          {USE_MOCK_AUTH && (
            <View style={styles.mockHelpContainer}>
              <Text style={styles.mockHelpText}>Mock User Accounts:</Text>
              <Text>• user@example.com (any password)</Text>
              <Text>• trainer@example.com (any password)</Text>
            </View>
          )}

          <TouchableOpacity
            onPress={navigateToForgotPassword}
            style={styles.forgotPassword}>
            <Text style={styles.forgotPasswordText}>Forgot Password?</Text>
          </TouchableOpacity>

          <Button
            mode="contained"
            onPress={handleLogin}
            style={styles.button}
            loading={loading}
            disabled={loading}>
            Login
          </Button>

          <View style={styles.registerContainer}>
            <Text>Don't have an account? </Text>
            <TouchableOpacity onPress={navigateToRegister}>
              <Text style={styles.registerText}>Register</Text>
            </TouchableOpacity>
          </View>
        </View>

        <Snackbar
          visible={visible}
          onDismiss={() => setVisible(false)}
          duration={3000}
          style={styles.errorSnackbar}>
          {error}
        </Snackbar>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  scrollContainer: {
    flexGrow: 1,
    justifyContent: 'center',
    flexDirection: 'column',
    alignItems: 'center',
  },

  logo: {
    width: 100,
    height: 100,
    marginBottom: 10,
    alignSelf: 'center',
  },
  logoPlaceholder: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: theme.colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
  },
  logoText: {
    fontSize: 40,
    fontWeight: 'bold',
    color: 'white',
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: theme.colors.primary,
  },
  formContainer: {
    width: '100%',
    padding: 20,
  },
  input: {
    marginBottom: 15,
  },
  forgotPassword: {
    alignSelf: 'flex-end',
    marginBottom: 20,
  },
  forgotPasswordText: {
    color: theme.colors.primary,
  },
  button: {
    marginBottom: 20,
    paddingVertical: 6,
  },
  registerContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 10,
  },
  registerText: {
    color: theme.colors.primary,
    fontWeight: 'bold',
  },
  mockChip: {
    marginBottom: 15,
    alignSelf: 'center',
    backgroundColor: '#FFF9C4',
  },
  mockHelpContainer: {
    backgroundColor: '#FFF9C4',
    padding: 10,
    borderRadius: 5,
    marginBottom: 15,
    borderColor: '#FFC107',
    borderWidth: 1,
  },
  mockHelpText: {
    fontWeight: 'bold',
    marginBottom: 5,
  },
  errorSnackbar: {
    backgroundColor: theme.colors.error,
  },
  logoWrapper: {
    backgroundColor: '#F97316',
    height: 100,
    // width: 100,
    paddingHorizontal: 5,
    borderRadius: 14,
    marginBottom: 10,
  },
});

export default Login;
