import React, { useEffect, useState } from 'react';
import { View, StyleSheet, FlatList, RefreshControl } from 'react-native';
import { ActivityIndicator, Appbar, Text, Button, Divider, Chip } from 'react-native-paper';
import { useNavigation, NavigationProp, ParamListBase } from '@react-navigation/native';
import { useAuth } from '../../models/AuthContext';
import PaymentService from '../../models/PaymentService';
import { PaymentItemCard, PaymentItem as PaymentItemType } from '../../components/Payment/PaymentHistoryList';
import IncomeStats from '../../components/Payment/IncomeStats';
import { theme } from '../../style/theme';

// Define payment record type for component
interface PaymentRecord {
  id: string;
  amount: number;
  currency: string;
  status: string;
  createdAt: Date;
  paymentType?: string;
  description?: string;
  courseId?: string;
  courseName?: string;
  sessionId?: string;
  userId?: string;
  userName?: string;
  tipRecipientId?: string;
}

const PaymentHistory = () => {
  const navigation = useNavigation<NavigationProp<ParamListBase>>();
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [incomeRecords, setIncomeRecords] = useState<PaymentRecord[]>([]);
  const [incomeStats, setIncomeStats] = useState({
    totalIncome: 0,
    totalTips: 0,
    totalCourseFees: 0
  });
  const [activeTab, setActiveTab] = useState<'payments' | 'income'>('payments');

  useEffect(() => {
    loadData();
  }, []);

  // Load payment data
  const loadData = async () => {
    setLoading(true);
    try {
      // Get user payment records
      console.log('Current user ID:', user?.uid);
      const paymentHistory = await PaymentService.getPaymentHistory();
      console.log('Payment history records:', paymentHistory);
      
      // DEBUG: Examining payment records in detail
      console.log('DEBUG: Examining payment records in detail:');
      paymentHistory.forEach((payment, index) => {
        console.log(`Payment #${index+1}:`);
        console.log(` - ID: ${payment.id}`);
        console.log(` - Amount: ${payment.amount}`);
        console.log(` - Type: ${payment.paymentType || 'not set'}`);
        console.log(` - TipRecipientId: ${payment.tipRecipientId || 'none'}`);
        console.log(` - Created: ${payment.createdAt}`);
      });
      
      setPayments(paymentHistory.map(payment => ({
        id: payment.id,
        amount: payment.amount,
        currency: payment.currency,
        status: payment.status,
        createdAt: payment.createdAt,
        paymentType: payment.paymentType,
        description: payment.description || '',
        sessionId: payment.sessionId,
        tipRecipientId: payment.tipRecipientId,
        userName: payment.userName
      })));

      // Try to get income data for all users
      try {
        console.log('Fetching income data...');
        const incomeData = await PaymentService.getIncomeHistory();
        console.log('Income data received:', incomeData);
        
        setIncomeStats({
          totalIncome: incomeData.totalIncome,
          totalTips: incomeData.totalTips,
          totalCourseFees: incomeData.totalCourseFees
        });
        
        // Combine tips and course fees into one array
        const allIncomeRecords = [
          ...incomeData.tips,
          ...incomeData.courseFees
        ].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
        
        console.log('Combined income records:', allIncomeRecords);
        setIncomeRecords(allIncomeRecords);
      } catch (error) {
        console.log('No income records available or access denied', error);
        // This is optional, may fail if user doesn't have permission
      }
    } catch (error) {
      console.error('Error loading payment data:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // Pull to refresh
  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
  };

  // Handle payment item press
  const handlePaymentPress = (payment: PaymentRecord) => {
    // Could navigate to payment details page
    console.log('Payment pressed:', payment);
  };

  // Switch between tabs
  const handleTabChange = (tab: 'payments' | 'income') => {
    setActiveTab(tab);
  };

  // Render header with income stats and tabs
  const renderHeader = () => {
    if (incomeRecords.length === 0) return null;
    
    return (
      <View style={styles.statsContainer}>
        <IncomeStats
          totalIncome={incomeStats.totalIncome}
          totalTips={incomeStats.totalTips}
          totalCourseFees={incomeStats.totalCourseFees}
        />
        
        {/* Tab selector */}
        <View style={styles.tabContainer}>
          <Chip
            selected={activeTab === 'payments'}
            onPress={() => handleTabChange('payments')}
            style={styles.tabChip}
          >
            My Payments
          </Chip>
          <Chip
            selected={activeTab === 'income'}
            onPress={() => handleTabChange('income')}
            style={styles.tabChip}
          >
            My Income
          </Chip>
        </View>
        <Divider style={styles.divider} />
      </View>
    );
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
      </View>
    );
  }

  // Get the correct payment data based on active tab
  const activePayments = activeTab === 'payments' ? payments : incomeRecords;
  const emptyMessage = activeTab === 'payments' ? "No payment records" : "No income records";

  return (
    <View style={styles.container}>
      <Appbar.Header>
        <Appbar.BackAction onPress={() => navigation.goBack()} />
        <Appbar.Content title="Payment History" />
      </Appbar.Header>

      <View style={styles.contentContainer}>
        {renderHeader()}
        
        {activePayments.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>{emptyMessage}</Text>
          </View>
        ) : (
          <FlatList
            data={activePayments}
            renderItem={({ item }) => (
              <PaymentItemCard 
                payment={item as PaymentItemType} 
                onPress={handlePaymentPress}
              />
            )}
            keyExtractor={item => item.id}
            contentContainerStyle={styles.listContent}
            refreshControl={
              <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
            }
          />
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  contentContainer: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  statsContainer: {
    padding: 16,
  },
  tabContainer: {
    flexDirection: 'row',
    marginVertical: 16,
    justifyContent: 'space-around',
  },
  tabChip: {
    marginHorizontal: 4,
  },
  divider: {
    marginBottom: 8,
  },
  listContent: {
    padding: 10,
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

export default PaymentHistory; 