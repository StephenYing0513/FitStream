import React, { useEffect, useState, useRef } from 'react';
import { View, StyleSheet, FlatList, RefreshControl, TouchableOpacity, ScrollView } from 'react-native';
import { Text, Card, Title, Paragraph, Button, Chip, ActivityIndicator, FAB, Divider, Searchbar } from 'react-native-paper';
import { useNavigation, NavigationProp, ParamListBase } from '@react-navigation/native';
import { LiveSession, SessionCategory, CATEGORIES, SessionCategoryItem } from '../../models/LiveSession';
import LiveSessionService from '../../models/LiveSessionService';
import UserProfileService, { UserProfile } from '../../models/UserProfileService';
import { useAuth } from '../../models/AuthContext';
import { theme } from '../../style/theme';
import { formatDate, formatTimeRange } from '../../utils/dateUtils';

export default function ClassScreen() {
  const [sessions, setSessions] = useState<LiveSession[]>([]);
  const [upcomingSessions, setUpcomingSessions] = useState<LiveSession[]>([]);
  const [liveSessions, setLiveSessions] = useState<LiveSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const navigation = useNavigation<NavigationProp<ParamListBase>>();
  const { user } = useAuth();
  const unsubscribeRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    loadUserProfile();
    setupSessionsSubscription();
    
    // Clean up the subscription when component unmounts
    return () => {
      if (unsubscribeRef.current) {
        unsubscribeRef.current();
      }
    };
  }, []);

  const loadUserProfile = async () => {
    try {
      const profile = await UserProfileService.getCurrentUserProfile();
      setUserProfile(profile);
    } catch (err) {
      console.error('Error loading user profile:', err);
    }
  };

  const setupSessionsSubscription = () => {
    try {
      setLoading(true);
      setError(null);
      
      // Setup real-time listener for sessions
      const unsubscribe = LiveSessionService.subscribeToSessions((allSessions) => {
        console.log('Real-time update received, sessions count:', allSessions.length);
        setSessions(allSessions);
        
        const now = new Date();
        
        // Live sessions - should be visible to all users
        const live = allSessions.filter(session => 
          session.isLive && !session.isCancelled
        );
        console.log('Live sessions found:', live.length, live.map(s => s.title));
        
        // Upcoming sessions - should be visible to all users
        const upcoming = allSessions.filter(session => 
          !session.isLive && 
          session.scheduledStartTime > now && 
          !session.isCancelled &&
          session.coachId !== user?.uid
        );
        console.log('Upcoming sessions found:', upcoming.length);
        
        setLiveSessions(live);
        setUpcomingSessions(upcoming);
        setLoading(false);
      });
      
      // Store the unsubscribe function for cleanup
      unsubscribeRef.current = unsubscribe;
    } catch (err) {
      console.error('Error setting up sessions subscription:', err);
      if (err instanceof Error) {
        setError(`Failed to load classes: ${err.message}`);
      } else {
        setError('Failed to load classes. Please try again.');
      }
      setLoading(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadUserProfile();
    
    // For the refresh action, we'll still use the one-time fetch to ensure latest data
    LiveSessionService.getUpcomingSessions()
      .then(allSessions => {
        console.log('Manual refresh, sessions count:', allSessions.length);
        setSessions(allSessions);
        
        const now = new Date();
        
        // Live sessions - should be visible to all users
        const live = allSessions.filter(session => 
          session.isLive && !session.isCancelled
        );
        // Upcoming sessions - should be visible to all users
        const upcoming = allSessions.filter(session => 
          !session.isLive && 
          session.scheduledStartTime > now && 
          !session.isCancelled &&
          session.coachId !== user?.uid
        );
        
        setLiveSessions(live);
        setUpcomingSessions(upcoming);
      })
      .catch(err => {
        console.error('Error during manual refresh:', err);
      })
      .finally(() => {
        setRefreshing(false);
      });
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

  const filterSessions = (sessionsList: LiveSession[]) => {
    return sessionsList.filter(session => {
      const matchesSearch = searchQuery === '' || 
        session.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        session.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        session.coachName.toLowerCase().includes(searchQuery.toLowerCase());
      
      const matchesCategory = selectedCategory === null || session.categoryId === selectedCategory;
      
      return matchesSearch && matchesCategory;
    });
  };

  const renderSessionCard = ({ item, horizontal = false }: { item: LiveSession, horizontal?: boolean }) => {
    const isCoach = user?.uid === item.coachId;
    const sessionDate = formatDate(item.scheduledStartTime);
    const timeRange = formatTimeRange(item.scheduledStartTime, item.scheduledEndTime);
    const categoryColor = getCategoryColor(item.categoryId);

    return (
      <TouchableOpacity onPress={() => handleSessionPress(item)}>
        <Card style={[styles.card, horizontal ? styles.horizontalCard : null]}>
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
            {item.isLive ? (
              <Button 
                mode="contained" 
                onPress={() => handleSessionPress(item)}
                style={styles.liveButton}
              >
                {isCoach ? 'Continue Broadcasting' : 'Join Live'}
              </Button>
            ) : (
              <Button 
                mode="contained" 
                onPress={() => handleSessionPress(item)}
                disabled={item.currentParticipants >= item.maxParticipants}
              >
                {isCoach ? 'Manage Session' : (item.currentParticipants >= item.maxParticipants ? 'Full' : 'Register')}
              </Button>
            )}
          </Card.Actions>
        </Card>
      </TouchableOpacity>
    );
  };

  const renderCategoryChips = () => {
    return (
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.categoriesContainer}>
        <Chip 
          selected={selectedCategory === null}
          onPress={() => setSelectedCategory(null)} 
          style={styles.filterChip}
        >
          All
        </Chip>
        {CATEGORIES.map((category: SessionCategoryItem) => (
          <Chip 
            key={category.id}
            selected={selectedCategory === category.id}
            onPress={() => setSelectedCategory(category.id === selectedCategory ? null : category.id)} 
            style={styles.filterChip}
          >
            {category.name}
          </Chip>
        ))}
      </ScrollView>
    );
  };

  const handleRetry = () => {
    // Clear any existing subscription first
    if (unsubscribeRef.current) {
      unsubscribeRef.current();
      unsubscribeRef.current = null;
    }
    // Reset error state and restart subscription
    setError(null);
    setupSessionsSubscription();
  };

  if (loading && !refreshing) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
        <Text style={styles.loadingText}>Loading classes...</Text>
      </View>
    );
  }

  const isCoach = userProfile?.role === 'coach';
  const filteredLive = filterSessions(liveSessions);
  const filteredUpcoming = filterSessions(upcomingSessions);

  return (
    <View style={styles.container}>
      {error ? (
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>{error}</Text>
          <Button mode="contained" onPress={handleRetry}>
            Retry
          </Button>
        </View>
      ) : (
        <>
          <View style={styles.searchSection}>
            <Searchbar
              placeholder="Search classes..."
              onChangeText={setSearchQuery}
              value={searchQuery}
              style={styles.searchBar}
            />
            {renderCategoryChips()}
          </View>

          <ScrollView
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                colors={[theme.colors.primary]}
              />
            }
            contentContainerStyle={styles.scrollViewContent}
          >
            {/* Create Session Button (for coaches only) */}
            {isCoach && (
              <View style={styles.createButtonContainer}>
                <Button 
                  mode="contained" 
                  onPress={handleCreateSession} 
                  style={styles.primaryCreateButton}
                >
                  Create Live Session
                </Button>
              </View>
            )}
            
            {/* Live Sessions Section */}
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Live Now</Text>
              <Text style={styles.sessionCount}>({filteredLive.length} available)</Text>
            </View>
            
            {filteredLive.length === 0 ? (
              <View style={styles.emptySection}>
                <Text style={styles.emptyText}>No live classes at the moment</Text>
              </View>
            ) : (
              <View style={styles.liveSessionsContainer}>
                <FlatList
                  data={filteredLive}
                  renderItem={({ item }) => renderSessionCard({ item, horizontal: true })}
                  keyExtractor={(item) => item.id}
                  horizontal
                  showsHorizontalScrollIndicator={true}
                  contentContainerStyle={styles.horizontalListContent}
                />
              </View>
            )}
            
            <Divider style={styles.divider} />
            
            {/* Your Sessions Section (for coaches) */}
            {isCoach && (
              <>
                <View style={styles.sectionHeader}>
                  <Text style={styles.sectionTitle}>Your Live Sessions</Text>
                </View>
                
                {sessions.filter(s => s.coachId === user?.uid).length === 0 ? (
                  <View style={styles.emptySection}>
                    <Text style={styles.emptyText}>You haven't created any sessions yet</Text>
                  </View>
                ) : (
                  sessions
                    .filter(s => s.coachId === user?.uid)
                    .map(session => (
                      <React.Fragment key={session.id}>
                        {renderSessionCard({ item: session })}
                      </React.Fragment>
                    ))
                )}
                
                <Divider style={styles.divider} />
              </>
            )}
            
            {/* Upcoming Sessions Section */}
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Upcoming Classes</Text>
            </View>
            
            {filteredUpcoming.length === 0 ? (
              <View style={styles.emptySection}>
                <Text style={styles.emptyText}>No upcoming classes found</Text>
              </View>
            ) : (
              <View style={styles.upcomingSessions}>
                {filteredUpcoming.map(session => (
                  <React.Fragment key={session.id}>
                    {renderSessionCard({ item: session })}
                  </React.Fragment>
                ))}
              </View>
            )}
          </ScrollView>
        </>
      )}
    </View>
  );
}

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
  searchSection: {
    padding: 16,
    paddingBottom: 8,
  },
  searchBar: {
    marginBottom: 12,
  },
  categoriesContainer: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  filterChip: {
    marginRight: 8,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 8,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  createButtonContainer: {
    padding: 16,
    paddingBottom: 0,
  },
  primaryCreateButton: {
    paddingVertical: 6,
  },
  emptySection: {
    padding: 24,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 16,
    color: theme.colors.placeholder,
  },
  card: {
    marginHorizontal: 16,
    marginBottom: 16,
    elevation: 2,
  },
  horizontalListContent: {
    paddingHorizontal: 8,
    paddingRight: 24,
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
  divider: {
    marginVertical: 8,
  },
  liveButton: {
    backgroundColor: '#E53935', // Red color for live sessions
  },
  scrollViewContent: {
    paddingBottom: 120, // Increased padding to leave more space at the bottom
  },
  horizontalCard: {
    width: 300,
    marginRight: 12,
    borderWidth: 2,
    borderColor: '#E53935', // Red border to make live sessions stand out
  },
  upcomingSessions: {
    padding: 16,
  },
  sessionCount: {
    fontSize: 14,
    color: theme.colors.placeholder,
  },
  liveSessionsContainer: {
    height: 400,  // Increased height to ensure full card visibility
    marginBottom: 16,
  },
});