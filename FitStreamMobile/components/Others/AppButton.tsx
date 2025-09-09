// components/AppButton.tsx
import React from 'react';
import { StyleProp, ViewStyle } from 'react-native';
import { Button } from 'react-native-paper';

interface AppButtonProps {
  title: string;
  onPress: () => void;
  icon?: string;
  style?: StyleProp<ViewStyle>;
  width?: string | number;
}

const AppButton: React.FC<AppButtonProps> = ({
    title,
    onPress,
    icon,
    style,
  }) => {
    const width = '90%';
    return (
      <Button
        mode="contained"
        icon={icon}
        onPress={onPress}
        style={[{marginVertical: 8, borderRadius: 12,width: width}, style,]}
        contentStyle={{ height: 50 }}
        labelStyle={{ fontSize: 16, fontWeight: '600' }}
      >
        {title}
      </Button>
    );
  };

export default AppButton;