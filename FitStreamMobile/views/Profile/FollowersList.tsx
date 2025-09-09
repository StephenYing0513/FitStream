import React, { useEffect, useState } from 'react';
import { View, StyleSheet, FlatList } from 'react-native';
import { ActivityIndicator, List, Avatar, Text, Button, Searchbar } from 'react-native-paper';
import { useNavigation, CommonActions } from '@react-navigation/native';
import { theme } from '../../style/theme';
import { useAuth } from '../../models/AuthContext';
import { UserModel } from '../../models/UserModel';
import { getFollowersList, followUser, unfollowUser } from '../../utils/userUtil';

const FollowersList = () => {
  const [followers, setFollowers] = useState<UserModel[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const { user } = useAuth();
  const navigation = useNavigation();

  useEffect(() => {
    loadFollowers();
  }, []);

  const loadFollowers = async () => {
    if (!user) return;
    
    try {
      setLoading(true);
      const followersData = await getFollowersList(user.uid, 50);
      setFollowers(followersData);
    } catch (error) {
      console.error('Error loading followers:', error);
    } finally {
      setLoading(false);
    }
  };

  const toggleFollow = async (userToToggle: UserModel) => {
    try {
      const isCurrentlyFollowing = userToToggle.isFollowedByCurrentUser;
      
      let success: boolean;
      if (isCurrentlyFollowing) {
        success = await unfollowUser(userToToggle.id);
      } else {
        success = await followUser(userToToggle.id);
      }
      
      if (success) {
        // Update follow status in the local list
        setFollowers(prevFollowers => 
          prevFollowers.map(follower => 
            follower.id === userToToggle.id
              ? { ...follower, isFollowedByCurrentUser: !isCurrentlyFollowing }
              : follower
          )
        );
        
        // Force a refresh when returning to the profile page
        navigation.dispatch(
          CommonActions.setParams({
            refresh: Date.now() // Pass a timestamp to ensure uniqueness
          })
        );
      }
    } catch (error) {
      console.error('Error toggling follow:', error);
    }
  };

  const filteredFollowers = followers.filter(
    follower => follower.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const renderFollowerItem = ({ item }: { item: UserModel }) => (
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
          mode={item.isFollowedByCurrentUser ? "contained" : "outlined"}
          style={{ marginVertical: 8 }}
          onPress={() => toggleFollow(item)}
        >
          {item.isFollowedByCurrentUser ? 'Following' : 'Follow'}
        </Button>
      )}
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
        placeholder="Search followers"
        onChangeText={setSearchQuery}
        value={searchQuery}
        style={styles.searchBar}
      />
      
      {followers.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>No followers yet</Text>
        </View>
      ) : (
        <FlatList
          data={filteredFollowers}
          renderItem={renderFollowerItem}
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
  },
  emptyText: {
    fontSize: 16,
    color: '#888',
  },
});

export default FollowersList; 