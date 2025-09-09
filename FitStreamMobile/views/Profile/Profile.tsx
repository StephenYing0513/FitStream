import React, { useEffect, useState } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity, SafeAreaView, Platform, Alert } from 'react-native';
import { Button, Card, Title, Paragraph, ActivityIndicator, Divider, List, Text, Chip } from 'react-native-paper';
import { useNavigation, NavigationProp, ParamListBase, useFocusEffect, useRoute, RouteProp } from '@react-navigation/native';
import UserInfoDisplay from '../../components/Auth/UserInfoDisplay';
import { useAuth } from '../../models/AuthContext';
import { theme } from '../../style/theme';
import UserProfileService, { UserProfile } from '../../models/UserProfileService';
import firestore from '@react-native-firebase/firestore';

// Define route params type
type ProfileScreenParams = {
  refresh?: number | string;
};

export default function ProfileScreen() {
  const navigation = useNavigation<NavigationProp<ParamListBase>>();
  const route = useRoute<RouteProp<Record<string, ProfileScreenParams>, string>>();
  const { isMockAuth, user, logout } = useAuth();
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  // Listen for route params changes to refresh data when needed
  useEffect(() => {
    if (route.params?.refresh && user) {
      console.log('Refreshing profile data due to params change:', route.params.refresh);
      loadUserData();
    }
  }, [route.params?.refresh]);

  // Use this hook to refresh data when the screen comes into focus
  useFocusEffect(
    React.useCallback(() => {
      if (user) {
        loadUserData();
      }
      return () => {}; // Cleanup function
    }, [user])
  );

  useEffect(() => {
    loadUserProfile();
    if (user) {
      loadUserData();
    }
  }, []);

  // Load user data directly from Firestore to get accurate counts
  const loadUserData = async () => {
    if (!user) return;
    
    try {
      const userDoc = await firestore()
        .collection('users')
        .doc(user.uid)
        .get();
        
      if (userDoc.exists) {
        const userData = userDoc.data();
        if (userData) {
          console.log('User data from DB:', userData);
        }
      }
    } catch (error) {
      console.error('Error loading user data:', error);
    }
  };

  const loadUserProfile = async () => {
    try {
      setLoading(true);
      const profile = await UserProfileService.getCurrentUserProfile();
      setUserProfile(profile);
    } catch (error) {
      console.error('Error loading user profile:', error);
    } finally {
      setLoading(false);
    }
  };

  const goToProfileSettings = () => {
    navigation.navigate('ProfileSettings');
  };

  const goToBecomeCoach = () => {
    navigation.navigate('BecomeCoach');
  };

  const goToSessionList = () => {
    navigation.navigate('SessionList');
  };

  const goToCreateSession = () => {
    navigation.navigate('CreateSession');
  };

  const handleLogout = async () => {
    try {
      Alert.alert(
        'Switch Account',
        'Are you sure you want to log out and switch accounts?',
        [
          {
            text: 'Cancel',
            style: 'cancel'
          },
          {
            text: 'Yes, Log Out',
            onPress: async () => {
              await logout();
              // The auth state change will automatically redirect to login screen
            }
          }
        ]
      );
    } catch (error) {
      console.error('Error logging out:', error);
      Alert.alert('Error', 'Failed to log out. Please try again.');
    }
  };

  const isCoach = userProfile?.role === 'coach';

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView 
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={true}
        bounces={true}
      >
        <View style={styles.container}>
          {/* User Information with Coach Badge */}
          <View style={styles.userInfoContainer}>
            <UserInfoDisplay />
            {isCoach && (
              <Chip
                mode="outlined"
                style={styles.coachBadge}
                textStyle={styles.coachBadgeText}
                icon="star"
              >
                Coach
              </Chip>
            )}
          </View>
          
          {/* Coach Features */}
          {isCoach ? (
            <Card style={styles.card}>
              <Card.Content>
                <Title>Coach Dashboard</Title>
                <Paragraph>Manage your fitness sessions and connect with trainees</Paragraph>
                
                <List.Section>
                  <List.Item
                    title="Create New Session"
                    description="Schedule a new live fitness session"
                    left={props => <List.Icon {...props} icon="calendar-plus" />}
                    onPress={goToCreateSession}
                  />
                  <Divider />
                  <List.Item
                    title="My Sessions"
                    description="View and manage your upcoming sessions"
                    left={props => <List.Icon {...props} icon="calendar" />}
                    onPress={goToSessionList}
                  />
                </List.Section>
              </Card.Content>
            </Card>
          ) : (
            <Card style={styles.card}>
              <Card.Content>
                <Title>Become a Coach</Title>
                <Paragraph>Start creating and hosting your own fitness sessions</Paragraph>
              </Card.Content>
              <Card.Actions>
                <Button mode="contained" onPress={goToBecomeCoach}>
                  Become a Coach
                </Button>
              </Card.Actions>
            </Card>
          )}
          
          {/* Account Actions Card */}
          <Card style={styles.card}>
            <Card.Content>
              <Title>Account Settings</Title>
              <Paragraph>Manage your profile, change password and more</Paragraph>
            </Card.Content>
            <Card.Actions>
              <Button mode="contained" onPress={goToProfileSettings}>
                Edit Profile
              </Button>
            </Card.Actions>
          </Card>

          {/* Switch Account Card */}
          <Card style={styles.card}>
            <Card.Content>
              <Title>Switch Account</Title>
              <Paragraph>Log out and switch to a different account</Paragraph>
            </Card.Content>
            <Card.Actions>
              <Button 
                mode="outlined" 
                icon="logout" 
                onPress={handleLogout}
                style={styles.logoutButton}
                contentStyle={styles.logoutButtonContent}
              >
                Switch Account
              </Button>
            </Card.Actions>
          </Card>

          {/* Mock Mode Indicator */}
          {isMockAuth && (
            <Card style={[styles.card, styles.mockCard]}>
              <Card.Content>
                <Title>Developer Mode Active</Title>
                <Paragraph>
                  The app is currently running in mock authentication mode.
                  User data is simulated and not persisted to a database.
                </Paragraph>
              </Card.Content>
            </Card>
          )}
          
          {/* Bottom spacer to ensure the last card is fully visible */}
          <View style={styles.bottomSpacer} />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1, 
    paddingBottom: 30,
  },
  container: {
    padding: 16,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  card: {
    marginVertical: 10,
    elevation: 2,
  },
  mockCard: {
    backgroundColor: '#FFF9C4',
    borderColor: '#FFC107',
    borderWidth: 1,
  },
  cardActions: {
    flexDirection: 'column',
    alignItems: 'stretch',
  },
  bottomSpacer: {
    height: 50,
  },
  logoutButton: {
    borderColor: '#ff6b6b',
    borderWidth: 1,
  },
  logoutButtonContent: {
    paddingVertical: 5,
  },
  userInfoContainer: {
    position: 'relative',
    marginBottom: 10,
  },
  coachBadge: {
    position: 'absolute',
    top: 10,
    right: 10,
    backgroundColor: theme.colors.primary + '20',
    borderColor: theme.colors.primary,
  },
  coachBadgeText: {
    color: theme.colors.primary,
    fontWeight: 'bold',
  },
});