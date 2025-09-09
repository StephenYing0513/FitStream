import React, { useEffect, useState } from 'react';
import { View, StyleSheet, ScrollView, Alert, Image } from 'react-native';
import { Text, Card, Button, ActivityIndicator, Divider, Chip } from 'react-native-paper';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { LiveSession } from '../../models/LiveSession';
import LiveSessionService from '../../models/LiveSessionService';
import { theme } from '../../style/theme';
import { formatDate, formatTimeRange, formatDuration, getDurationMinutes } from '../../utils/dateUtils';
import { useAuth } from '../../models/AuthContext';
import { useStripe } from '@stripe/stripe-react-native';
import firestore from '@react-native-firebase/firestore';

type RouteParams = {
  RegisterSession: {
    sessionId: string;
  };
};

const RegisterSession = () => {
  const route = useRoute<RouteProp<RouteParams, 'RegisterSession'>>();
  const navigation = useNavigation();
  const { user } = useAuth();
  const { sessionId } = route.params;
  const { initPaymentSheet, presentPaymentSheet } = useStripe();
  
  const [session, setSession] = useState<LiveSession | null>(null);
  const [loading, setLoading] = useState(true);
  const [registering, setRegistering] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isRegistered, setIsRegistered] = useState(false);

  useEffect(() => {
    loadSessionData();
  }, [sessionId]);

  const loadSessionData = async () => {
    try {
      setLoading(true);
      setError(null);

      // Fetch session details
      const sessionData = await LiveSessionService.getSessionById(sessionId);
      if (!sessionData) {
        throw new Error('Session not found');
      }
      setSession(sessionData);

      // Check if user is already registered
      const userRegistrations = await LiveSessionService.getUserRegistrations();
      const registration = userRegistrations.find(reg => 
        reg.sessionId === sessionId && 
        ['confirmed', 'pending_payment', 'payment_processing'].includes(reg.status)
      );
      
      setIsRegistered(!!registration);
    } catch (err: any) {
      console.error('Error loading session data:', err);
      setError(err.message || 'Failed to load session data');
    } finally {
      setLoading(false);
    }
  };

  // Handle paid session registration (using Stripe payment flow)
  const handlePaidRegistration = async () => {
    if (!session) return;
    
    try {
      setRegistering(true);
      setError(null);

      // First step: Create a reservation
      const registration = await LiveSessionService.registerForSession(sessionId);
      
      // Second step: Initialize payment flow
      const paymentResponse = await LiveSessionService.createSessionPaymentIntent(registration.id);
      
      if (!paymentResponse || !paymentResponse.clientSecret) {
        throw new Error('Failed to create payment intent');
      }
      
      // Initialize payment sheet
      const { error: initError } = await initPaymentSheet({
        paymentIntentClientSecret: paymentResponse.clientSecret,
        merchantDisplayName: 'FitStream',
      });
      
      if (initError) {
        throw new Error(initError.message);
      }
      
      // Present payment sheet
      const { error: presentError } = await presentPaymentSheet();
      
      if (presentError) {
        if (presentError.code === 'Canceled') {
          setRegistering(false);
          return;
        }
        throw new Error(presentError.message);
      }
      
      // Process the completed payment
      await LiveSessionService.confirmSessionPayment(registration.id, paymentResponse.paymentIntentId);
      
      // Show success message
      showSuccessMessage();
    } catch (err: any) {
      console.error('Registration error:', err);
      setError(err.message || 'Failed to register for session');
    } finally {
      setRegistering(false);
    }
  };

  // Handle free session registration (completed directly in frontend, no backend payment API calls)
  const handleFreeRegistration = async () => {
    if (!session || !user) return;
    
    try {
      setRegistering(true);
      setError(null);
      
      // Use the LiveSessionService to create a registration
      console.log('Creating registration for free session...');
      const registration = await LiveSessionService.registerForSession(sessionId);
      console.log('Registration created successfully:', registration.id);

      // For free sessions, we need to update the registration status to 'confirmed' directly
      console.log('Updating registration status to confirmed...');
      
      // Create a batch operation
      const batch = firestore().batch();
      
      // Update registration status
      const regRef = firestore().collection('session_registrations').doc(registration.id);
      batch.update(regRef, {
        status: 'confirmed',
        paymentId: `free_${registration.id}`,
        updatedAt: firestore.Timestamp.fromDate(new Date())
      });
      
      // Commit the batch
      console.log('Committing batch operation...');
      await batch.commit();
      console.log('Registration status updated to confirmed');
      
      // Show success message
      showSuccessMessage();
      
      // Update local state
      setIsRegistered(true);
    } catch (err: any) {
      console.error('Free registration error:', err);
      setError(err.message || 'Failed to register for free session');
    } finally {
      setRegistering(false);
    }
  };

  // Show registration success message
  const showSuccessMessage = () => {
    Alert.alert(
      'Registration Successful',
      'You have successfully registered for this session!',
      [
        { 
          text: 'View My Sessions', 
          onPress: () => navigation.navigate('MySessionsTab' as never)
        },
        {
          text: 'OK',
          onPress: () => navigation.goBack()
        }
      ]
    );
  };

  // Choose appropriate registration handler based on session price
  const handleRegister = () => {
    if (!session) return;
    
    if (session.price > 0) {
      // Paid session
      handlePaidRegistration();
    } else {
      // Free session
      handleFreeRegistration();
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
        <Text style={styles.loadingText}>Loading session details...</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorText}>{error}</Text>
        <Button mode="contained" onPress={loadSessionData}>
          Retry
        </Button>
      </View>
    );
  }

  if (!session) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorText}>Session not found</Text>
        <Button mode="contained" onPress={() => navigation.goBack()}>
          Go Back
        </Button>
      </View>
    );
  }

  const sessionDate = formatDate(session.scheduledStartTime);
  const timeRange = formatTimeRange(session.scheduledStartTime, session.scheduledEndTime);
  const duration = formatDuration(getDurationMinutes(session.scheduledStartTime, session.scheduledEndTime));

  return (
    <ScrollView style={styles.container}>
      <Card style={styles.sessionCard}>
        {session.thumbnailUrl && (
          <Card.Cover source={{ uri: session.thumbnailUrl }} style={styles.cardImage} />
        )}
        <Card.Content>
          <Text style={styles.title}>{session.title}</Text>
          <Text style={styles.description}>{session.description}</Text>
          
          <View style={styles.detailsRow}>
            <Text style={styles.detailLabel}>Coach:</Text>
            <Text style={styles.detailValue}>{session.coachName}</Text>
          </View>
          
          <View style={styles.detailsRow}>
            <Text style={styles.detailLabel}>Date:</Text>
            <Text style={styles.detailValue}>{sessionDate}</Text>
          </View>
          
          <View style={styles.detailsRow}>
            <Text style={styles.detailLabel}>Time:</Text>
            <Text style={styles.detailValue}>{timeRange}</Text>
          </View>
          
          <View style={styles.detailsRow}>
            <Text style={styles.detailLabel}>Duration:</Text>
            <Text style={styles.detailValue}>{duration}</Text>
          </View>
          
          <View style={styles.detailsRow}>
            <Text style={styles.detailLabel}>Category:</Text>
            <Chip mode="outlined">{session.categoryName}</Chip>
          </View>
          
          <View style={styles.detailsRow}>
            <Text style={styles.detailLabel}>Participants:</Text>
            <Text style={styles.detailValue}>
              {session.currentParticipants}/{session.maxParticipants}
            </Text>
          </View>
        </Card.Content>
      </Card>

      {isRegistered ? (
        <Card style={styles.paymentCard}>
          <Card.Content>
            <Text style={styles.registeredText}>
              You are already registered for this session
            </Text>
            <Button
              mode="contained"
              onPress={() => navigation.navigate('SessionList' as never)}
              style={styles.viewSessionsButton}
            >
              View My Sessions
            </Button>
          </Card.Content>
        </Card>
      ) : (
        <Card style={styles.paymentCard}>
          <Card.Content>
            <Text style={styles.sectionTitle}>Payment Details</Text>
            <View style={styles.detailsRow}>
              <Text style={styles.detailLabel}>Price:</Text>
              <Text style={styles.priceText}>
                {session.price === 0 ? 'Free' : `$${session.price.toFixed(2)}`}
              </Text>
            </View>
            
            <Divider style={styles.divider} />
            
            <Text>
              {session.price > 0 
                ? 'After registration, you will be directed to a secure payment page.'
                : 'This is a free session. Click register to join.'}
            </Text>
          </Card.Content>
          
          <Card.Actions style={styles.cardActions}>
            <Button
              mode="contained"
              onPress={handleRegister}
              disabled={registering}
              loading={registering}
              style={styles.registerButton}
            >
              {registering 
                ? 'Processing...' 
                : (session.price > 0 ? 'Register & Pay' : 'Register')}
            </Button>
          </Card.Actions>
        </Card>
      )}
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
  sessionCard: {
    margin: 16,
    elevation: 2,
  },
  cardImage: {
    height: 200,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginVertical: 8,
  },
  description: {
    fontSize: 16,
    marginBottom: 16,
    color: theme.colors.placeholder,
  },
  detailsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginVertical: 4,
  },
  detailLabel: {
    fontSize: 16,
    fontWeight: '500',
    color: theme.colors.placeholder,
  },
  detailValue: {
    fontSize: 16,
  },
  paymentCard: {
    margin: 16,
    marginTop: 0,
    elevation: 2,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  priceText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: theme.colors.primary,
  },
  divider: {
    marginVertical: 16,
  },
  cardActions: {
    justifyContent: 'flex-end',
    padding: 16,
  },
  registerButton: {
    width: '100%',
  },
  registeredText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: theme.colors.primary,
    textAlign: 'center',
    marginVertical: 16,
  },
  viewSessionsButton: {
    marginTop: 16,
  },
});

export default RegisterSession; 