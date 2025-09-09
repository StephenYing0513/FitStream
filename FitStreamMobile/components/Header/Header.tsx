import React from 'react';
import { View, Image, Text } from 'react-native';
import { styles } from './HeaderStyles';
import { SafeAreaView } from 'react-native-safe-area-context';

interface HeaderProps {
  showRightIcons?: boolean; 
}

export default function Header({ showRightIcons = false }: HeaderProps) {
  return (
    <SafeAreaView edges={['top']} style={styles.safe}>
      <View style={styles.container}>
        <View style={styles.left}>
          <View style={styles.logoWrapper}>
            <Image source={require('../../public/assets/logo.png')} style={styles.logo} />
          </View>
          <Text style={styles.title}>FitStream</Text>
        </View>

        {showRightIcons && (
          <View style={styles.right}>
            <Image source={require('../../public/assets/search.png')} style={styles.logo} />
            <Image
              source={require('../../public/assets/notification.png')}
              style={[styles.logo, { marginLeft: 16 }]}
            />
          </View>
        )}
      </View>
    </SafeAreaView>
  );
}