import React, { useState, useEffect } from 'react';
import { View, StyleSheet, KeyboardAvoidingView, Platform, ScrollView, Alert } from 'react-native';
import { Text, TextInput, Button, Snackbar, Divider, Chip } from 'react-native-paper';
import { useAuth } from '../../models/AuthContext';
import { theme } from '../../style/theme';
import firestore from '@react-native-firebase/firestore';
import auth from '@react-native-firebase/auth';
import UserAvatar from '../../components/Auth/UserAvatar';
import LogoutButton from '../../components/Auth/LogoutButton';

const ProfileSettings = () => {
  const { user, isMockAuth } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [visible, setVisible] = useState(false);
  const [isError, setIsError] = useState(false);

  useEffect(() => {
    if (user) {
      setEmail(user.email || '');
      
      // Fetch user data from Firestore (only for real auth)
      const fetchUserData = async () => {
        if (isMockAuth) {
          // For mock auth, just use the displayName from the user object
          setName(user.displayName || '');
          return;
        }
        
        try {
          const userDoc = await firestore().collection('users').doc(user.uid).get();
          if (userDoc.exists) {
            const userData = userDoc.data();
            setName(userData?.name || user.displayName || '');
          }
        } catch (error) {
          console.error('Error fetching user data:', error);
        }
      };
      
      fetchUserData();
    }
  }, [user, isMockAuth]);

  const updateProfile = async () => {
    if (!name.trim()) {
      setMessage('Name cannot be empty');
      setIsError(true);
      setVisible(true);
      return;
    }

    try {
      setLoading(true);
      
      if (!isMockAuth) {
        // Update Firestore document (only for real auth)
        await firestore().collection('users').doc(user?.uid || '').update({
          name: name,
        });
      }
      
      // Update Firebase Auth profile
      if (user) {
        await user.updateProfile({
          displayName: name,
        });
      }
      
      setMessage('Profile updated successfully');
      setIsError(false);
      setVisible(true);
    } catch (error: any) {
      setMessage(error.message || 'Failed to update profile');
      setIsError(true);
      setVisible(true);
    } finally {
      setLoading(false);
    }
  };

  const updatePassword = async () => {
    if (isMockAuth) {
      // For mock auth, just simulate success
      setMessage('Password updated successfully (simulated)');
      setIsError(false);
      setVisible(true);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      return;
    }
    
    if (!currentPassword || !newPassword || !confirmPassword) {
      setMessage('All password fields are required');
      setIsError(true);
      setVisible(true);
      return;
    }

    if (newPassword !== confirmPassword) {
      setMessage('New passwords do not match');
      setIsError(true);
      setVisible(true);
      return;
    }

    if (newPassword.length < 6) {
      setMessage('Password should be at least 6 characters');
      setIsError(true);
      setVisible(true);
      return;
    }

    try {
      setLoading(true);
      console.log('Attempting to update password');
      
      // Re-authenticate user before changing password
      const credential = auth.EmailAuthProvider.credential(
        user?.email || '',
        currentPassword
      );
      
      await user?.reauthenticateWithCredential(credential);
      await user?.updatePassword(newPassword);
      
      console.log('Password updated successfully');
      
      // Clear password fields
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      
      setMessage('Password updated successfully');
      setIsError(false);
      setVisible(true);
    } catch (error: any) {
      console.error('PASSWORD UPDATE ERROR:', error);
      console.error('Error code:', error.code);
      console.error('Error message:', error.message);
      
      // Create more specific error messages
      let errorMessage = 'Failed to update password: ';
      
      switch(error.code) {
        case 'auth/wrong-password':
          errorMessage += 'Current password is incorrect.';
          break;
        case 'auth/weak-password':
          errorMessage += 'Password is too weak.';
          break;
        case 'auth/requires-recent-login':
          errorMessage += 'Please log out and log back in before changing your password.';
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
        'Password Update Error',
        `Code: ${error.code || 'unknown'}\nMessage: ${error.message}`,
        [{ text: 'OK' }]
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <ScrollView contentContainerStyle={styles.scrollContainer}>
        {isMockAuth && (
          <Chip
            icon="information"
            mode="outlined"
            style={styles.mockChip}
          >
            Running in Mock Auth Mode
          </Chip>
        )}
        
        <View style={styles.header}>
          <UserAvatar size={80} showName={false} />
          <Text style={styles.headerText}>Profile Settings</Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Personal Information</Text>
          <TextInput
            label="Display Name"
            value={name}
            onChangeText={setName}
            mode="outlined"
            style={styles.input}
          />
          <TextInput
            label="Email"
            value={email}
            mode="outlined"
            style={styles.input}
            disabled
          />
          <Button
            mode="contained"
            onPress={updateProfile}
            loading={loading}
            disabled={loading}
            style={styles.button}
          >
            Update Profile
          </Button>
        </View>

        <Divider style={styles.divider} />

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Change Password</Text>
          <TextInput
            label="Current Password"
            value={currentPassword}
            onChangeText={setCurrentPassword}
            mode="outlined"
            style={styles.input}
            secureTextEntry
            disabled={isMockAuth}
          />
          <TextInput
            label="New Password"
            value={newPassword}
            onChangeText={setNewPassword}
            mode="outlined"
            style={styles.input}
            secureTextEntry
            disabled={isMockAuth}
          />
          <TextInput
            label="Confirm New Password"
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            mode="outlined"
            style={styles.input}
            secureTextEntry
            disabled={isMockAuth}
          />
          <Button
            mode="contained"
            onPress={updatePassword}
            loading={loading}
            disabled={loading}
            style={styles.button}
          >
            {isMockAuth ? "Simulate Password Update" : "Update Password"}
          </Button>
        </View>

        <Divider style={styles.divider} />

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Account</Text>
          <LogoutButton mode="outlined" style={styles.logoutButton} />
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
    padding: 20,
  },
  header: {
    alignItems: 'center',
    marginBottom: 30,
  },
  headerText: {
    fontSize: 24,
    fontWeight: 'bold',
    marginTop: 10,
    color: theme.colors.primary,
  },
  section: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 15,
  },
  input: {
    marginBottom: 15,
  },
  button: {
    marginTop: 5,
  },
  divider: {
    marginVertical: 20,
    height: 1,
  },
  logoutButton: {
    marginTop: 10,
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
});

export default ProfileSettings; 