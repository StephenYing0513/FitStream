import React, { useEffect, useState, useCallback } from 'react';
import { View, StyleSheet, Text, FlatList, TouchableOpacity } from 'react-native';
import { Card, Divider, Chip, useTheme } from 'react-native-paper';
import { format } from 'date-fns';
import firestore from '@react-native-firebase/firestore';

// Payment record item interface
export interface PaymentItem {
  id: string;
  amount: number;
  currency: string;
  status: string;
  createdAt: Date;
  paymentType: string;
  description?: string;
  // For course payments
  courseId?: string;
  courseName?: string;
  // For tips
  sessionId?: string;
  tipRecipientId?: string;
  // User information for sender or recipient
  userId?: string;
  userName?: string;
}

interface PaymentHistoryListProps {
  payments: PaymentItem[];
  onItemPress?: (payment: PaymentItem) => void;
  emptyMessage?: string;
}

interface PaymentItemProps {
  payment: PaymentItem;
  onPress?: (payment: PaymentItem) => void;
}

// Format amount display
export const formatAmount = (amount: number, currency: string = 'USD', paymentType?: string) => {
  let displayAmount = amount;
  
  if (paymentType === 'tip') {
    displayAmount = amount / 100;
  }
  
  return `${currency === 'USD' ? '$' : ''}${displayAmount.toFixed(2)}`;
};

// Get status tag color
export const getStatusColor = (status: string) => {
  switch (status.toLowerCase()) {
    case 'succeeded':
      return '#4caf50';
    case 'processing':
      return '#ff9800';
    case 'pending':
      return '#2196f3';
    case 'failed':
      return '#f44336';
    case 'refunded':
      return '#9c27b0';
    default:
      return '#757575';
  }
};

// Get payment type label
export const getPaymentTypeLabel = (paymentType: string) => {
  return paymentType === 'tip' ? 'Tip' : 'Course Purchase';
};

// PaymentItem component - can be used independently
export const PaymentItemCard: React.FC<PaymentItemProps> = ({ payment, onPress }) => {
  const theme = useTheme();
  const dateString = format(payment.createdAt, 'yyyy-MM-dd HH:mm');
  const statusColor = getStatusColor(payment.status);
  const paymentTypeLabel = getPaymentTypeLabel(payment.paymentType);
  const [recipientName, setRecipientName] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const loadRecipientName = useCallback(async () => {
    if (payment.paymentType !== 'tip' || !payment.tipRecipientId || isLoading) {
      return;
    }
    
    setIsLoading(true);
    try {
      const userDoc = await firestore()
        .collection('users')
        .doc(payment.tipRecipientId)
        .get();
      
      if (userDoc.exists) {
        const userData = userDoc.data();
        const name = userData?.name || userData?.displayName || null;
        if (name) {
          setRecipientName(name);
        }
      }
    } catch (error) {
    } finally {
      setIsLoading(false);
    }
  }, [payment.paymentType, payment.tipRecipientId, isLoading]);

  useEffect(() => {
    loadRecipientName();
  }, [loadRecipientName]);

  return (
    <TouchableOpacity onPress={() => onPress && onPress(payment)}>
      <Card style={styles.card}>
        <Card.Content>
          <View style={styles.cardHeader}>
            <Text style={styles.amountText}>{formatAmount(payment.amount, payment.currency, payment.paymentType)}</Text>
            <Text style={styles.dateText}>{dateString}</Text>
          </View>
          
          <View style={styles.chipContainer}>
            <Chip
              style={[styles.statusChip, { backgroundColor: statusColor + '20' }]}
              textStyle={{ color: statusColor, fontSize: 14 }}
            >
              {payment.status === 'succeeded' ? 'Success' : payment.status}
            </Chip>
            <Chip 
              style={styles.typeChip}
              textStyle={{ fontSize: 14 }}
            >
              {paymentTypeLabel}
            </Chip>
            
            {payment.paymentType === 'tip' && (
              <Text style={styles.recipientText}>
                To: {recipientName || `ID: ${payment.tipRecipientId?.substring(0, 8)}...`}
              </Text>
            )}
          </View>
        </Card.Content>
      </Card>
    </TouchableOpacity>
  );
};

const PaymentHistoryList: React.FC<PaymentHistoryListProps> = ({
  payments,
  onItemPress,
  emptyMessage = 'No transactions',
}) => {
  // Render list item
  const renderItem = ({ item }: { item: PaymentItem }) => {
    return <PaymentItemCard payment={item} onPress={onItemPress} />;
  };

  return (
    <View style={styles.container}>
      {payments.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>{emptyMessage}</Text>
        </View>
      ) : (
        <FlatList
          data={payments}
          renderItem={renderItem}
          keyExtractor={item => item.id}
          contentContainerStyle={styles.listContent}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  listContent: {
    padding: 10,
  },
  card: {
    marginBottom: 10,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  amountText: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  chipContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
  },
  statusChip: {
    marginRight: 10,
    marginBottom: 6,
    height: 32,
    paddingHorizontal: 12,
  },
  typeChip: {
    height: 32,
    backgroundColor: '#e0e0e0',
    paddingHorizontal: 12,
    marginBottom: 6,
    marginRight: 10,
  },
  dateText: {
    color: '#757575',
    fontSize: 13,
  },
  recipientText: {
    fontSize: 14,
    color: '#666',
    marginBottom: 6,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  emptyText: {
    color: '#757575',
    fontSize: 16,
    textAlign: 'center',
  },
});

export default PaymentHistoryList; 