import React, { useEffect, useState } from 'react';
import { View, FlatList, StyleSheet, RefreshControl, TouchableOpacity } from 'react-native';
import { Card, Title, Paragraph, Text, Button, Chip, ActivityIndicator } from 'react-native-paper';
import { useNavigation, NavigationProp, ParamListBase } from '@react-navigation/native';
import { LiveSession, SessionCategory } from '../../models/LiveSession';
import LiveSessionService from '../../models/LiveSessionService';
import UserProfileService, { UserProfile } from '../../models/UserProfileService';
import { theme } from '../../style/theme';
import { formatDate, formatTimeRange } from '../../utils/dateUtils';
import { useAuth } from '../../models/AuthContext';

const SessionList = () => {
  const [sessions, setSessions] = useState<LiveSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const navigation = useNavigation<NavigationProp<ParamListBase>>();
  const { user } = useAuth();

  useEffect(() => {
    loadSessions();
    loadUserProfile();
  }, []);

  const loadUserProfile = async () => {
    try {
      setLoadingProfile(true);
      const profile = await UserProfileService.getCurrentUserProfile();
      setUserProfile(profile);
    } catch (err) {
      console.error('Error loading user profile:', err);
    } finally {
      setLoadingProfile(false);
    }
  };

  const loadSessions = async () => {
    try {
      setLoading(true);
      setError(null);
      const upcomingSessions = await LiveSessionService.getUpcomingSessions();
      setSessions(upcomingSessions);
    } catch (err) {
      console.error('Error loading sessions:', err);
      setError('Failed to load sessions. Please try again.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadSessions();
    loadUserProfile();
  };

  const handleSessionPress = (session: LiveSession) => {
    navigation.navigate('SessionDetails', { sessionId: session.id });
  };

  const handleCreateSession = () => {
    navigation.navigate('CreateSession');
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

  const renderSessionCard = ({ item }: { item: LiveSession }) => {
    const isCoach = user?.uid === item.coachId;
    const sessionDate = formatDate(item.scheduledStartTime);
    const timeRange = formatTimeRange(item.scheduledStartTime, item.scheduledEndTime);
    const categoryColor = getCategoryColor(item.categoryId);

    return (
      <TouchableOpacity onPress={() => handleSessionPress(item)}>
        <Card style={styles.card}>
          {item.thumbnailUrl && (
            <Card.Cover source={{ uri: item.thumbnailUrl }} style={styles.cardCover} />
          )}
          <Card.Content>
            <View style={styles.cardHeader}>
              <Title numberOfLines={1} style={styles.title}>{item.title}</Title>
              <Chip 
                style={[styles.categoryChip, { backgroundColor: categoryColor }]}
                textStyle={styles.chipText}
              >
                {item.categoryName}
              </Chip>
            </View>
            <Paragraph numberOfLines={2} style={styles.description}>{item.description}</Paragraph>
            <View style={styles.sessionDetails}>
              <Text style={styles.coach}>Coach: {item.coachName}</Text>
              <Text style={styles.dateTime}>{sessionDate} • {timeRange}</Text>
              <View style={styles.priceRow}>
                <Text style={styles.price}>${item.price.toFixed(2)}</Text>
                <Text style={styles.participants}>
                  {item.currentParticipants}/{item.maxParticipants} participants
                </Text>
              </View>
            </View>
          </Card.Content>
          <Card.Actions style={styles.cardActions}>
            {isCoach ? (
              <Button 
                mode="contained" 
                onPress={() => navigation.navigate('SessionDetails', { sessionId: item.id })}
              >
                Manage
              </Button>
            ) : (
              <Button 
                mode="contained" 
                onPress={() => navigation.navigate('SessionDetails', { sessionId: item.id })}
                disabled={item.currentParticipants >= item.maxParticipants}
              >
                {item.currentParticipants >= item.maxParticipants ? 'Full' : 'View Details'}
              </Button>
            )}
          </Card.Actions>
        </Card>
      </TouchableOpacity>
    );
  };

  if (loading && !refreshing) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
        <Text style={styles.loadingText}>Loading sessions...</Text>
      </View>
    );
  }

  const isCoach = userProfile?.role === 'coach';

  return (
    <View style={styles.container}>
      {error ? (
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>{error}</Text>
          <Button mode="contained" onPress={loadSessions}>
            Retry
          </Button>
        </View>
      ) : (
        <>
          <View style={styles.header}>
            <Text style={styles.headerTitle}>Upcoming Live Sessions</Text>
            {isCoach && (
              <Button mode="contained" onPress={handleCreateSession}>
                Create Session
              </Button>
            )}
          </View>
          
          {sessions.length === 0 ? (
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyText}>No upcoming sessions found</Text>
              <Button mode="outlined" onPress={loadSessions}>
                Refresh
              </Button>
            </View>
          ) : (
            <FlatList
              data={sessions}
              renderItem={renderSessionCard}
              keyExtractor={(item) => item.id}
              contentContainerStyle={styles.listContent}
              showsVerticalScrollIndicator={false}
              refreshControl={
                <RefreshControl
                  refreshing={refreshing}
                  onRefresh={onRefresh}
                  colors={[theme.colors.primary]}
                />
              }
            />
          )}
        </>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
    padding: 16,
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
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: 'bold',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 16,
    marginBottom: 16,
    color: theme.colors.placeholder,
  },
  listContent: {
    paddingBottom: 16,
  },
  card: {
    marginBottom: 16,
    elevation: 2,
  },
  cardCover: {
    height: 150,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  title: {
    flex: 1,
    marginRight: 8,
  },
  categoryChip: {
    height: 28,
  },
  chipText: {
    color: 'white',
    fontSize: 12,
  },
  description: {
    color: theme.colors.placeholder,
    marginBottom: 8,
  },
  sessionDetails: {
    marginTop: 8,
  },
  coach: {
    fontSize: 14,
    fontWeight: '500',
  },
  dateTime: {
    fontSize: 14,
    color: theme.colors.placeholder,
    marginTop: 4,
  },
  priceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  price: {
    fontSize: 16,
    fontWeight: 'bold',
    color: theme.colors.primary,
  },
  participants: {
    fontSize: 14,
    color: theme.colors.placeholder,
  },
  cardActions: {
    justifyContent: 'flex-end',
    paddingTop: 0,
  },
});

export default SessionList; 