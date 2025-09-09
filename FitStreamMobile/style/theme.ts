// theme.ts
import { DefaultTheme } from 'react-native-paper';

export const theme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: '#F97316',
    secondary: '#FFCA28',
    accent: '#FFB07C',
    background: '#FFFFFF',
    text: '#000000',
    placeholder: '#666666',
    surface: '#F7F7F7',
    error: '#FF4D4F',
  },
  roundness: 12,
  fonts: {
    ...DefaultTheme.fonts,
  },
};