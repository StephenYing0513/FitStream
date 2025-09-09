import React from 'react';
import { View, TouchableOpacity } from 'react-native';
import { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import Icon from 'react-native-vector-icons/Ionicons';
import { styles } from './FooterStyles';
import { theme } from '../../style/theme';

const Footer: React.FC<BottomTabBarProps> = ({ state, navigation }) => {
  const makeItem = (
    index: number,
    outline: string,
    filled: string,
  ) => {
    const focused = state.index === index;
    const color   = focused ? theme.colors.primary : '#C7C7C7';

    return (
      <TouchableOpacity
        key={index}
        style={styles.item}
        onPress={() => navigation.navigate(state.routeNames[index])}
      >
        <Icon name={focused ? filled : outline} size={28} color={color} />
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      {makeItem(0, 'home',   'home')}
      {makeItem(1, 'book',   'book')}
      {makeItem(2, 'person', 'person')}
    </View>
  );
};

export default Footer;