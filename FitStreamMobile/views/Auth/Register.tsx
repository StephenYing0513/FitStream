import React, { useState } from 'react';
import { View, StyleSheet, TouchableOpacity, KeyboardAvoidingView, Platform, ScrollView, Alert } from 'react-native';
import { Text, TextInput, Button, Snackbar, Chip } from 'react-native-paper';
import { useNavigation, NavigationProp, ParamListBase } from '@react-navigation/native';
import { theme } from '../../style/theme';
import AuthService, { USE_MOCK_AUTH } from '../../models/AuthService';

const Register = () => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [visible, setVisible] = useState(false);
  const navigation = useNavigation<NavigationProp<ParamListBase>>();

  const handleRegister = async () => {
    if (!name || !email || !password || !confirmPassword) {
      setError('All fields are required');
      setVisible(true);
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match');
      setVisible(true);
      return;
    }

    if (password.length < 6) {
      setError('Password should be at least 6 characters');
      setVisible(true);
      return;
    }

    try {
      setLoading(true);
      console.log('Starting registration for email:', email);
      
      // Use AuthService instead of direct Firebase calls
      await AuthService.signUp(name, email, password);
      console.log('User registered successfully');
      
      // Navigation will be handled by auth state listener in AuthProvider
    } catch (error: any) {
      console.error('REGISTRATION ERROR:', error);
      
      if (error.code) {
        console.error('Error code:', error.code);
      }
      
      if (error.message) {
        console.error('Error message:', error.message);
      }
      
      // More detailed error logging
      console.error('Error details:', JSON.stringify(error, null, 2));
      
      // Display specific error message based on error code
      let errorMessage = 'Registration failed: ';
      
      switch(error.code) {
        case 'auth/email-already-in-use':
          errorMessage += 'Email is already in use.';
          break;
        case 'auth/invalid-email':
          errorMessage += 'Invalid email format.';
          break;
        case 'auth/operation-not-allowed':
          errorMessage += 'Email/password accounts are not enabled in Firebase console.';
          break;
        case 'auth/weak-password':
          errorMessage += 'Password is too weak.';
          break;
        case 'auth/network-request-failed':
          errorMessage += 'Network error. Check your connection.';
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
      Alert.alert(
        'Registration Error Details',
        `Code: ${error.code || 'unknown'}\nMessage: ${error.message || 'No message'}\nStack: ${error.stack || 'No stack'}`,
        [{ text: 'OK' }]
      );
    } finally {
      setLoading(false);
    }
  };

  const navigateToLogin = () => {
    navigation.navigate('Login');
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <ScrollView contentContainerStyle={styles.scrollContainer}>
        {USE_MOCK_AUTH && (
          <Chip
            icon="information"
            mode="outlined"
            style={styles.mockChip}
          >
            Mock Auth Mode - Creates test users
          </Chip>
        )}

        <View style={styles.logoContainer}>
          {/* Use a simple logo placeholder instead of trying to load an image */}
          <View style={styles.logoPlaceholder}>
            <Text style={styles.logoText}>FS</Text>
          </View>
          <Text style={styles.title}>Create Account</Text>
        </View>

        <View style={styles.formContainer}>
          <TextInput
            label="Full Name"
            value={name}
            onChangeText={setName}
            mode="outlined"
            style={styles.input}
          />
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
          <TextInput
            label="Confirm Password"
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            mode="outlined"
            style={styles.input}
            secureTextEntry
          />

          <Button
            mode="contained"
            onPress={handleRegister}
            style={styles.button}
            loading={loading}
            disabled={loading}
          >
            Register
          </Button>

          <View style={styles.loginContainer}>
            <Text>Already have an account? </Text>
            <TouchableOpacity onPress={navigateToLogin}>
              <Text style={styles.loginText}>Login</Text>
            </TouchableOpacity>
          </View>
        </View>

        <Snackbar
          visible={visible}
          onDismiss={() => setVisible(false)}
          duration={3000}
        >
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
    padding: 20,
  },
  logoContainer: {
    alignItems: 'center',
    marginBottom: 30,
  },
  logo: {
    width: 80,
    height: 80,
    marginBottom: 10,
  },
  logoPlaceholder: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: theme.colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
  },
  logoText: {
    fontSize: 32,
    fontWeight: 'bold',
    color: 'white',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: theme.colors.primary,
  },
  formContainer: {
    width: '100%',
  },
  input: {
    marginBottom: 15,
  },
  button: {
    marginVertical: 20,
    paddingVertical: 6,
  },
  loginContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
  },
  loginText: {
    color: theme.colors.primary,
    fontWeight: 'bold',
  },
  mockChip: {
    marginBottom: 15,
    alignSelf: 'center',
    backgroundColor: '#FFF9C4',
  },
});

export default Register; 