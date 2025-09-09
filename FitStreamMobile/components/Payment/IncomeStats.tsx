import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Card, Text, useTheme, ProgressBar } from 'react-native-paper';

interface IncomeStatsProps {
  totalIncome: number;
  totalTips: number;
  totalCourseFees: number;
}

const IncomeStats: React.FC<IncomeStatsProps> = ({
  totalIncome,
  totalTips,
  totalCourseFees
}) => {
  const theme = useTheme();
  
  // Format amount display
  const formatAmount = (amount: number) => {
    // Convert cents to dollars
    const dollars = amount / 100;
    return `$${dollars.toFixed(2)}`;
  };
  
  // Calculate percentages
  const tipPercentage = totalIncome > 0 ? totalTips / totalIncome : 0;
  const coursePercentage = totalIncome > 0 ? totalCourseFees / totalIncome : 0;
  
  return (
    <Card style={styles.card}>
      <Card.Content>
        <Text style={styles.title}>Income Statistics</Text>
        
        <View style={styles.totalContainer}>
          <Text style={styles.totalLabel}>Total Income</Text>
          <Text style={styles.totalAmount}>{formatAmount(totalIncome)}</Text>
        </View>
        
        <View style={styles.statsContainer}>
          <View style={styles.statItem}>
            <View style={styles.statHeader}>
              <Text style={styles.statLabel}>Course Income</Text>
              <Text style={[styles.statAmount, {color: theme.colors.primary}]}>
                {formatAmount(totalCourseFees)}
              </Text>
            </View>
            <ProgressBar
              progress={coursePercentage}
              color={theme.colors.primary}
              style={styles.progressBar}
            />
            <Text style={styles.percentText}>
              {Math.round(coursePercentage * 100)}% of total income
            </Text>
          </View>
          
          <View style={styles.statItem}>
            <View style={styles.statHeader}>
              <Text style={styles.statLabel}>Tip Income</Text>
              <Text style={[styles.statAmount, {color: theme.colors.secondary}]}>
                {formatAmount(totalTips)}
              </Text>
            </View>
            <ProgressBar
              progress={tipPercentage}
              color={theme.colors.secondary}
              style={styles.progressBar}
            />
            <Text style={styles.percentText}>
              {Math.round(tipPercentage * 100)}% of total income
            </Text>
          </View>
        </View>
      </Card.Content>
    </Card>
  );
};

const styles = StyleSheet.create({
  card: {
    marginBottom: 16,
    elevation: 2,
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  totalContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  totalLabel: {
    fontSize: 16,
    color: '#666',
  },
  totalAmount: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  statsContainer: {
    marginTop: 8,
  },
  statItem: {
    marginBottom: 16,
  },
  statHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  statLabel: {
    fontSize: 14,
    color: '#666',
  },
  statAmount: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  progressBar: {
    height: 8,
    borderRadius: 4,
    marginBottom: 4,
  },
  percentText: {
    fontSize: 12,
    color: '#666',
    textAlign: 'right',
  },
});

export default IncomeStats; 