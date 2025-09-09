import React, { useState, useEffect } from 'react';
import { View, ScrollView, StyleSheet } from 'react-native';
import { Text, TextInput, Button, Chip, HelperText, Surface, ActivityIndicator, Banner } from 'react-native-paper';
import { useNavigation } from '@react-navigation/native';
import UserProfileService from '../../models/UserProfileService';
import { theme } from '../../style/theme';

const BecomeCoach = () => {
  const navigation = useNavigation();
  const [bio, setBio] = useState('');
  const [specialty, setSpecialty] = useState('');
  const [specialties, setSpecialties] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isAlreadyCoach, setIsAlreadyCoach] = useState(false);
  
  useEffect(() => {
    // Check if user is already a coach
    const checkCoachStatus = async () => {
      try {
        setLoading(true);
        const userProfile = await UserProfileService.getCurrentUserProfile();
        
        if (userProfile?.role === 'coach') {
          setIsAlreadyCoach(true);
        }
      } catch (err) {
        console.error('Error checking coach status:', err);
        setError('Failed to check your coach status. Please try again.');
      } finally {
        setLoading(false);
      }
    };
    
    checkCoachStatus();
  }, []);
  
  const handleAddSpecialty = () => {
    if (specialty.trim() && !specialties.includes(specialty.trim())) {
      setSpecialties([...specialties, specialty.trim()]);
      setSpecialty('');
    }
  };
  
  const handleRemoveSpecialty = (item: string) => {
    setSpecialties(specialties.filter(s => s !== item));
  };
  
  const handleSubmit = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const coachData: {
        bio?: string, 
        specialties?: string[]
      } = {};
      
      // Only include bio if it's not empty
      if (bio.trim()) {
        coachData.bio = bio.trim();
      }
      
      // Only include specialties if there are any
      if (specialties.length > 0) {
        coachData.specialties = specialties;
      }
      
      await UserProfileService.becomeCoach(coachData);
      
      navigation.goBack();
    } catch (err) {
      console.error('Error becoming a coach:', err);
      setError('Failed to update your profile. Please try again.');
    } finally {
      setLoading(false);
    }
  };
  
  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
      </View>
    );
  }
  
  if (isAlreadyCoach) {
    return (
      <View style={styles.container}>
        <Banner
          visible={true}
          icon="check-circle"
          actions={[
            {
              label: 'Go Back',
              onPress: () => navigation.goBack(),
            },
          ]}
        >
          You are already registered as a coach. You can manage your coach settings from your profile.
        </Banner>
      </View>
    );
  }
  
  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>Become a Coach</Text>
      
      <Surface style={styles.formContainer}>
        <Text style={styles.description}>
          As a coach, you can create and lead live fitness sessions, 
          connect with trainees, and build your online coaching presence.
        </Text>
        
        <TextInput
          label="Bio"
          value={bio}
          onChangeText={setBio}
          mode="outlined"
          multiline
          numberOfLines={4}
          placeholder="Tell us about your background, experience, and coaching style"
          style={styles.input}
        />
        
        <View style={styles.specialtiesSection}>
          <Text style={styles.sectionTitle}>Specialties</Text>
          
          <View style={styles.specialtyInput}>
            <TextInput
              label="Add Specialty"
              value={specialty}
              onChangeText={setSpecialty}
              mode="outlined"
              placeholder="e.g., Yoga, HIIT, Strength Training"
              style={styles.input}
              returnKeyType="done"
              onSubmitEditing={handleAddSpecialty}
            />
            <Button 
              mode="contained" 
              onPress={handleAddSpecialty}
              disabled={!specialty.trim()}
              style={styles.addButton}
            >
              Add
            </Button>
          </View>
          
          <View style={styles.chipContainer}>
            {specialties.map((item, index) => (
              <Chip
                key={index}
                style={styles.chip}
                onClose={() => handleRemoveSpecialty(item)}
              >
                {item}
              </Chip>
            ))}
          </View>
        </View>
        
        {error && <HelperText type="error">{error}</HelperText>}
        
        <Button
          mode="contained"
          onPress={handleSubmit}
          loading={loading}
          disabled={loading}
          style={styles.submitButton}
        >
          Become a Coach
        </Button>
      </Surface>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
    padding: 16,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: theme.colors.background,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  description: {
    fontSize: 16,
    marginBottom: 24,
    lineHeight: 22,
    color: theme.colors.placeholder,
  },
  formContainer: {
    padding: 16,
    borderRadius: 8,
    elevation: 2,
  },
  input: {
    marginBottom: 16,
  },
  specialtiesSection: {
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  specialtyInput: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  addButton: {
    marginLeft: 8,
    marginBottom: 16,
  },
  chipContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  chip: {
    margin: 4,
  },
  submitButton: {
    marginTop: 16,
  },
});

export default BecomeCoach; 