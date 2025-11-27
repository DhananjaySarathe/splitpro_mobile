import React, { useState, useEffect } from 'react';
import {
  View,
  ScrollView,
  StyleSheet,
  RefreshControl,
  Alert,
} from 'react-native';
import {
  Text,
  Card,
  Button,
  useTheme,
  ActivityIndicator,
  DataTable,
  Divider,
} from 'react-native-paper';
import { supabase } from '../config/supabase';
import { useSplitSpace } from '../contexts/SplitSpaceContext';
import { Expense, Flatmate, Balance, Settlement } from '../types';
import { calculateBalances, calculateSettlements } from '../utils/calculations';
import { formatCurrency, formatDate } from '../utils/formatters';
import * as Clipboard from 'expo-clipboard';
import DateTimePicker from '@react-native-community/datetimepicker';
import { MaterialCommunityIcons } from '@expo/vector-icons';

export default function ReportsScreen() {
  const { selectedSplitSpace, splitSpaces, loading: contextLoading } = useSplitSpace();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [flatmates, setFlatmates] = useState<Flatmate[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [balances, setBalances] = useState<Balance[]>([]);
  const [settlements, setSettlements] = useState<Settlement[]>([]);
  const [dateRange, setDateRange] = useState({
    from: new Date(new Date().getFullYear(), new Date().getMonth(), 1),
    to: new Date(),
  });
  const [showFromPicker, setShowFromPicker] = useState(false);
  const [showToPicker, setShowToPicker] = useState(false);
  const [copiedSettlement, setCopiedSettlement] = useState(false);
  const [copiedExpenses, setCopiedExpenses] = useState(false);
  const theme = useTheme();

  useEffect(() => {
    if (contextLoading) return;
    if (splitSpaces.length === 0) {
      fetchDataWithoutSplitSpace();
    } else if (selectedSplitSpace) {
      fetchData();
    } else {
      setLoading(false);
    }
  }, [dateRange, selectedSplitSpace, splitSpaces.length, contextLoading]);

  useEffect(() => {
    if (flatmates.length > 0 && expenses.length > 0) {
      const calculatedBalances = calculateBalances(flatmates, expenses);
      setBalances(calculatedBalances);
      const calculatedSettlements = calculateSettlements(calculatedBalances);
      setSettlements(calculatedSettlements);
    }
  }, [flatmates, expenses]);

  const fetchDataWithoutSplitSpace = async () => {
    setLoading(true);
    try {
      const { data: flatmatesData, error: flatmatesError } = await supabase
        .from('flatmates')
        .select('id, name, email')
        .order('name');

      if (flatmatesError) throw flatmatesError;

      const { data: expensesData, error: expensesError } = await supabase
        .from('expenses')
        .select(
          `
          *,
          expense_splits (
            flatmate_id
          )
        `
        )
        .gte('date', dateRange.from.toISOString().split('T')[0])
        .lte('date', dateRange.to.toISOString().split('T')[0])
        .order('date', { ascending: false });

      if (expensesError) throw expensesError;

      setFlatmates(flatmatesData || []);
      setExpenses(expensesData || []);
    } catch (error: any) {
      console.error('Error fetching data:', error);
      Alert.alert('Error', `Failed to fetch data: ${error.message || 'Unknown error'}`);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const fetchData = async () => {
    if (!selectedSplitSpace) return;
    setLoading(true);
    try {
      const flatmatesQuery = supabase
        .from('flatmates')
        .select('id, name, email')
        .order('name');

      const { data: flatmatesData, error: flatmatesError } = await flatmatesQuery.or(
        `split_space_id.eq.${selectedSplitSpace.id},split_space_id.is.null`
      );

      if (flatmatesError) {
        if (flatmatesError.message?.includes('column') || flatmatesError.code === '42703') {
          const { data, error } = await supabase
            .from('flatmates')
            .select('id, name, email')
            .order('name');
          if (error) throw error;
          setFlatmates(data || []);
        } else {
          throw flatmatesError;
        }
      } else {
        setFlatmates(flatmatesData || []);
      }

      const expensesQuery = supabase
        .from('expenses')
        .select(
          `
          *,
          expense_splits (
            flatmate_id
          )
        `
        )
        .gte('date', dateRange.from.toISOString().split('T')[0])
        .lte('date', dateRange.to.toISOString().split('T')[0])
        .order('date', { ascending: false });

      const { data: expensesData, error: expensesError } = await expensesQuery.or(
        `split_space_id.eq.${selectedSplitSpace.id},split_space_id.is.null`
      );

      if (expensesError) {
        if (expensesError.message?.includes('column') || expensesError.code === '42703') {
          const { data, error } = await supabase
            .from('expenses')
            .select(
              `
              *,
              expense_splits (
                flatmate_id
              )
            `
            )
            .gte('date', dateRange.from.toISOString().split('T')[0])
            .lte('date', dateRange.to.toISOString().split('T')[0])
            .order('date', { ascending: false });
          if (error) throw error;
          setExpenses(data || []);
        } else {
          throw expensesError;
        }
      } else {
        setExpenses(expensesData || []);
      }
    } catch (error: any) {
      console.error('Error fetching data:', error);
      Alert.alert('Error', `Failed to fetch data: ${error.message || 'Unknown error'}`);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    if (splitSpaces.length === 0) {
      fetchDataWithoutSplitSpace();
    } else if (selectedSplitSpace) {
      fetchData();
    }
  };

  const copySettlementSummary = async () => {
    if (settlements.length === 0) {
      Alert.alert('Error', 'No settlements to copy');
      return;
    }

    let text = `SETTLEMENT SUMMARY\n`;
    text += `Period: ${formatDate(dateRange.from)} - ${formatDate(dateRange.to)}\n\n`;

    if (selectedSplitSpace) {
      text += `SplitSpace: ${selectedSplitSpace.name}\n\n`;
    }

    text += `Settlements:\n`;
    text += `${'='.repeat(50)}\n`;

    settlements.forEach((settlement, index) => {
      text += `${index + 1}. ${settlement.from} owes ${settlement.to}: ${formatCurrency(settlement.amount)}\n`;
    });

    text += `\n${'='.repeat(50)}\n`;
    text += `Total Settlements: ${settlements.length} transaction${settlements.length !== 1 ? 's' : ''}\n`;

    try {
      await Clipboard.setStringAsync(text);
      setCopiedSettlement(true);
      Alert.alert('Success', 'Settlement summary copied to clipboard!');
      setTimeout(() => setCopiedSettlement(false), 2000);
    } catch (error) {
      console.error('Failed to copy:', error);
      Alert.alert('Error', 'Failed to copy to clipboard');
    }
  };

  const copyAllExpenses = async () => {
    if (expenses.length === 0) {
      Alert.alert('Error', 'No expenses to copy');
      return;
    }

    const expensesByUser = new Map<string, { name: string; expenses: Expense[] }>();

    flatmates.forEach((flatmate) => {
      expensesByUser.set(flatmate.id, {
        name: flatmate.name,
        expenses: expenses.filter((exp) => exp.paid_by === flatmate.id),
      });
    });

    let text = `ALL EXPENSES - USER WISE\n`;
    text += `Period: ${formatDate(dateRange.from)} - ${formatDate(dateRange.to)}\n\n`;

    if (selectedSplitSpace) {
      text += `SplitSpace: ${selectedSplitSpace.name}\n\n`;
    }

    expensesByUser.forEach((userData) => {
      if (userData.expenses.length === 0) return;

      text += `${'='.repeat(50)}\n`;
      text += `${userData.name.toUpperCase()}\n`;
      text += `${'='.repeat(50)}\n\n`;

      let userTotal = 0;
      userData.expenses.forEach((expense) => {
        const splitAmount = expense.amount / expense.expense_splits.length;
        const splitWith = expense.expense_splits
          .map((split) => {
            const flatmate = flatmates.find((f) => f.id === split.flatmate_id);
            return flatmate?.name || 'Unknown';
          })
          .join(', ');

        text += `• ${expense.title}\n`;
        text += `  Date: ${formatDate(expense.date)}\n`;
        text += `  Amount: ${formatCurrency(expense.amount)}\n`;
        text += `  Split with: ${splitWith}\n`;
        text += `  Per person: ${formatCurrency(splitAmount)}\n`;
        text += `\n`;

        userTotal += expense.amount;
      });

      text += `Total paid by ${userData.name}: ${formatCurrency(userTotal)}\n\n`;
    });

    text += `${'='.repeat(50)}\n`;
    text += `Grand Total: ${formatCurrency(expenses.reduce((sum, exp) => sum + exp.amount, 0))}\n`;
    text += `Total Expenses: ${expenses.length}\n`;

    try {
      await Clipboard.setStringAsync(text);
      setCopiedExpenses(true);
      Alert.alert('Success', 'All expenses copied to clipboard!');
      setTimeout(() => setCopiedExpenses(false), 2000);
    } catch (error) {
      console.error('Failed to copy:', error);
      Alert.alert('Error', 'Failed to copy to clipboard');
    }
  };

  if (loading) {
    return (
      <View style={[styles.centerContainer, { backgroundColor: theme.colors.background }]}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <ScrollView
        style={styles.scrollView}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        <View style={styles.header}>
          <Text variant="headlineMedium" style={styles.title}>
            Reports
          </Text>
          {selectedSplitSpace && (
            <Text variant="bodySmall" style={[styles.subtitle, { color: theme.colors.onSurfaceVariant }]}>
              SplitSpace: {selectedSplitSpace.name}
            </Text>
          )}
        </View>

        <Card style={styles.card}>
          <Card.Content>
            <Text variant="titleMedium" style={styles.cardTitle}>
              Select Date Range
            </Text>
            <View style={styles.dateContainer}>
              <Button
                mode="outlined"
                onPress={() => setShowFromPicker(true)}
                icon="calendar"
                style={styles.dateButton}
              >
                From: {formatDate(dateRange.from)}
              </Button>
              <Button
                mode="outlined"
                onPress={() => setShowToPicker(true)}
                icon="calendar"
                style={styles.dateButton}
              >
                To: {formatDate(dateRange.to)}
              </Button>
            </View>
            <View style={styles.copyButtons}>
              <Button
                mode="outlined"
                onPress={copySettlementSummary}
                disabled={settlements.length === 0}
                icon={copiedSettlement ? 'check' : 'content-copy'}
                style={styles.copyButton}
              >
                {copiedSettlement ? 'Copied!' : 'Copy Summary'}
              </Button>
              <Button
                mode="outlined"
                onPress={copyAllExpenses}
                disabled={expenses.length === 0}
                icon={copiedExpenses ? 'check' : 'content-copy'}
                style={styles.copyButton}
              >
                {copiedExpenses ? 'Copied!' : 'Copy Expenses'}
              </Button>
            </View>
          </Card.Content>
        </Card>

        {balances.length > 0 && (
          <Card style={styles.card}>
            <Card.Content>
              <Text variant="titleMedium" style={styles.cardTitle}>
                Balance Summary
              </Text>
              <DataTable>
                <DataTable.Header>
                  <DataTable.Title>Name</DataTable.Title>
                  <DataTable.Title numeric>Paid</DataTable.Title>
                  <DataTable.Title numeric>Owed</DataTable.Title>
                  <DataTable.Title numeric>Balance</DataTable.Title>
                </DataTable.Header>
                {balances.map((balance) => (
                  <DataTable.Row key={balance.id}>
                    <DataTable.Cell>{balance.name}</DataTable.Cell>
                    <DataTable.Cell numeric>{formatCurrency(balance.totalPaid)}</DataTable.Cell>
                    <DataTable.Cell numeric>{formatCurrency(balance.totalOwed)}</DataTable.Cell>
                    <DataTable.Cell
                      numeric
                      textStyle={{
                        color:
                          balance.balance > 0
                            ? theme.colors.error
                            : balance.balance < 0
                            ? theme.colors.primary
                            : theme.colors.onSurface,
                        fontWeight: 'bold',
                      }}
                    >
                      {balance.balance >= 0 ? '+' : ''}
                      {formatCurrency(balance.balance)}
                    </DataTable.Cell>
                  </DataTable.Row>
                ))}
              </DataTable>
            </Card.Content>
          </Card>
        )}

        {settlements.length > 0 && (
          <Card style={styles.card}>
            <Card.Content>
              <Text variant="titleMedium" style={styles.cardTitle}>
                Settlements
              </Text>
              {settlements.map((settlement, index) => (
                <Card key={index} style={styles.settlementCard}>
                  <Card.Content>
                    <View style={styles.settlementRow}>
                      <View style={styles.settlementInfo}>
                        <Text variant="titleSmall">
                          {settlement.from} → {settlement.to}
                        </Text>
                        <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
                          Amount: {formatCurrency(settlement.amount)}
                        </Text>
                      </View>
                      <View style={styles.settlementNumber}>
                        <Text variant="headlineSmall" style={{ color: theme.colors.primary }}>
                          {index + 1}
                        </Text>
                      </View>
                    </View>
                  </Card.Content>
                </Card>
              ))}
              <Divider style={styles.divider} />
              <View style={styles.summary}>
                <Text variant="titleSmall" style={{ color: theme.colors.primary }}>
                  Settlement Complete! {settlements.length} transaction{settlements.length !== 1 ? 's' : ''}
                </Text>
                <Text variant="bodyMedium">
                  Total: {formatCurrency(settlements.reduce((sum, s) => sum + s.amount, 0))}
                </Text>
              </View>
            </Card.Content>
          </Card>
        )}

        {settlements.length === 0 && balances.length > 0 && (
          <Card style={styles.card}>
            <Card.Content style={styles.allSettledContent}>
              <MaterialCommunityIcons
                name="check-circle"
                size={64}
                color={theme.colors.primary}
              />
              <Text variant="titleLarge" style={[styles.allSettledText, { color: theme.colors.primary }]}>
                All Settled Up! 🎉
              </Text>
              <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant }}>
                No money needs to be transferred between flatmates.
              </Text>
            </Card.Content>
          </Card>
        )}
      </ScrollView>

      {showFromPicker && (
        <DateTimePicker
          value={dateRange.from}
          mode="date"
          display="default"
          onChange={(event, selectedDate) => {
            setShowFromPicker(false);
            if (selectedDate) {
              setDateRange((prev) => ({ ...prev, from: selectedDate }));
            }
          }}
        />
      )}

      {showToPicker && (
        <DateTimePicker
          value={dateRange.to}
          mode="date"
          display="default"
          onChange={(event, selectedDate) => {
            setShowToPicker(false);
            if (selectedDate) {
              setDateRange((prev) => ({ ...prev, to: selectedDate }));
            }
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollView: {
    flex: 1,
  },
  header: {
    padding: 16,
  },
  title: {
    fontWeight: 'bold',
  },
  subtitle: {
    marginTop: 4,
  },
  card: {
    margin: 16,
    marginTop: 0,
    elevation: 2,
  },
  cardTitle: {
    fontWeight: 'bold',
    marginBottom: 16,
  },
  dateContainer: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },
  dateButton: {
    flex: 1,
  },
  copyButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  copyButton: {
    flex: 1,
  },
  settlementCard: {
    marginBottom: 8,
    backgroundColor: '#f0f9ff',
  },
  settlementRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  settlementInfo: {
    flex: 1,
  },
  settlementNumber: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#3b82f6',
    justifyContent: 'center',
    alignItems: 'center',
  },
  divider: {
    marginVertical: 16,
  },
  summary: {
    alignItems: 'center',
  },
  allSettledContent: {
    alignItems: 'center',
    padding: 32,
  },
  allSettledText: {
    marginTop: 16,
    fontWeight: 'bold',
  },
});

