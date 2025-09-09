import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { IconButton } from 'react-native-paper';

export interface ReactionStatsProps {
  cryEmojiCount: number;
  laughEmojiCount: number;
  shockEmojiCount: number;
  likeCount: number;
}

const ReactionStats: React.FC<ReactionStatsProps> = ({ cryEmojiCount, laughEmojiCount, shockEmojiCount, likeCount }) => {
  return (
    <View style={styles.container}>
      <View style={styles.emojiContainer}>
        <Text style={styles.emoji}>😭</Text>
        <Text style={styles.count}>{cryEmojiCount}</Text>
      </View>
      <View style={styles.emojiContainer}>
        <Text style={styles.emoji}>😂</Text>
        <Text style={styles.count}>{laughEmojiCount}</Text>
      </View>
      <View style={styles.emojiContainer}>
        <Text style={styles.emoji}>😱</Text>
        <Text style={styles.count}>{shockEmojiCount}</Text>
      </View>
      <View style={styles.emojiContainer}>
        <IconButton icon="thumb-up" size={28} iconColor="#f4801e" />
        <Text style={styles.count}>{likeCount}</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    right: 15,
    bottom: 140,
    flexDirection: 'column',
    justifyContent: 'flex-end',
    alignItems: 'flex-end',
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    zIndex: 100,
  },
  emojiContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 5,
  },
  emoji: {
    fontSize: 28,
    marginRight: 10,
  },
  count: {
    marginLeft: -5,
    fontSize: 16,
    fontWeight: 'bold',
    color: '#f4801e',
  },
});

export default ReactionStats;
