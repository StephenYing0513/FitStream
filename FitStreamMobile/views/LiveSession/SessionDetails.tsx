import React, { useEffect, useState } from 'react';
import { View, ScrollView, StyleSheet, Alert } from 'react-native';
import { Text, Button, Card, Title, Paragraph, ActivityIndicator, Chip } from 'react-native-paper';
import { useNavigation, useRoute, RouteProp, ParamListBase, NavigationProp } from '@react-navigation/native';
import { LiveSession, SessionCategory } from '../../models/LiveSession';
import LiveSessionService from '../../models/LiveSessionService';
import LiveStreamService from '../../models/LiveStreamService';
import { theme } from '../../style/theme';
import { formatDate, formatTimeRange } from '../../utils/dateUtils';
import { useAuth } from '../../models/AuthContext';
import { useStripe } from '@stripe/stripe-react-native';
import { Linking } from 'react-native';
import AuthService from '../../models/AuthService';
import firestore from '@react-native-firebase/firestore';
import SessionSaga from '../../models/SessionSaga';
import EventBus, { DomainEventType } from '../../models/EventBus';
import { nanoid } from 'nanoid';

type RouteParams = {
  sessionId: string;
};

const SessionDetails = () => {
  const navigation = useNavigation<NavigationProp<ParamListBase>>();
  const route = useRoute<RouteProp<Record<string, RouteParams>, string>>();
  const { sessionId } = route.params;
  const { user } = useAuth();
  const { initPaymentSheet, presentPaymentSheet } = useStripe();
  
  const [session, setSession] = useState<LiveSession | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isRegistering, setIsRegistering] = useState(false);
  const [isStartingStream, setIsStartingStream] = useState(false);
  const [isRegistered, setIsRegistered] = useState(false);
  const [registrationStatus, setRegistrationStatus] = useState<string | null>(null);
  
  useEffect(() => {
    loadSessionDetails();
    checkRegistrationStatus();
  }, [sessionId]);
  
  const loadSessionDetails = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const sessionData = await LiveSessionService.getSessionById(sessionId);
      if (sessionData) {
        setSession(sessionData);
      } else {
        setError('Session not found');
      }
    } catch (err) {
      console.error('Error loading session details:', err);
      setError('Failed to load session details');
    } finally {
      setLoading(false);
    }
  };
  
  const checkRegistrationStatus = async () => {
    if (!user) return;
    
    try {
      // Get user's registrations
      const registrations = await LiveSessionService.getUserRegistrations();
      
      // Filter registration records with matching sessionId on the client side
      const sessionRegistration = registrations.find(reg => reg.sessionId === sessionId);
      
      if (sessionRegistration) {
        // For UI purposes, treat cancelled registrations as not registered
        if (sessionRegistration.status === 'cancelled') {
          setIsRegistered(false);
          setRegistrationStatus(null);
          console.log('Found cancelled registration, treating as not registered for UI');
        } else {
          setIsRegistered(true);
          setRegistrationStatus(sessionRegistration.status);
        }
      } else {
        setIsRegistered(false);
        setRegistrationStatus(null);
      }
    } catch (err) {
      console.error('Error checking registration status:', err);
      // Default to not registered state when errors occur
      setIsRegistered(false);
      setRegistrationStatus(null);
    }
  };
  
  /**
   * Handle the registration and payment process
   */
  const handleRegister = async () => {
    if (!session || !user) return;
    
    try {
      setIsRegistering(true);
      
      // First step: Create a reservation
      console.log(`Creating registration for session: ${sessionId}`);
      const registration = await LiveSessionService.registerForSession(sessionId);
      console.log(`Registration created successfully with ID: ${registration.id}, status: ${registration.status}`);
      
      // Special handling for free courses (price = 0)
      if (session.price === 0) {
        try {
          console.log('Processing free course registration:', registration.id);
          
          // Directly confirm free registration using the saga
          await SessionSaga.confirmPayment(registration.id, `free_${nanoid(6)}`);
          console.log('Free registration confirmed via saga');
          
          // Update UI state
          setIsRegistered(true);
          setRegistrationStatus('confirmed');
          
          // Show success message
          Alert.alert(
            'Registration Successful',
            'You have successfully registered for this free session!'
          );
          
          // Refresh session details
          await loadSessionDetails();
          // Check registration status again to ensure UI is synced with server state
          await checkRegistrationStatus();
          return;
        } catch (freeErr) {
          console.error('Error confirming free registration:', freeErr);
          throw new Error('Failed to complete free registration');
        }
      }
      
      // For paid courses, continue with payment flow
      try {
        console.log(`Initiating payment flow for registration: ${registration.id}`);
        
        // Second step: Initialize payment flow
        console.log('Creating payment intent...');
        const paymentResponse = await LiveSessionService.createSessionPaymentIntent(registration.id);
        
        if (!paymentResponse || !paymentResponse.clientSecret) {
          console.error('Invalid payment response:', paymentResponse);
          throw new Error('Failed to create payment intent: Invalid response from server');
        }
        
        console.log('Payment intent created successfully. PaymentIntentID:', paymentResponse.paymentIntentId);
        
        // Initialize payment sheet
        console.log('Initializing Stripe payment sheet...');
        const { error: initError } = await initPaymentSheet({
          paymentIntentClientSecret: paymentResponse.clientSecret,
          merchantDisplayName: 'FitStream',
          // Add additional customization options
          appearance: {
            colors: {
              primary: theme.colors.primary,
            },
          },
        });
        
        if (initError) {
          console.error('Error initializing payment sheet:', initError);
          // Don't cancel the registration - let user try again later
          // The registration is in pending_payment state which is fine
          throw new Error(`Payment sheet initialization failed: ${initError.message}`);
        }
        
        // Present payment sheet
        console.log('Presenting payment sheet to user...');
        const { error: presentError } = await presentPaymentSheet();
        
        if (presentError) {
          if (presentError.code === 'Canceled') {
            // User canceled payment - keep registration as pending_payment
            console.log('User canceled payment, registration remains in pending_payment state');
            
            // No need to do anything - the registration remains in pending_payment state
            Alert.alert(
              'Payment Canceled',
              'Your registration has been saved. You can complete your payment later from this page.',
              [{ text: 'OK' }]
            );
            
            // Refresh UI to show pending payment
            await checkRegistrationStatus();
            setIsRegistering(false);
            return;
          }
          
          console.error('Error presenting payment sheet:', presentError);
          // Only cancel the registration on real payment errors, not user cancellation
          await handleCancelledRegistration(registration.id);
          throw new Error(`Payment failed: ${presentError.message}`);
        }
        
        // Payment was successful, now confirm it on the server
        console.log('Payment completed by user, confirming with server...');
        const updatedRegistration = await LiveSessionService.confirmSessionPayment(
          registration.id, 
          paymentResponse.paymentIntentId
        );
        
        console.log('Payment confirmed successfully. Registration status:', updatedRegistration.status);
        
        // Payment successfully completed, now we can update the UI state
        setIsRegistered(true);
        setRegistrationStatus(updatedRegistration.status);
        
        // Show success message
        Alert.alert(
          'Registration Successful',
          'Payment completed successfully. You are now registered for this session!'
        );
        
        // Refresh session details and registration status
        await loadSessionDetails();
        await checkRegistrationStatus();
        
      } catch (paymentErr) {
        console.error('Payment process error:', paymentErr);
        
        // Check if it's a network error
        if (paymentErr instanceof TypeError && paymentErr.message.includes('Network request failed')) {
          Alert.alert(
            'Network Error',
            'Please check your internet connection and try again.',
            [
              {
                text: 'Try Again',
                onPress: () => handleRegister()
              },
              {
                text: 'Cancel',
                style: 'cancel',
                onPress: async () => {
                  // The registration is already in pending_payment state, so we can keep it that way
                  // User can complete payment later if they choose to
                  // We don't need to cancel the registration here
                }
              }
            ]
          );
        } else {
          // For other errors, show a general error message
          Alert.alert(
            'Payment Failed', 
            paymentErr instanceof Error ? paymentErr.message : 'Failed to process payment'
          );
          
          // Don't cancel registration for payment failures - keep as pending_payment
          // The user can try completing payment again later
        }
        
        // Maintain registration status by refreshing UI
        await checkRegistrationStatus();
      }
      
    } catch (err) {
      console.error('Registration error:', err);
      
      // Determine the type of error and show appropriate message
      let errorMessage = 'Failed to register for session';
      
      if (err instanceof Error) {
        if (err.message.includes('already registered')) {
          // This should not happen now since we're handling cancelled registrations
          errorMessage = 'You are already registered for this session.';
        } else if (err.message.includes('session is full')) {
          errorMessage = 'This session is already full.';
        } else if (err.message.includes('logged in')) {
          errorMessage = 'You must be logged in to register.';
        } else {
          errorMessage = err.message;
        }
      }
      
      Alert.alert('Registration Failed', errorMessage);
      
      // If error occurs, ensure UI maintains unregistered state
      await checkRegistrationStatus();
    } finally {
      setIsRegistering(false);
    }
  };
  
  /**
   * Handle cancellation of registration (mark as pending_payment instead of deleting)
   */
  const handleCancelledRegistration = async (registrationId: string) => {
    try {
      console.log(`Marking registration as pending_payment or handling cancellation: ${registrationId}`);
      
      // Use SessionSaga to handle cancellation or state change
      await SessionSaga.cancelRegistration(registrationId);
      
      console.log(`Successfully handled registration cancellation: ${registrationId}`);
      
      // Update UI to show pending payment status
      await checkRegistrationStatus();
      
      return true;
    } catch (error) {
      console.error('Error updating registration status:', error);
      return false;
    }
  };
  
  /**
   * Complete a pending payment for an existing registration
   */
  const handleCompletePendingPayment = async () => {
    try {
      setIsRegistering(true);
      
      // Find any pending payment registrations for this session
      const registrations = await LiveSessionService.getUserRegistrations();
      const pendingReg = registrations.find(reg => 
        reg.sessionId === sessionId && reg.status === 'pending_payment'
      );
      
      if (!pendingReg) {
        throw new Error('No pending payment found for this session');
      }
      
      console.log(`Completing pending payment for registration: ${pendingReg.id}`);
      
      // Create a payment intent for this registration
      const paymentResponse = await LiveSessionService.createSessionPaymentIntent(pendingReg.id);
      
      if (!paymentResponse || !paymentResponse.clientSecret) {
        throw new Error('Failed to create payment intent');
      }
      
      // Initialize payment sheet
      const { error: initError } = await initPaymentSheet({
        paymentIntentClientSecret: paymentResponse.clientSecret,
        merchantDisplayName: 'FitStream',
        appearance: {
          colors: {
            primary: theme.colors.primary,
          },
        },
      });
      
      if (initError) {
        throw new Error(`Payment sheet initialization failed: ${initError.message}`);
      }
      
      // Present payment sheet
      const { error: presentError } = await presentPaymentSheet();
      
      if (presentError) {
        if (presentError.code === 'Canceled') {
          // User canceled payment again
          console.log('User canceled payment completion');
          Alert.alert(
            'Payment Canceled',
            'You can complete your payment later.'
          );
          return;
        }
        throw new Error(`Payment failed: ${presentError.message}`);
      }
      
      // Payment successful, confirm it on the server
      const updatedRegistration = await LiveSessionService.confirmSessionPayment(
        pendingReg.id, 
        paymentResponse.paymentIntentId
      );
      
      // Update UI state
      setIsRegistered(true);
      setRegistrationStatus(updatedRegistration.status);
      
      // Show success message
      Alert.alert(
        'Payment Successful',
        'Your registration is now complete!'
      );
      
      // Refresh session details
      await loadSessionDetails();
      await checkRegistrationStatus();
      
    } catch (error) {
      console.error('Error completing pending payment:', error);
      Alert.alert(
        'Payment Failed',
        error instanceof Error ? error.message : 'Failed to complete payment'
      );
    } finally {
      setIsRegistering(false);
    }
  };
  
  const handleStartStream = async () => {
    if (!session) return;
    
    try {
      setIsStartingStream(true);
      
      if (!session.channelId) {
        // Need to create a stream first
        await LiveStreamService.createStream(sessionId);
        // Reload session to get updated stream info
        await loadSessionDetails();
      }
      
      // Start the stream
      await LiveStreamService.startStream(sessionId);
      
      // Navigate to broadcast screen
      navigation.navigate('Broadcast', { sessionId });
    } catch (err) {
      console.error('Error starting stream:', err);
      Alert.alert('Error', 'Failed to start stream. Please try again.');
    } finally {
      setIsStartingStream(false);
    }
  };
  
  const handleJoinStream = async () => {
    if (!session || !session.isLive) return;
    
    try {
      // Get stream playback URL
      const playbackUrl = await LiveStreamService.joinStream(sessionId);
      
      // Navigate to view screen
      navigation.navigate('View', { sessionId, playbackUrl });
    } catch (err) {
      console.error('Error joining stream:', err);
      Alert.alert('Error', 'Failed to join stream. Please try again.');
    }
  };
  
  /**
   * Handle session deletion (coach only)
   */
  const handleDeleteSession = async () => {
    if (!session || !user || user.uid !== session.coachId) return;
    
    // Show confirmation alert before deletion
    Alert.alert(
      'Delete Session',
      'Are you sure you want to permanently delete this session? This action cannot be undone and will remove all registrations.',
      [
        {
          text: 'Cancel',
          style: 'cancel'
        },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              // Show loading indicator
              setIsStartingStream(true); // Reuse the loading state
              
              // Delete the session
              await LiveSessionService.deleteSession(sessionId);
              
              // Show success message
              Alert.alert(
                'Session Deleted',
                'The session has been permanently deleted.'
              );
              
              // Navigate back
              navigation.goBack();
            } catch (err) {
              console.error('Error deleting session:', err);
              Alert.alert(
                'Delete Failed',
                err instanceof Error ? err.message : 'Failed to delete session. Please try again.'
              );
            } finally {
              setIsStartingStream(false);
            }
          }
        }
      ]
    );
  };
  
  /**
   * Handle session cancellation (coach only)
   * Marks the session as cancelled but doesn't delete it
   */
  const handleCancelSession = async () => {
    if (!session || !user || user.uid !== session.coachId) return;
    
    // Don't allow cancelling already cancelled sessions
    if (session.isCancelled) {
      Alert.alert('Already Cancelled', 'This session is already cancelled.');
      return;
    }
    
    // Show confirmation alert before cancellation
    Alert.alert(
      'Cancel Session',
      'Are you sure you want to cancel this session? All registrations will be cancelled and participants will be notified.',
      [
        {
          text: 'No',
          style: 'cancel'
        },
        {
          text: 'Yes, Cancel Session',
          style: 'destructive',
          onPress: async () => {
            try {
              // Show loading indicator
              setIsStartingStream(true); // Reuse the loading state
              
              // Cancel the session
              await LiveSessionService.cancelSession(sessionId);
              
              // Reload session details to update UI
              await loadSessionDetails();
              
              // Show success message
              Alert.alert(
                'Session Cancelled',
                'The session has been cancelled. All participants will be notified.'
              );
            } catch (err) {
              console.error('Error cancelling session:', err);
              Alert.alert(
                'Cancellation Failed',
                err instanceof Error ? err.message : 'Failed to cancel session. Please try again.'
              );
            } finally {
              setIsStartingStream(false);
            }
          }
        }
      ]
    );
  };
  
  const getCategoryColor = (categoryId: string) => {
    switch (categoryId) {
      case SessionCategory.YOGA:
        return '#6A0DAD'; // Purple
      case SessionCategory.HIIT:
        return '#FF5722'; // Deep Orange
      case SessionCategory.CARDIO:
        return '#E91E63'; // Pink
      case SessionCategory.STRENGTH:
        return '#2196F3'; // Blue
      case SessionCategory.PILATES:
        return '#009688'; // Teal
      case SessionCategory.DANCE:
        return '#673AB7'; // Deep Purple
      case SessionCategory.MEDITATION:
        return '#3F51B5'; // Indigo
      default:
        return '#607D8B'; // Blue Grey
    }
  };
  
  const renderPaymentSection = () => {
    if (!session) return null;
    
    // If session is cancelled, show message that registration is not available
    if (session.isCancelled) {
      return (
        <Card style={styles.sectionCard}>
          <Card.Content>
            <Title>Registration Unavailable</Title>
            <Paragraph>This session has been cancelled. Registration is no longer available.</Paragraph>
            {isRegistered && registrationStatus !== 'cancelled' && (
              <Text style={[styles.statusText, { color: 'orange' }]}>
                Your registration status will be updated soon.
              </Text>
            )}
          </Card.Content>
        </Card>
      );
    }
    
    // Handle pending payment case - show complete payment button
    if (isRegistered && registrationStatus === 'pending_payment') {
      return (
        <Card style={styles.sectionCard}>
          <Card.Content>
            <Title>Complete Your Payment</Title>
            <Paragraph>You need to complete your payment to confirm your registration.</Paragraph>
            <Text style={styles.price}>${session.price.toFixed(2)}</Text>
            <Button 
              mode="contained" 
              onPress={handleCompletePendingPayment}
              loading={isRegistering}
              disabled={isRegistering}
              style={styles.actionButton}
              icon="credit-card"
            >
              Complete Payment
            </Button>
          </Card.Content>
        </Card>
      );
    }
    
    // Already registered case - only for confirmed/processing statuses
    // Exclude cancelled registrations - they should appear as not registered
    if (isRegistered && registrationStatus !== 'cancelled') {
      return (
        <Card style={styles.sectionCard}>
          <Card.Content>
            <Title>{session.price === 0 ? 'Free Course' : 'Premium Course'}</Title>
            <Paragraph>You are already registered for this session.</Paragraph>
            {registrationStatus === 'confirmed' ? (
              <Text style={[styles.statusText, { color: 'green' }]}>
                Registration Confirmed
              </Text>
            ) : (
              <Text style={[styles.statusText, { color: 'orange' }]}>
                Status: {registrationStatus}
              </Text>
            )}
          </Card.Content>
        </Card>
      );
    }
    
    // Free course case
    if (session.price === 0) {
      return (
        <Card style={styles.sectionCard}>
          <Card.Content>
            <Title>Free Course</Title>
            <Paragraph>This course is free, no payment required to participate.</Paragraph>
            {(!isRegistered || registrationStatus === 'cancelled') && (
              <Button 
                mode="contained" 
                onPress={handleRegister}
                loading={isRegistering}
                disabled={isRegistering || !user} 
                style={styles.actionButton}
              >
                Register Now
              </Button>
            )}
          </Card.Content>
        </Card>
      );
    }
    
    // Paid course case (not registered or cancelled)
    return (
      <Card style={styles.sectionCard}>
        <Card.Content>
          <Title>Premium Course</Title>
          <Paragraph>Payment is required to join this course.</Paragraph>
          <Text style={styles.price}>${session.price.toFixed(2)}</Text>
          {(!isRegistered || registrationStatus === 'cancelled') && (
            <Button 
              mode="contained" 
              onPress={handleRegister}
              loading={isRegistering}
              disabled={isRegistering || !user}
              style={styles.actionButton}
            >
              Register & Pay
            </Button>
          )}
        </Card.Content>
      </Card>
    );
  };
  
  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
        <Text style={styles.loadingText}>Loading Session Details...</Text>
      </View>
    );
  }
  
  if (error || !session) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorText}>{error || 'Session not found'}</Text>
        <Button mode="contained" onPress={() => navigation.goBack()}>Go Back</Button>
      </View>
    );
  }
  
  const isCoach = user && user.uid === session.coachId;
  const categoryColor = getCategoryColor(session.categoryId);
  
  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>{session.title}</Text>
        <Chip 
          style={[styles.categoryChip, { backgroundColor: categoryColor }]}
          textStyle={styles.chipText}
        >
          {session.categoryName}
        </Chip>
      </View>
      
      {session.isCancelled && (
        <View style={styles.cancelledBanner}>
          <Text style={styles.cancelledText}>This session has been cancelled</Text>
        </View>
      )}
      
      <View style={styles.infoSection}>
        <Text style={styles.coach}>Coach: {session.coachName}</Text>
        <Text style={styles.dateTime}>
          {formatDate(session.scheduledStartTime)}, {formatTimeRange(session.scheduledStartTime, session.scheduledEndTime)}
        </Text>
        <Text style={styles.participants}>
          {session.currentParticipants}/{session.maxParticipants} participants
        </Text>
      </View>
      
      <Paragraph style={styles.description}>{session.description}</Paragraph>
      
      <View style={styles.actions}>
        {isCoach ? (
          // Coach actions
          <View style={styles.coachActionsContainer}>
            <Button
              mode="contained"
              onPress={handleStartStream}
              loading={isStartingStream}
              disabled={isStartingStream || session.isCancelled}
              style={[styles.actionButton, session.isLive && styles.liveButton]}
            >
              {session.isCancelled ? 'Session Cancelled' : 
               session.isLive ? 'Continue Broadcasting' : 'Start Broadcasting'}
            </Button>
            
            {!session.isCancelled && (
              <Button
                mode="contained"
                onPress={handleCancelSession}
                loading={isStartingStream}
                disabled={isStartingStream}
                style={[styles.actionButton, styles.cancelButton]}
              >
                Cancel Session
              </Button>
            )}
            
            <Button
              mode="contained"
              onPress={handleDeleteSession}
              loading={isStartingStream}
              disabled={isStartingStream}
              style={[styles.actionButton, styles.deleteButton]}
            >
              Delete Session
            </Button>
          </View>
        ) : (
          // Participant actions
          session.isLive ? (
            <Button
              mode="contained"
              onPress={handleJoinStream}
              style={[styles.actionButton, styles.liveButton]}
            >
              Join Live Stream
            </Button>
          ) : isRegistered && registrationStatus !== 'cancelled' ? (
              <Button
                mode="contained"
                loading={isRegistering}
                style={styles.actionButton}
                disabled={registrationStatus === 'pending_payment'}
              >
                {registrationStatus === 'confirmed' ? 'Registered - Wait for Live' :
                 registrationStatus === 'pending_payment' ? 'Payment Pending' :
                 registrationStatus === 'payment_processing' ? 'Payment Processing' :
                 'Registration Status: ' + registrationStatus}
              </Button>
          ) : null
        )}
      </View>

      {/* Payment section */}
      {renderPaymentSection()}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  errorText: {
    color: theme.colors.error,
    fontSize: 16,
    marginBottom: 16,
    textAlign: 'center',
  },
  header: {
    padding: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  title: {
    flex: 1,
    fontSize: 24,
    marginRight: 8,
  },
  categoryChip: {
    height: 28,
  },
  chipText: {
    color: 'white',
    fontSize: 12,
  },
  infoSection: {
    padding: 16,
    paddingTop: 0,
  },
  coach: {
    fontSize: 16,
    fontWeight: '500',
    marginBottom: 4,
  },
  dateTime: {
    fontSize: 16,
    marginBottom: 4,
  },
  participants: {
    fontSize: 14,
    color: theme.colors.placeholder,
    marginBottom: 4,
  },
  price: {
    fontSize: 20,
    fontWeight: 'bold',
    color: theme.colors.primary,
    marginTop: 8,
  },
  description: {
    padding: 16,
    fontSize: 16,
    lineHeight: 24,
  },
  actions: {
    padding: 16,
    marginTop: 16,
  },
  actionButton: {
    marginTop: 12,
    marginBottom: 8,
    borderRadius: 8,
    paddingVertical: 8,
  },
  liveButton: {
    backgroundColor: '#FF3B30',
  },
  sectionCard: {
    marginHorizontal: 16,
    marginBottom: 16,
  },
  statusText: {
    fontSize: 16,
    fontWeight: 'bold',
    marginTop: 8,
  },
  coachActionsContainer: {
    width: '100%',
  },
  cancelButton: {
    backgroundColor: '#FF9500', // Orange for cancel
    marginTop: 8,
  },
  deleteButton: {
    backgroundColor: '#FF3B30', // Red for delete
    marginTop: 8,
  },
  cancelledBanner: {
    backgroundColor: '#FF3B30',
    padding: 10,
    marginHorizontal: 16,
    marginBottom: 16,
    borderRadius: 5,
    alignItems: 'center',
  },
  cancelledText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 16,
  },
});

export default SessionDetails; 