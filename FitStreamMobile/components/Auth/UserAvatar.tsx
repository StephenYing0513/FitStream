import React, { useEffect, useState } from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { Avatar, Text } from 'react-native-paper';
import { useAuth } from '../../models/AuthContext';
import { theme } from '../../style/theme';
import firestore from '@react-native-firebase/firestore';

interface UserAvatarProps {
  size?: number;
  showName?: boolean;
  onPress?: () => void;
}

const UserAvatar: React.FC<UserAvatarProps> = ({
  size = 40,
  showName = true,
  onPress,
}) => {
  const { user, isMockAuth } = useAuth();
  const [userData, setUserData] = useState<any>(null);

  useEffect(() => {
    if (user && !isMockAuth) {
      // Only fetch from Firestore for real auth
      const unsubscribe = firestore()
        .collection('users')
        .doc(user.uid)
        .onSnapshot(documentSnapshot => {
          if (documentSnapshot.exists) {
            setUserData(documentSnapshot.data());
          }
        }, error => {
          console.error('Error fetching user data:', error);
        });

      return () => unsubscribe();
    }
  }, [user, isMockAuth]);

  if (!user) {
    return null;
  }

  // Get initials from user's display name or name from Firestore
  const getName = () => {
    if (user.displayName) return user.displayName;
    if (!isMockAuth && userData?.name) return userData.name;
    return user.email?.split('@')[0] || 'User';
  };

  const getInitials = () => {
    const name = getName();
    return name
      .split(' ')
      .map((n: string) => n[0])
      .join('')
      .toUpperCase()
      .substr(0, 2);
  };

  const AvatarComponent = () => (
    <Avatar.Text
      size={size}
      label={getInitials()}
      style={styles.avatar}
    />
  );

  return (
    <View style={styles.container}>
      {onPress ? (
        <TouchableOpacity onPress={onPress}>
          <AvatarComponent />
        </TouchableOpacity>
      ) : (
        <AvatarComponent />
      )}
      
      {showName && (
        <Text style={styles.name}>{getName()}</Text>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    backgroundColor: theme.colors.primary,
  },
  name: {
    marginLeft: 10,
    fontWeight: 'bold',
  },
});

export default UserAvatar; 