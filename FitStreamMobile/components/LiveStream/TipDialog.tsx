import React, { useState } from 'react';
import { 
  View, 
  StyleSheet, 
  Modal, 
  Text, 
  TouchableOpacity, 
  TextInput, 
  ActivityIndicator,
  Alert,
  FlatList
} from 'react-native';
import { Button } from 'react-native-paper';
import { useStripe } from '@stripe/stripe-react-native';
import AuthService from '../../models/AuthService';
import { apiConfig, logApiCall } from '../../utils/api.config';

interface TipDialogProps {
  visible: boolean;
  trainerId: string;
  trainerName: string;
  sessionId: string;
  onClose: () => void;
  onSuccess: (amount: number) => void;
}

const PRESET_AMOUNTS = [2, 5, 10];

const TipDialog: React.FC<TipDialogProps> = ({ 
  visible, 
  trainerId, 
  trainerName,
  sessionId,
  onClose, 
  onSuccess 
}) => {
  const [selectedAmount, setSelectedAmount] = useState<number | null>(null);
  const [customAmount, setCustomAmount] = useState<string>('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [hasError, setHasError] = useState(false);
  
  // Get Stripe hooks
  const { initPaymentSheet, presentPaymentSheet } = useStripe();

  const resetState = () => {
    setSelectedAmount(null);
    setCustomAmount('');
    setIsProcessing(false);
    setStatusMessage(null);
    setHasError(false);
  };

  const handleClose = () => {
    resetState();
    onClose();
  };

  const handleSelectAmount = (amount: number) => {
    setSelectedAmount(amount);
    setCustomAmount('');
  };

  const handleCustomAmountChange = (text: string) => {
    // Only allow numeric input
    const numericValue = text.replace(/[^0-9]/g, '');
    setCustomAmount(numericValue);
    setSelectedAmount(null);
  };

  // Create payment intent and communicate with backend to get client secret
  const createPaymentIntent = async (amount: number) => {
    try {
      setStatusMessage('Initializing payment...');
      const user = AuthService.getCurrentUser();
      if (!user) {
        throw new Error('User not logged in');
      }
      
      const url = `${apiConfig.backendUrl}/payments/tips/create-intent`;
      
      // Log the API call with additional details
      console.log(`Attempting to create payment intent for amount: ${amount} cents`);
      console.log(`Network request to: ${url}`);
      logApiCall(url, 'POST', { amount });
      
      // Get user token for auth
      const token = await user.getIdToken();
      console.log('Authentication token obtained:', token ? 'Yes' : 'No');
      
      // Make API request with detailed logging
      console.log('Sending payment intent request...');
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          amount: amount // Amount in cents
        })
      }).catch(error => {
        console.error('Network error during fetch:', error.message);
        console.error('Error details:', error);
        throw new Error(`Network error: ${error.message}. Please check your connection and server status.`);
      });
      
      console.log(`Payment intent response received. Status: ${response.status}`);
      
      // For non-JSON responses or unexpected errors
      if (!response.ok) {
        const responseText = await response.text();
        console.error(`Error response (${response.status}):`, responseText);
        
        try {
          // Try to parse as JSON if possible
          const errorData = JSON.parse(responseText);
          throw new Error(errorData.error || `Failed to create payment intent (${response.status})`);
        } catch (e) {
          // If parsing fails, use the raw text or status
          throw new Error(`Server error (${response.status}): ${responseText || 'Unknown error'}`);
        }
      }

      // Parse JSON response
      const data = await response.json();
      console.log('Payment intent created successfully. ID:', data.paymentIntentId);
      console.log('Payment data:', JSON.stringify(data));
      return data;
    } catch (error) {
      console.error('Error creating payment intent:', error);
      if (error instanceof Error) {
        console.error('Error message:', error.message);
        console.error('Error stack:', error.stack);
      }
      throw error;
    }
  };

  const handleSendTip = async () => {
    // Reset error state
    setHasError(false);
    
    // Get final amount (preset or custom)
    const finalAmount = selectedAmount || (customAmount ? parseInt(customAmount, 10) : 0);
    
    // Validate amount
    if (finalAmount <= 0) {
      Alert.alert('Error', 'Please select or enter a valid amount');
      return;
    }
    
    setIsProcessing(true);
    
    try {
      // 1. Create payment intent
      const amountInCents = finalAmount * 100; // Convert to cents
      setStatusMessage('Creating payment intent...');
      
      // Add timeout to prevent indefinite loading
      const timeoutPromise = new Promise((_, reject) => 
        setTimeout(() => reject(new Error('Network request timeout - check your connection')), 15000)
      );
      
      // Race between actual request and timeout
      const paymentIntentData = await Promise.race([
        createPaymentIntent(amountInCents),
        timeoutPromise
      ]);
      
      // Add more detailed logging
      console.log('Payment intent data received:', JSON.stringify(paymentIntentData));
      
      if (!paymentIntentData || !paymentIntentData.success) {
        console.error('Failed payment intent data:', paymentIntentData);
        throw new Error(
          paymentIntentData?.error || 
          'Failed to create payment intent. Please check your connection and try again.'
        );
      }
      
      // 2. Initialize payment sheet
      setStatusMessage('Initializing payment form...');
      console.log('Initializing payment sheet with client secret');
      const { error: paymentSheetError } = await initPaymentSheet({
        paymentIntentClientSecret: paymentIntentData.clientSecret,
        merchantDisplayName: 'FitStream',
        defaultBillingDetails: {
          name: AuthService.getCurrentUser()?.displayName || '',
        },
        // Enable saving the payment method for future use
        setupIntentClientSecret: paymentIntentData.setupIntentSecret
      });
      
      if (paymentSheetError) {
        console.error('Payment sheet init error:', paymentSheetError);
        throw new Error(paymentSheetError.message);
      }
      
      // 3. Present payment sheet
      setStatusMessage('Opening payment form...');
      console.log('Presenting payment sheet');
      const { error: presentError } = await presentPaymentSheet();
      
      if (presentError) {
        console.log('Payment sheet presentation error:', presentError);
        if (presentError.code === 'Canceled') {
          // User canceled payment, not an error
          console.log('User canceled payment');
          setStatusMessage(null);
          setIsProcessing(false);
          return;
        }
        throw new Error(presentError.message);
      }
      
      // 4. Payment successful, confirm tip processing with backend
      console.log('Payment completed, processing tip with backend');
      setStatusMessage('Processing payment...');
      const tipResult = await processTipPayment(
        amountInCents,
        trainerId,
        sessionId,
        paymentIntentData.paymentIntentId
      );
      
      // 5. Successfully processed
      console.log('Tip processed successfully');
      setStatusMessage('Payment completed!');
      Alert.alert(
        'Tip Sent',
        `You have successfully sent a $${finalAmount} tip to ${trainerName}. Thank you for your support!`,
        [{ text: 'OK', onPress: () => {
          // Close dialog and notify parent component
          resetState();
          onSuccess(finalAmount);
          onClose();
        }}]
      );
      
      // Reset processing state for successful completion
      setIsProcessing(false);
      
    } catch (error) {
      setHasError(true);
      console.error('Error processing tip:', error);
      Alert.alert(
        'Failed to Send Tip', 
        error instanceof Error ? error.message : 'Error processing payment, please try again later',
        [{ text: 'OK', onPress: () => setIsProcessing(false) }]
      );
      setStatusMessage('Error occurred. Please try again.');
      // We don't reset isProcessing here since we want to show the error state
      return;
    }
  };
  
  // Submit confirmed payment information to backend and process tip transaction
  const processTipPayment = async (amount: number, trainerId: string, sessionId: string, paymentIntentId: string) => {
    try {
      const user = AuthService.getCurrentUser();
      if (!user) {
        throw new Error('User not logged in');
      }
      
      const url = `${apiConfig.backendUrl}/payments/tips`;
      const requestBody = { amount, trainerId, paymentIntentId, sessionId };
      
      // Log the API call
      logApiCall(url, 'POST', requestBody);

      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${await user.getIdToken()}`
        },
        body: JSON.stringify(requestBody)
      });

      console.log('Tip processing response status:', response.status);
      
      if (!response.ok) {
        const responseText = await response.text();
        console.error('Error processing tip response:', responseText);
        
        try {
          const errorData = JSON.parse(responseText);
          throw new Error(errorData.error || 'Failed to process tip');
        } catch (e) {
          throw new Error(`Server error (${response.status}): ${responseText || 'Unknown error'}`);
        }
      }

      const result = await response.json();
      console.log('Tip processing completed:', result);
      return result;
    } catch (error) {
      console.error('Error processing tip:', error);
      throw error;
    }
  };

  const finalAmount = selectedAmount || (customAmount ? parseInt(customAmount, 10) : 0);
  
  return (
    <Modal
      transparent={true}
      visible={visible}
      animationType="fade"
      onRequestClose={handleClose}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContainer}>
          <Text style={styles.title}>Send a Tip to {trainerName}</Text>
          <Text style={styles.subtitle}>Your support helps trainers continue to provide quality content</Text>
          
          {/* Preset amount options */}
          <View style={styles.amountOptions}>
            {PRESET_AMOUNTS.map((amount) => (
              <TouchableOpacity
                key={amount}
                style={[
                  styles.amountOption,
                  selectedAmount === amount && styles.selectedAmountOption
                ]}
                onPress={() => handleSelectAmount(amount)}
              >
                <Text 
                  style={[
                    styles.amountText,
                    selectedAmount === amount && styles.selectedAmountText
                  ]}
                >
                  ${amount}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
          
          {/* Custom amount input */}
          <View style={styles.customAmountContainer}>
            <Text style={styles.customAmountLabel}>Custom Amount:</Text>
            <TextInput
              style={styles.customAmountInput}
              placeholder="Enter amount"
              keyboardType="number-pad"
              value={customAmount}
              onChangeText={handleCustomAmountChange}
            />
          </View>
          
          {/* Total */}
          <View style={styles.totalContainer}>
            <Text style={styles.totalLabel}>Total:</Text>
            <Text style={styles.totalAmount}>
              ${finalAmount.toFixed(2)}
            </Text>
          </View>
          
          {/* Status message */}
          {statusMessage && (
            <View style={[styles.statusContainer, hasError && styles.errorStatusContainer]}>
              {!hasError && <ActivityIndicator size="small" color="#f4801e" style={styles.statusIndicator} />}
              <Text style={[styles.statusText, hasError && styles.errorStatusText]}>{statusMessage}</Text>
            </View>
          )}
          
          {/* Action buttons */}
          <View style={styles.actions}>
            <TouchableOpacity 
              style={[styles.cancelButton, isProcessing && !hasError && styles.disabledButton]}
              onPress={handleClose}
              disabled={isProcessing && !hasError}
            >
              <Text style={styles.cancelButtonLabel}>Cancel</Text>
            </TouchableOpacity>
            <Button 
              mode="contained" 
              onPress={hasError ? handleSendTip : (isProcessing ? undefined : handleSendTip)}
              style={[styles.sendButton, hasError && styles.retryButton]}
              disabled={(!hasError && isProcessing) || finalAmount <= 0}
              loading={isProcessing && !hasError}
            >
              {isProcessing && !hasError ? 'Processing...' : (hasError ? 'Retry' : 'Send Tip')}
            </Button>
          </View>
        </View>
      </View>
    </Modal>
  );
};

// Style definitions
const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20
  },
  modalContainer: {
    backgroundColor: 'white',
    borderRadius: 10,
    padding: 20,
    width: '100%',
    maxWidth: 400,
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 8,
    textAlign: 'center'
  },
  subtitle: {
    fontSize: 14,
    color: '#666',
    marginBottom: 20,
    textAlign: 'center'
  },
  amountOptions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20
  },
  amountOption: {
    flex: 1,
    margin: 5,
    padding: 15,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ddd',
    alignItems: 'center'
  },
  selectedAmountOption: {
    borderColor: '#f4801e',
    backgroundColor: '#fff9f4'
  },
  amountText: {
    fontSize: 16,
    fontWeight: '600'
  },
  selectedAmountText: {
    color: '#f4801e'
  },
  customAmountContainer: {
    marginBottom: 20
  },
  customAmountLabel: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8
  },
  customAmountInput: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    fontSize: 16
  },
  statusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 15,
    backgroundColor: '#f8f8f8',
    padding: 10,
    borderRadius: 5
  },
  statusIndicator: {
    marginRight: 10
  },
  statusText: {
    color: '#666',
    fontSize: 14
  },
  totalContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
    paddingTop: 15,
    borderTopWidth: 1,
    borderTopColor: '#eee'
  },
  totalLabel: {
    fontSize: 16,
    fontWeight: '600'
  },
  totalAmount: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#f4801e'
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'space-between'
  },
  cancelButton: {
    padding: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ddd',
    marginRight: 10
  },
  cancelButtonLabel: {
    fontSize: 16,
    color: '#666'
  },
  sendButton: {
    flex: 1,
    backgroundColor: '#f4801e'
  },
  disabledButton: {
    opacity: 0.5
  },
  errorStatusContainer: {
    backgroundColor: '#fff0f0',
    borderColor: '#ffcccc',
    borderWidth: 1,
  },
  errorStatusText: {
    color: '#d32f2f',
  },
  retryButton: {
    backgroundColor: '#4caf50',
  }
});

export default TipDialog; 