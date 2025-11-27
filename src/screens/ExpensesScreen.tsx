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
  TextInput,
  Dialog,
  Portal,
  ActivityIndicator,
  FAB,
  IconButton,
  useTheme,
  Chip,
} from 'react-native-paper';
import { supabase } from '../config/supabase';
import { useSplitSpace } from '../contexts/SplitSpaceContext';
import { Expense, Flatmate } from '../types';
import { formatCurrency, formatDate } from '../utils/formatters';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';

export default function ExpensesScreen() {
  const { selectedSplitSpace, splitSpaces, loading: contextLoading } = useSplitSpace();
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [flatmates, setFlatmates] = useState<Flatmate[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [formData, setFormData] = useState({
    title: '',
    amount: '',
    date: new Date(),
    paidBy: '',
    splitBetween: [] as string[],
  });
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState<string | null>(null);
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
  }, [selectedSplitSpace, splitSpaces.length, contextLoading]);

  const fetchDataWithoutSplitSpace = async () => {
    setLoading(true);
    try {
      const [flatmatesRes, expensesRes] = await Promise.all([
        supabase.from('flatmates').select('id, name').order('name'),
        supabase
          .from('expenses')
          .select(
            `
            *,
            flatmates!expenses_paid_by_fkey (name),
            expense_splits (flatmate_id)
          `
          )
          .order('date', { ascending: false }),
      ]);

      if (flatmatesRes.error) throw flatmatesRes.error;
      if (expensesRes.error) throw expensesRes.error;

      setFlatmates(flatmatesRes.data || []);
      setExpenses(expensesRes.data || []);
    } catch (error: any) {
      console.error('Error fetching data:', error);
      Alert.alert('Error', 'Error fetching data');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const fetchData = async () => {
    if (!selectedSplitSpace) return;
    setLoading(true);
    try {
      let flatmatesRes, expensesRes;

      if (selectedSplitSpace) {
        try {
          [flatmatesRes, expensesRes] = await Promise.all([
            supabase
              .from('flatmates')
              .select('id, name')
              .or(`split_space_id.eq.${selectedSplitSpace.id},split_space_id.is.null`)
              .order('name'),
            supabase
              .from('expenses')
              .select(
                `
                *,
                flatmates!expenses_paid_by_fkey (name),
                expense_splits (flatmate_id)
              `
              )
              .or(`split_space_id.eq.${selectedSplitSpace.id},split_space_id.is.null`)
              .order('date', { ascending: false }),
          ]);
        } catch (queryError: any) {
          [flatmatesRes, expensesRes] = await Promise.all([
            supabase.from('flatmates').select('id, name').order('name'),
            supabase
              .from('expenses')
              .select(
                `
                *,
                flatmates!expenses_paid_by_fkey (name),
                expense_splits (flatmate_id)
              `
              )
              .order('date', { ascending: false }),
          ]);
        }
      } else {
        [flatmatesRes, expensesRes] = await Promise.all([
          supabase.from('flatmates').select('id, name').order('name'),
          supabase
            .from('expenses')
            .select(
              `
              *,
              flatmates!expenses_paid_by_fkey (name),
              expense_splits (flatmate_id)
            `
            )
            .order('date', { ascending: false }),
        ]);
      }

      if (flatmatesRes.error) throw flatmatesRes.error;
      if (expensesRes.error) throw expensesRes.error;

      setFlatmates(flatmatesRes.data || []);
      setExpenses(expensesRes.data || []);
    } catch (error: any) {
      console.error('Error fetching data:', error);
      Alert.alert('Error', error.message || 'Unknown error');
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

  const handleSubmit = async () => {
    if (!formData.title.trim() || !formData.amount || !formData.paidBy || formData.splitBetween.length === 0) {
      Alert.alert('Error', 'Please fill in all required fields');
      return;
    }

    setSubmitLoading(true);
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error('User not found');

      const expenseData: any = {
        title: formData.title,
        amount: parseFloat(formData.amount),
        date: formData.date.toISOString().split('T')[0],
        paid_by: formData.paidBy,
        created_by: user.id,
      };

      if (selectedSplitSpace) {
        expenseData.split_space_id = selectedSplitSpace.id;
      }

      if (editingExpense) {
        const { error: expenseError } = await supabase
          .from('expenses')
          .update(expenseData)
          .eq('id', editingExpense.id);
        if (expenseError) throw expenseError;

        // Delete old splits
        await supabase.from('expense_splits').delete().eq('expense_id', editingExpense.id);

        // Create new splits
        const splits = formData.splitBetween.map((flatmateId) => ({
          expense_id: editingExpense.id,
          flatmate_id: flatmateId,
        }));
        const { error: splitsError } = await supabase.from('expense_splits').insert(splits);
        if (splitsError) throw splitsError;

        Alert.alert('Success', 'Expense updated successfully');
      } else {
        const { data: expenseData, error: expenseError } = await supabase
          .from('expenses')
          .insert(expenseData)
          .select()
          .single();
        if (expenseError) throw expenseError;

        // Create splits
        const splits = formData.splitBetween.map((flatmateId) => ({
          expense_id: expenseData.id,
          flatmate_id: flatmateId,
        }));
        const { error: splitsError } = await supabase.from('expense_splits').insert(splits);
        if (splitsError) throw splitsError;

        Alert.alert('Success', 'Expense added successfully');
      }

      setDialogOpen(false);
      setFormData({
        title: '',
        amount: '',
        date: new Date(),
        paidBy: '',
        splitBetween: [],
      });
      setEditingExpense(null);
      fetchData();
    } catch (error: any) {
      Alert.alert('Error', error.message);
    } finally {
      setSubmitLoading(false);
    }
  };

  const handleEdit = (expense: Expense) => {
    setEditingExpense(expense);
    setFormData({
      title: expense.title,
      amount: expense.amount.toString(),
      date: new Date(expense.date),
      paidBy: expense.paid_by,
      splitBetween: expense.expense_splits.map((s) => s.flatmate_id),
    });
    setDialogOpen(true);
  };

  const handleDelete = (id: string) => {
    Alert.alert('Delete Expense', 'Are you sure you want to delete this expense?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          setDeleteLoading(id);
          try {
            const { error } = await supabase.from('expenses').delete().eq('id', id);
            if (error) throw error;
            Alert.alert('Success', 'Expense deleted');
            fetchData();
          } catch (error: any) {
            Alert.alert('Error', error.message);
          } finally {
            setDeleteLoading(null);
          }
        },
      },
    ]);
  };

  const toggleSplitBetween = (flatmateId: string) => {
    setFormData((prev) => ({
      ...prev,
      splitBetween: prev.splitBetween.includes(flatmateId)
        ? prev.splitBetween.filter((id) => id !== flatmateId)
        : [...prev.splitBetween, flatmateId],
    }));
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
            Expenses
          </Text>
          {selectedSplitSpace && (
            <Text variant="bodySmall" style={[styles.subtitle, { color: theme.colors.onSurfaceVariant }]}>
              SplitSpace: {selectedSplitSpace.name}
            </Text>
          )}
        </View>

        {expenses.length === 0 ? (
          <Card style={styles.emptyCard}>
            <Card.Content style={styles.emptyContent}>
              <MaterialCommunityIcons
                name="receipt-outline"
                size={64}
                color={theme.colors.disabled}
              />
              <Text variant="titleMedium" style={styles.emptyText}>
                No expenses yet
              </Text>
              <Text variant="bodyMedium" style={[styles.emptySubtext, { color: theme.colors.onSurfaceVariant }]}>
                Add your first expense to get started
              </Text>
            </Card.Content>
          </Card>
        ) : (
          <View style={styles.list}>
            {expenses.map((expense) => {
              const paidBy = flatmates.find((f) => f.id === expense.paid_by);
              const splitAmount = expense.amount / expense.expense_splits.length;
              const splitWith = expense.expense_splits
                .map((s) => flatmates.find((f) => f.id === s.flatmate_id)?.name)
                .filter(Boolean)
                .join(', ');

              return (
                <Card key={expense.id} style={styles.expenseCard}>
                  <Card.Content>
                    <View style={styles.expenseHeader}>
                      <View style={styles.expenseInfo}>
                        <Text variant="titleMedium">{expense.title}</Text>
                        <Text variant="headlineSmall" style={{ color: theme.colors.primary }}>
                          {formatCurrency(expense.amount)}
                        </Text>
                        <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
                          Paid by: {paidBy?.name || 'Unknown'}
                        </Text>
                        <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
                          Date: {formatDate(expense.date)}
                        </Text>
                        <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
                          Split: {splitWith} (₹{splitAmount.toFixed(2)} each)
                        </Text>
                      </View>
                      <View style={styles.actions}>
                        <IconButton
                          icon="pencil"
                          size={20}
                          onPress={() => handleEdit(expense)}
                        />
                        {deleteLoading === expense.id ? (
                          <ActivityIndicator size="small" />
                        ) : (
                          <IconButton
                            icon="delete"
                            size={20}
                            onPress={() => handleDelete(expense.id)}
                          />
                        )}
                      </View>
                    </View>
                  </Card.Content>
                </Card>
              );
            })}
          </View>
        )}
      </ScrollView>

      <FAB
        icon="plus"
        style={[styles.fab, { backgroundColor: theme.colors.primary }]}
        onPress={() => {
          setEditingExpense(null);
          setFormData({
            title: '',
            amount: '',
            date: new Date(),
            paidBy: '',
            splitBetween: [],
          });
          setDialogOpen(true);
        }}
      />

      <Portal>
        <Dialog
          visible={dialogOpen}
          onDismiss={() => setDialogOpen(false)}
          style={styles.dialog}
        >
          <Dialog.Title>{editingExpense ? 'Edit Expense' : 'Add Expense'}</Dialog.Title>
          <Dialog.ScrollArea>
            <View style={styles.dialogContent}>
              <TextInput
                label="Title *"
                value={formData.title}
                onChangeText={(text) => setFormData({ ...formData, title: text })}
                mode="outlined"
                style={styles.input}
              />
              <TextInput
                label="Amount *"
                value={formData.amount}
                onChangeText={(text) => setFormData({ ...formData, amount: text })}
                mode="outlined"
                keyboardType="decimal-pad"
                style={styles.input}
              />
              <Button
                mode="outlined"
                onPress={() => setShowDatePicker(true)}
                style={styles.input}
                icon="calendar"
              >
                {formatDate(formData.date)}
              </Button>
              <View style={styles.input}>
                <Text variant="bodyMedium" style={styles.label}>
                  Paid by: *
                </Text>
                <View style={styles.chipContainer}>
                  {flatmates.map((flatmate) => (
                    <Chip
                      key={flatmate.id}
                      selected={formData.paidBy === flatmate.id}
                      onPress={() => setFormData({ ...formData, paidBy: flatmate.id })}
                      style={styles.chip}
                    >
                      {flatmate.name}
                    </Chip>
                  ))}
                </View>
              </View>
              <Text variant="bodyMedium" style={styles.label}>
                Split between: *
              </Text>
              <View style={styles.chipContainer}>
                {flatmates.map((flatmate) => (
                  <Chip
                    key={flatmate.id}
                    selected={formData.splitBetween.includes(flatmate.id)}
                    onPress={() => toggleSplitBetween(flatmate.id)}
                    style={styles.chip}
                  >
                    {flatmate.name}
                  </Chip>
                ))}
              </View>
            </View>
          </Dialog.ScrollArea>
          <Dialog.Actions>
            <Button onPress={() => setDialogOpen(false)}>Cancel</Button>
            <Button
              onPress={handleSubmit}
              loading={submitLoading}
              disabled={submitLoading}
              mode="contained"
            >
              {editingExpense ? 'Update' : 'Add'}
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>

      {showDatePicker && (
        <DateTimePicker
          value={formData.date}
          mode="date"
          display="default"
          onChange={(event, selectedDate) => {
            setShowDatePicker(false);
            if (selectedDate) {
              setFormData({ ...formData, date: selectedDate });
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
  list: {
    padding: 16,
    paddingTop: 0,
  },
  expenseCard: {
    marginBottom: 12,
    elevation: 2,
  },
  expenseHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  expenseInfo: {
    flex: 1,
  },
  actions: {
    flexDirection: 'row',
  },
  emptyCard: {
    margin: 16,
  },
  emptyContent: {
    alignItems: 'center',
    padding: 32,
  },
  emptyText: {
    marginTop: 16,
    fontWeight: 'bold',
  },
  emptySubtext: {
    marginTop: 8,
    textAlign: 'center',
  },
  fab: {
    position: 'absolute',
    margin: 16,
    right: 0,
    bottom: 0,
  },
  dialog: {
    borderRadius: 8,
    maxHeight: '80%',
  },
  dialogContent: {
    padding: 16,
  },
  input: {
    marginBottom: 12,
  },
  label: {
    marginTop: 8,
    marginBottom: 8,
  },
  chipContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    marginRight: 8,
    marginBottom: 8,
  },
});

