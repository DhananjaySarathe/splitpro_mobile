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
  Divider,
} from 'react-native-paper';
import { supabase } from '../config/supabase';
import { useSplitSpace } from '../contexts/SplitSpaceContext';
import { Flatmate } from '../types';
import { MaterialCommunityIcons } from '@expo/vector-icons';

export default function DashboardScreen() {
  const { selectedSplitSpace } = useSplitSpace();
  const [flatmates, setFlatmates] = useState<Flatmate[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingFlatmate, setEditingFlatmate] = useState<Flatmate | null>(null);
  const [formData, setFormData] = useState({ name: '', email: '', phone: '' });
  const [submitLoading, setSubmitLoading] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState<string | null>(null);
  const theme = useTheme();

  useEffect(() => {
    fetchFlatmates();
  }, [selectedSplitSpace]);

  const fetchFlatmates = async () => {
    try {
      let query = supabase
        .from('flatmates')
        .select('*')
        .order('created_at', { ascending: true });

      if (selectedSplitSpace) {
        try {
          const { data, error } = await query.or(
            `split_space_id.eq.${selectedSplitSpace.id},split_space_id.is.null`
          );
          if (error) throw error;
          setFlatmates(data || []);
        } catch (filterError: any) {
          if (
            filterError.message?.includes('column') ||
            filterError.code === '42703'
          ) {
            const { data, error } = await supabase
              .from('flatmates')
              .select('*')
              .order('created_at', { ascending: true });
            if (error) throw error;
            setFlatmates(data || []);
          } else {
            throw filterError;
          }
        }
      } else {
        const { data, error } = await query;
        if (error) throw error;
        setFlatmates(data || []);
      }
    } catch (error: any) {
      console.error('Error fetching flatmates:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    fetchFlatmates();
  };

  const handleSubmit = async () => {
    if (!formData.name.trim()) {
      Alert.alert('Error', 'Name is required');
      return;
    }

    setSubmitLoading(true);
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error('User not found');

      const flatmateData: any = {
        name: formData.name,
        email: formData.email || null,
        phone: formData.phone || null,
        created_by: user.id,
      };

      if (selectedSplitSpace) {
        flatmateData.split_space_id = selectedSplitSpace.id;
      }

      if (editingFlatmate) {
        const { error } = await supabase
          .from('flatmates')
          .update({
            name: formData.name,
            email: formData.email || null,
            phone: formData.phone || null,
          })
          .eq('id', editingFlatmate.id);
        if (error) throw error;
        Alert.alert('Success', 'Flatmate updated successfully');
      } else {
        const { error } = await supabase.from('flatmates').insert(flatmateData);
        if (error) throw error;
        Alert.alert('Success', 'Flatmate added successfully');
      }

      setDialogOpen(false);
      setFormData({ name: '', email: '', phone: '' });
      setEditingFlatmate(null);
      fetchFlatmates();
    } catch (error: any) {
      Alert.alert('Error', error.message);
    } finally {
      setSubmitLoading(false);
    }
  };

  const handleEdit = (flatmate: Flatmate) => {
    setEditingFlatmate(flatmate);
    setFormData({
      name: flatmate.name,
      email: flatmate.email || '',
      phone: flatmate.phone || '',
    });
    setDialogOpen(true);
  };

  const handleDelete = (id: string) => {
    Alert.alert('Delete Flatmate', 'Are you sure you want to delete this flatmate?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          setDeleteLoading(id);
          try {
            const { error } = await supabase.from('flatmates').delete().eq('id', id);
            if (error) throw error;
            Alert.alert('Success', 'Flatmate deleted');
            fetchFlatmates();
          } catch (error: any) {
            Alert.alert('Error', error.message);
          } finally {
            setDeleteLoading(null);
          }
        },
      },
    ]);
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
            Dashboard
          </Text>
          {selectedSplitSpace && (
            <Text variant="bodySmall" style={[styles.subtitle, { color: theme.colors.onSurfaceVariant }]}>
              SplitSpace: {selectedSplitSpace.name}
            </Text>
          )}
        </View>

        {flatmates.length === 0 ? (
          <Card style={styles.emptyCard}>
            <Card.Content style={styles.emptyContent}>
              <MaterialCommunityIcons
                name="account-plus-outline"
                size={64}
                color={theme.colors.disabled}
              />
              <Text variant="titleMedium" style={styles.emptyText}>
                No flatmates yet
              </Text>
              <Text variant="bodyMedium" style={[styles.emptySubtext, { color: theme.colors.onSurfaceVariant }]}>
                Add your first flatmate to get started
              </Text>
            </Card.Content>
          </Card>
        ) : (
          <View style={styles.list}>
            {flatmates.map((flatmate) => (
              <Card key={flatmate.id} style={styles.flatmateCard}>
                <Card.Content>
                  <View style={styles.flatmateHeader}>
                    <View style={styles.flatmateInfo}>
                      <MaterialCommunityIcons
                        name="account-circle"
                        size={40}
                        color={theme.colors.primary}
                      />
                      <View style={styles.flatmateDetails}>
                        <Text variant="titleMedium">{flatmate.name}</Text>
                        {flatmate.email && (
                          <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
                            {flatmate.email}
                          </Text>
                        )}
                        {flatmate.phone && (
                          <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
                            {flatmate.phone}
                          </Text>
                        )}
                      </View>
                    </View>
                    <View style={styles.actions}>
                      <IconButton
                        icon="pencil"
                        size={20}
                        onPress={() => handleEdit(flatmate)}
                      />
                      {deleteLoading === flatmate.id ? (
                        <ActivityIndicator size="small" />
                      ) : (
                        <IconButton
                          icon="delete"
                          size={20}
                          onPress={() => handleDelete(flatmate.id)}
                        />
                      )}
                    </View>
                  </View>
                </Card.Content>
              </Card>
            ))}
          </View>
        )}
      </ScrollView>

      <FAB
        icon="plus"
        style={[styles.fab, { backgroundColor: theme.colors.primary }]}
        onPress={() => {
          setEditingFlatmate(null);
          setFormData({ name: '', email: '', phone: '' });
          setDialogOpen(true);
        }}
      />

      <Portal>
        <Dialog
          visible={dialogOpen}
          onDismiss={() => setDialogOpen(false)}
          style={styles.dialog}
        >
          <Dialog.Title>{editingFlatmate ? 'Edit Flatmate' : 'Add Flatmate'}</Dialog.Title>
          <Dialog.Content>
            <TextInput
              label="Name *"
              value={formData.name}
              onChangeText={(text) => setFormData({ ...formData, name: text })}
              mode="outlined"
              style={styles.input}
            />
            <TextInput
              label="Email"
              value={formData.email}
              onChangeText={(text) => setFormData({ ...formData, email: text })}
              mode="outlined"
              keyboardType="email-address"
              autoCapitalize="none"
              style={styles.input}
            />
            <TextInput
              label="Phone"
              value={formData.phone}
              onChangeText={(text) => setFormData({ ...formData, phone: text })}
              mode="outlined"
              keyboardType="phone-pad"
              style={styles.input}
            />
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setDialogOpen(false)}>Cancel</Button>
            <Button
              onPress={handleSubmit}
              loading={submitLoading}
              disabled={submitLoading}
              mode="contained"
            >
              {editingFlatmate ? 'Update' : 'Add'}
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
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
  flatmateCard: {
    marginBottom: 12,
    elevation: 2,
  },
  flatmateHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  flatmateInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  flatmateDetails: {
    marginLeft: 12,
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
  },
  input: {
    marginBottom: 12,
  },
});

