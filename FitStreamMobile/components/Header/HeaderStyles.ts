import { StyleSheet } from 'react-native';

export const styles = StyleSheet.create({
  container: {
    height: 70, 
    paddingHorizontal: 24,
    paddingTop: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: 'white',
  },
  left: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  logoWrapper: {
    backgroundColor: '#F97316',
    padding: 8, 
    borderRadius: 14, 
    marginRight: 10, 
  },
  logo: {
    width: 28,
    height: 28,
    resizeMode: 'contain',
  },
  title: {
    fontSize: 24, 
    fontWeight: 'bold',
  },
  right: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  safe: {
    backgroundColor: 'white',
  }
});