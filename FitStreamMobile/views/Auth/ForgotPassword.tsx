import React, { useState } from 'react';
import { View, StyleSheet, TouchableOpacity, Image, KeyboardAvoidingView, Platform, ScrollView, Alert } from 'react-native';
import { Text, TextInput, Button, Snackbar, Chip } from 'react-native-paper';
import { useNavigation, NavigationProp, ParamListBase } from '@react-navigation/native';
import { theme } from '../../style/theme';
import AuthService, { USE_MOCK_AUTH } from '../../models/AuthService';

const ForgotPassword = () => {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [isError, setIsError] = useState(false);
  const [visible, setVisible] = useState(false);
  const navigation = useNavigation<NavigationProp<ParamListBase>>();

  const handleResetPassword = async () => {
    if (!email) {
      setMessage('Email is required');
      setIsError(true);
      setVisible(true);
      return;
    }

    try {
      setLoading(true);
      console.log('Attempting to send password reset email to:', email);
      
      // Use AuthService instead of direct Firebase auth
      await AuthService.sendPasswordResetEmail(email);
      
      console.log('Password reset email sent successfully');
      setMessage('Password reset email sent. Check your inbox.');
      setIsError(false);
      setVisible(true);
    } catch (error: any) {
      console.error('PASSWORD RESET ERROR:', error);
      console.error('Error code:', error.code);
      console.error('Error message:', error.message);
      
      // Create more specific error messages
      let errorMessage = 'Failed to send reset email: ';
      
      switch(error.code) {
        case 'auth/invalid-email':
          errorMessage += 'Invalid email format.';
          break;
        case 'auth/user-not-found':
          errorMessage += 'No account found with this email.';
          break;
        case 'auth/too-many-requests':
          errorMessage += 'Too many password reset attempts. Try again later.';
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
      
      setMessage(errorMessage);
      setIsError(true);
      setVisible(true);
      
      // Show more details in an alert for debugging
      Alert.alert(
        'Password Reset Error',
        `Code: ${error.code || 'unknown'}\nMessage: ${error.message}`,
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
            Mock Auth Mode - Password reset is simulated
          </Chip>
        )}

        <View style={styles.logoContainer}>
          <Image 
            source={require('../../public/assets/logo.png')} 
            style={styles.logo}
            resizeMode="contain"
          />
          <Text style={styles.title}>Reset Password</Text>
        </View>

        <View style={styles.formContainer}>
          <Text style={styles.instructionText}>
            Enter your email address and we'll send you a link to reset your password.
          </Text>
          
          <TextInput
            label="Email"
            value={email}
            onChangeText={setEmail}
            mode="outlined"
            style={styles.input}
            keyboardType="email-address"
            autoCapitalize="none"
          />

          {USE_MOCK_AUTH && (
            <View style={styles.mockHelpContainer}>
              <Text style={styles.mockHelpText}>Mock User Accounts:</Text>
              <Text>• user@example.com</Text>
              <Text>• trainer@example.com</Text>
            </View>
          )}

          <Button
            mode="contained"
            onPress={handleResetPassword}
            style={styles.button}
            loading={loading}
            disabled={loading}
          >
            {USE_MOCK_AUTH ? "Simulate Password Reset" : "Send Reset Link"}
          </Button>

          <TouchableOpacity onPress={navigateToLogin} style={styles.backToLogin}>
            <Text style={styles.backToLoginText}>Back to Login</Text>
          </TouchableOpacity>
        </View>

        <Snackbar
          visible={visible}
          onDismiss={() => setVisible(false)}
          duration={3000}
          style={isError ? styles.errorSnackbar : styles.successSnackbar}
        >
          {message}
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
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: theme.colors.primary,
  },
  formContainer: {
    width: '100%',
  },
  instructionText: {
    marginBottom: 20,
    textAlign: 'center',
    color: theme.colors.placeholder,
  },
  input: {
    marginBottom: 20,
  },
  button: {
    marginBottom: 20,
    paddingVertical: 6,
  },
  backToLogin: {
    alignItems: 'center',
    marginTop: 10,
  },
  backToLoginText: {
    color: theme.colors.primary,
    fontWeight: 'bold',
  },
  errorSnackbar: {
    backgroundColor: theme.colors.error,
  },
  successSnackbar: {
    backgroundColor: '#4CAF50',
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
});

export default ForgotPassword; 