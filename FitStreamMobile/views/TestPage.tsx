import React from 'react';
import { View } from 'react-native';
import { styles } from './HomeScreenStyles';
import AppButton from '../components/Others/AppButton';

interface TestPageProps {
  navigation: {
    navigate: (screen: string) => void;
  };
}

const TestPage: React.FC<TestPageProps> = ({ navigation }) => {
  return (
    <View style={styles.screenListContainer}>
      <AppButton title="Go to Broadcast"
        onPress={() => navigation.navigate('Broadcast')}
      />
      <AppButton title="Go to View"
        onPress={() => navigation.navigate('View')}
      />
      <AppButton title="Go to Example"
        onPress={() => navigation.navigate('Example')}
      />
    </View>
  );
};

export default TestPage; 