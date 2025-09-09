import React, { useState } from 'react';
import { View, ScrollView, StyleSheet, Alert, TouchableOpacity, Platform, Switch } from 'react-native';
import { TextInput, Button, Text, Chip, HelperText, Surface, Menu, Divider } from 'react-native-paper';
import { CATEGORIES, SessionCategory } from '../../models/LiveSession';
import LiveSessionService from '../../models/LiveSessionService';
import { theme } from '../../style/theme';
import { useNavigation } from '@react-navigation/native';
import DateTimePicker from '@react-native-community/datetimepicker';

const CreateSession = () => {
  const navigation = useNavigation();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [maxParticipants, setMaxParticipants] = useState('');
  const [categoryId, setCategoryId] = useState<string>(SessionCategory.OTHER);
  const [startDate, setStartDate] = useState(new Date());
  const [endDate, setEndDate] = useState(new Date(Date.now() + 60 * 60 * 1000)); // Default 1 hour later
  const [menuVisible, setMenuVisible] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  // Premium course flag
  const [isPremium, setIsPremium] = useState(true);
  
  // Date picker state
  const [showStartPicker, setShowStartPicker] = useState(false);
  const [showEndPicker, setShowEndPicker] = useState(false);
  const [pickerMode, setPickerMode] = useState<'date' | 'time'>('date');

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!title.trim()) newErrors.title = 'Title is required';
    if (!description.trim()) newErrors.description = 'Description is required';
    
    if (!price.trim()) {
      newErrors.price = 'Price is required';
    } else if (isNaN(Number(price)) || Number(price) < 0) {
      newErrors.price = 'Price must be a valid number';
    }
    
    // If course is free, price should be 0
    if (!isPremium && Number(price) > 0) {
      newErrors.price = 'Free courses must have a price of 0';
    }
    
    if (!maxParticipants.trim()) {
      newErrors.maxParticipants = 'Maximum participants is required';
    } else if (isNaN(Number(maxParticipants)) || !Number.isInteger(Number(maxParticipants)) || Number(maxParticipants) <= 0) {
      newErrors.maxParticipants = 'Maximum participants must be a positive integer';
    }
    
    if (endDate <= startDate) {
      newErrors.endDate = 'End time must be after start time';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleCreateSession = async () => {
    if (!validateForm()) return;

    try {
      setLoading(true);
      
      // Find category name from ID
      const category = CATEGORIES.find(c => c.id === categoryId);
      const categoryName = category?.name || 'Other';
      
      const sessionData = {
        title: title.trim(),
        description: description.trim(),
        price: Number(price),
        maxParticipants: Number(maxParticipants),
        categoryId,
        categoryName,
        scheduledStartTime: startDate,
        scheduledEndTime: endDate,
        isPremium
      };
      
      await LiveSessionService.createSession(sessionData);
      
      Alert.alert(
        'Success',
        'Your session has been created successfully!',
        [{ text: 'OK', onPress: () => navigation.goBack() }]
      );
    } catch (error) {
      console.error('Error creating session:', error);
      Alert.alert('Error', 'Failed to create session. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const getCategoryById = (id: string) => {
    return CATEGORIES.find(category => category.id === id) || CATEGORIES[CATEGORIES.length - 1];
  };

  // Date/time picker handlers
  const showDateTimePicker = (type: 'start' | 'end', mode: 'date' | 'time') => {
    setPickerMode(mode);
    if (type === 'start') {
      setShowStartPicker(true);
      setShowEndPicker(false);
    } else {
      setShowEndPicker(true);
      setShowStartPicker(false);
    }
  };

  const onDateTimeChange = (event: any, selectedDate?: Date) => {
    if (Platform.OS === 'android') {
      setShowStartPicker(false);
      setShowEndPicker(false);
    }
    
    if (selectedDate) {
      if (showStartPicker) {
        // If changing the date only, preserve the current time
        if (pickerMode === 'date') {
          const newDate = new Date(selectedDate);
          newDate.setHours(startDate.getHours(), startDate.getMinutes());
          setStartDate(newDate);
          
          // If start date changes, ensure end date is still later
          if (newDate >= endDate) {
            // Add 1 hour to start time
            const newEndDate = new Date(newDate);
            newEndDate.setHours(newDate.getHours() + 1);
            setEndDate(newEndDate);
          }
        } else {
          // If changing time only, preserve the current date
          const newDate = new Date(startDate);
          newDate.setHours(selectedDate.getHours(), selectedDate.getMinutes());
          setStartDate(newDate);
          
          // If start time changes, ensure end time is still later
          if (newDate >= endDate) {
            // Add 1 hour to start time
            const newEndDate = new Date(newDate);
            newEndDate.setHours(newDate.getHours() + 1);
            setEndDate(newEndDate);
          }
        }
      } else if (showEndPicker) {
        // If changing date only, preserve the current time
        if (pickerMode === 'date') {
          const newDate = new Date(selectedDate);
          newDate.setHours(endDate.getHours(), endDate.getMinutes());
          
          // Ensure end date is after start date
          if (newDate > startDate) {
            setEndDate(newDate);
          } else {
            Alert.alert('Invalid Time', 'End time must be after start time');
          }
        } else {
          // If changing time only, preserve the current date
          const newDate = new Date(endDate);
          newDate.setHours(selectedDate.getHours(), selectedDate.getMinutes());
          
          // Ensure end time is after start time
          if (newDate > startDate) {
            setEndDate(newDate);
          } else {
            Alert.alert('Invalid Time', 'End time must be after start time');
          }
        }
      }
    }
    
    // For iOS, we need to hide the picker after selection
    if (Platform.OS === 'ios') {
      if (pickerMode === 'date') {
        setPickerMode('time');
      } else {
        setShowStartPicker(false);
        setShowEndPicker(false);
      }
    }
  };

  const selectedCategory = getCategoryById(categoryId);

  const formatDateTime = (date: Date) => {
    return date.toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>Create New Live Session</Text>
      
      <Surface style={styles.formContainer}>
        <TextInput
          label="Session Title"
          value={title}
          onChangeText={setTitle}
          mode="outlined"
          error={!!errors.title}
          style={styles.input}
        />
        {errors.title && <HelperText type="error">{errors.title}</HelperText>}
        
        <TextInput
          label="Description"
          value={description}
          onChangeText={setDescription}
          mode="outlined"
          multiline
          numberOfLines={4}
          error={!!errors.description}
          style={styles.input}
        />
        {errors.description && <HelperText type="error">{errors.description}</HelperText>}
        
        <View style={styles.row}>
          <View style={styles.halfInput}>
            <View style={styles.switchRow}>
              <Text style={styles.switchLabel}>Premium Course</Text>
              <Switch
                value={isPremium}
                onValueChange={(value) => {
                  setIsPremium(value);
                  if (!value) {
                    // If changing to free course, set price to 0
                    setPrice('0');
                  }
                }}
              />
            </View>
            <TextInput
              label="Price ($)"
              value={price}
              onChangeText={setPrice}
              mode="outlined"
              keyboardType="numeric"
              error={!!errors.price}
              style={styles.input}
              disabled={!isPremium}
            />
            {errors.price && <HelperText type="error">{errors.price}</HelperText>}
            {!isPremium && (
              <HelperText type="info">Free courses have a price of $0</HelperText>
            )}
          </View>
          
          <View style={styles.halfInput}>
            <TextInput
              label="Max Participants"
              value={maxParticipants}
              onChangeText={setMaxParticipants}
              mode="outlined"
              keyboardType="numeric"
              error={!!errors.maxParticipants}
              style={styles.input}
            />
            {errors.maxParticipants && <HelperText type="error">{errors.maxParticipants}</HelperText>}
          </View>
        </View>
        
        <View style={styles.input}>
          <Text style={styles.labelText}>Category</Text>
          <Menu
            visible={menuVisible}
            onDismiss={() => setMenuVisible(false)}
            anchor={
              <Chip 
                icon={selectedCategory.iconName}
                onPress={() => setMenuVisible(true)} 
                style={styles.categoryChip}
              >
                {selectedCategory.name}
              </Chip>
            }
          >
            {CATEGORIES.map((category) => (
              <Menu.Item
                key={category.id}
                title={category.name}
                onPress={() => {
                  setCategoryId(category.id);
                  setMenuVisible(false);
                }}
              />
            ))}
          </Menu>
        </View>

        <Divider style={styles.divider} />
        
        <Text style={styles.sectionTitle}>Schedule</Text>
        
        <View style={styles.dateContainer}>
          <Text style={styles.labelText}>Start Time</Text>
          <TouchableOpacity 
            onPress={() => showDateTimePicker('start', 'date')}
            style={styles.dateSelector}
          >
            <Text style={styles.dateText}>{formatDateTime(startDate)}</Text>
          </TouchableOpacity>
          
          <View style={styles.buttonRow}>
            <Button 
              mode="outlined" 
              onPress={() => showDateTimePicker('start', 'date')}
              style={styles.dateButton}
            >
              Change Date
            </Button>
            <Button 
              mode="outlined" 
              onPress={() => showDateTimePicker('start', 'time')}
              style={styles.dateButton}
            >
              Change Time
            </Button>
          </View>
        </View>
        
        <View style={styles.dateContainer}>
          <Text style={styles.labelText}>End Time</Text>
          <TouchableOpacity 
            onPress={() => showDateTimePicker('end', 'date')}
            style={styles.dateSelector}
          >
            <Text style={styles.dateText}>{formatDateTime(endDate)}</Text>
          </TouchableOpacity>
          
          <View style={styles.buttonRow}>
            <Button 
              mode="outlined" 
              onPress={() => showDateTimePicker('end', 'date')}
              style={styles.dateButton}
            >
              Change Date
            </Button>
            <Button 
              mode="outlined" 
              onPress={() => showDateTimePicker('end', 'time')}
              style={styles.dateButton}
            >
              Change Time
            </Button>
          </View>
          
          {errors.endDate && <HelperText type="error">{errors.endDate}</HelperText>}
        </View>
        
        {/* Show date time picker based on state */}
        {(showStartPicker || showEndPicker) && (
          <DateTimePicker
            value={showStartPicker ? startDate : endDate}
            mode={pickerMode}
            is24Hour={false}
            display="default"
            onChange={onDateTimeChange}
          />
        )}
      </Surface>
      
      <Button
        mode="contained"
        onPress={handleCreateSession}
        loading={loading}
        disabled={loading}
        style={styles.createButton}
      >
        Create Session
      </Button>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
    padding: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  formContainer: {
    padding: 16,
    borderRadius: 8,
    elevation: 2,
  },
  input: {
    marginBottom: 12,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  halfInput: {
    width: '48%',
  },
  labelText: {
    fontSize: 14,
    marginBottom: 8,
    color: theme.colors.text,
  },
  categoryChip: {
    marginTop: 4,
  },
  divider: {
    marginVertical: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 12,
  },
  dateContainer: {
    marginBottom: 16,
  },
  dateText: {
    fontSize: 16,
  },
  helperText: {
    fontSize: 12,
    color: theme.colors.placeholder,
    marginTop: 4,
  },
  createButton: {
    marginVertical: 24,
  },
  dateSelector: {
    padding: 12,
    borderWidth: 1,
    borderColor: theme.colors.outline,
    borderRadius: 4,
    marginBottom: 10,
  },
  buttonRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  dateButton: {
    flex: 1,
    marginHorizontal: 4,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  switchLabel: {
    fontSize: 16,
    flex: 1,
  },
});

export default CreateSession; 