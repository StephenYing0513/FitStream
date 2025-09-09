import React, { useEffect, useState } from 'react';
import { View, StyleSheet, FlatList } from 'react-native';
import { ActivityIndicator, List, Avatar, Text, Button, Searchbar } from 'react-native-paper';
import { useNavigation, CommonActions } from '@react-navigation/native';
import { theme } from '../../style/theme';
import { useAuth } from '../../models/AuthContext';
import { UserModel } from '../../models/UserModel';
import { getFollowingList, unfollowUser } from '../../utils/userUtil';

const FollowingList = () => {
  const [following, setFollowing] = useState<UserModel[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const { user } = useAuth();
  const navigation = useNavigation();

  useEffect(() => {
    loadFollowing();
  }, []);

  const loadFollowing = async () => {
    if (!user) return;
    
    try {
      setLoading(true);
      const followingData = await getFollowingList(50);
      setFollowing(followingData);
    } catch (error) {
      console.error('Error loading following:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleUnfollow = async (userToUnfollow: UserModel) => {
    try {
      const success = await unfollowUser(userToUnfollow.id);
      
      if (success) {
        // Remove unfollowed user from the list
        setFollowing(prevFollowing => 
          prevFollowing.filter(item => item.id !== userToUnfollow.id)
        );
        
        // Force a refresh when returning to the profile page
        navigation.dispatch(
          CommonActions.setParams({
            refresh: Date.now() // Pass a timestamp to ensure uniqueness
          })
        );
      }
    } catch (error) {
      console.error('Error unfollowing user:', error);
    }
  };

  const filteredFollowing = following.filter(
    user => user.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const renderFollowingItem = ({ item }: { item: UserModel }) => (
    <List.Item
      title={item.name}
      description={item.email}
      left={props => (
        <Avatar.Image
          {...props}
          size={50}
          source={{ uri: `https://randomuser.me/api/portraits/men/${Math.floor(Math.random() * 70)}.jpg` }}
        />
      )}
      right={props => (
        <Button
          mode="contained"
          style={{ marginVertical: 8, backgroundColor: '#4CAF50' }}
          onPress={() => handleUnfollow(item)}
        >
          Following
        </Button>
      )}
      onPress={() => {
        // Could navigate to user profile
        // navigation.navigate('UserProfile', { userId: item.id });
      }}
    />
  );

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Searchbar
        placeholder="Search following"
        onChangeText={setSearchQuery}
        value={searchQuery}
        style={styles.searchBar}
      />
      
      {following.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>You aren't following anyone yet</Text>
          <Button 
            mode="contained" 
            onPress={() => navigation.goBack()}
            style={{ marginTop: 16 }}
          >
            Back
          </Button>
        </View>
      ) : (
        <FlatList
          data={filteredFollowing}
          renderItem={renderFollowingItem}
          keyExtractor={item => item.id}
          contentContainerStyle={styles.listContent}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  searchBar: {
    margin: 16,
    elevation: 2,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  listContent: {
    paddingBottom: 16,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  emptyText: {
    fontSize: 16,
    color: '#888',
    marginBottom: 16,
  },
});

export default FollowingList; 