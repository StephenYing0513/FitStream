import React, { useEffect, useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { Card, Title, Paragraph, Chip, Avatar, Subheading, Caption } from 'react-native-paper';
import { useAuth } from '../../models/AuthContext';
import { theme } from '../../style/theme';
import firestore from '@react-native-firebase/firestore';

interface UserInfoDisplayProps {
  showDetails?: boolean;
}

const UserInfoDisplay: React.FC<UserInfoDisplayProps> = ({ showDetails = true }) => {
  const { user, isMockAuth } = useAuth();

  if (!user) {
    return null;
  }

  return (
    <Card style={styles.card}>
      <Card.Content>
        <View style={styles.header}>
          <Title>User Information</Title>
          {isMockAuth && (
            <Chip
              icon="information"
              mode="outlined"
              style={styles.mockChip}
            >
              Mock Auth
            </Chip>
          )}
        </View>
        
        <Paragraph style={styles.info}>
          <Paragraph style={styles.label}>ID: </Paragraph>
          {user.uid}
        </Paragraph>

        <Paragraph style={styles.info}>
          <Paragraph style={styles.label}>Name: </Paragraph>
          {user.displayName || 'Not set'}
        </Paragraph>
        
        <Paragraph style={styles.info}>
          <Paragraph style={styles.label}>Email: </Paragraph>
          {user.email}
        </Paragraph>
        
        {showDetails && (
          <>
            <Paragraph style={styles.info}>
              <Paragraph style={styles.label}>Email Verified: </Paragraph>
              {user.emailVerified ? 'Yes' : 'No'}
            </Paragraph>
            
            <Paragraph style={styles.info}>
              <Paragraph style={styles.label}>Created: </Paragraph>
              {user.metadata.creationTime}
            </Paragraph>
            
            <Paragraph style={styles.info}>
              <Paragraph style={styles.label}>Last Login: </Paragraph>
              {user.metadata.lastSignInTime}
            </Paragraph>
          </>
        )}
      </Card.Content>
    </Card>
  );
};

const styles = StyleSheet.create({
  card: {
    marginVertical: 10,
    elevation: 2,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  info: {
    marginVertical: 4,
  },
  label: {
    fontWeight: 'bold',
  },
  mockChip: {
    backgroundColor: '#FFF9C4',
  }
});

export default UserInfoDisplay; 