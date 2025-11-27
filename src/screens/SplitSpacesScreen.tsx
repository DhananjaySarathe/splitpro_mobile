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
} from 'react-native-paper';
import { supabase } from '../config/supabase';
import { useSplitSpace } from '../contexts/SplitSpaceContext';
import { SplitSpace } from '../types';
import { MaterialCommunityIcons } from '@expo/vector-icons';

export default function SplitSpacesScreen() {
  const { splitSpaces, refreshSplitSpaces, setSelectedSplitSpace, selectedSplitSpace } = useSplitSpace();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingSpace, setEditingSpace] = useState<SplitSpace | null>(null);
  const [name, setName] = useState('');
  const [submitLoading, setSubmitLoading] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState<string | null>(null);
  const theme = useTheme();

  useEffect(() => {
    fetchSpaces();
  }, []);

  const fetchSpaces = async () => {
    setLoading(true);
    try {
      await refreshSplitSpaces();
    } catch (error: any) {
      console.error('Error fetching split spaces:', error);
      Alert.alert('Error', 'Failed to fetch split spaces');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    fetchSpaces();
  };

  const handleSubmit = async () => {
    if (!name.trim()) {
      Alert.alert('Error', 'Name is required');
      return;
    }

    setSubmitLoading(true);
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error('User not found');

      if (editingSpace) {
        const { error } = await supabase
          .from('split_spaces')
          .update({ name: name.trim() })
          .eq('id', editingSpace.id);
        if (error) throw error;
        Alert.alert('Success', 'SplitSpace updated successfully');
      } else {
        const { error } = await supabase
          .from('split_spaces')
          .insert({
            name: name.trim(),
            created_by: user.id,
          });
        if (error) throw error;
        Alert.alert('Success', 'SplitSpace created successfully');
      }

      setDialogOpen(false);
      setName('');
      setEditingSpace(null);
      await refreshSplitSpaces();
    } catch (error: any) {
      Alert.alert('Error', error.message);
    } finally {
      setSubmitLoading(false);
    }
  };

  const handleEdit = (space: SplitSpace) => {
    setEditingSpace(space);
    setName(space.name);
    setDialogOpen(true);
  };

  const handleDelete = (space: SplitSpace) => {
    Alert.alert(
      'Delete SplitSpace',
      `Are you sure you want to delete "${space.name}"? This action cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            setDeleteLoading(space.id);
            try {
              const { error } = await supabase
                .from('split_spaces')
                .delete()
                .eq('id', space.id);
              if (error) throw error;
              Alert.alert('Success', 'SplitSpace deleted');
              await refreshSplitSpaces();
            } catch (error: any) {
              Alert.alert('Error', error.message);
            } finally {
              setDeleteLoading(null);
            }
          },
        },
      ]
    );
  };

  const handleSelect = (space: SplitSpace) => {
    setSelectedSplitSpace(space);
    Alert.alert('Success', `Switched to "${space.name}"`);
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
            SplitSpaces
          </Text>
          <Text variant="bodyMedium" style={[styles.subtitle, { color: theme.colors.onSurfaceVariant }]}>
            Manage your expense groups
          </Text>
        </View>

        {splitSpaces.length === 0 ? (
          <Card style={styles.emptyCard}>
            <Card.Content style={styles.emptyContent}>
              <MaterialCommunityIcons
                name="folder-plus-outline"
                size={64}
                color={theme.colors.disabled}
              />
              <Text variant="titleMedium" style={styles.emptyText}>
                No SplitSpaces yet
              </Text>
              <Text variant="bodyMedium" style={[styles.emptySubtext, { color: theme.colors.onSurfaceVariant }]}>
                Create your first SplitSpace to organize expenses
              </Text>
            </Card.Content>
          </Card>
        ) : (
          <View style={styles.list}>
            {splitSpaces.map((space) => (
              <Card
                key={space.id}
                style={[
                  styles.spaceCard,
                  selectedSplitSpace?.id === space.id && {
                    backgroundColor: theme.colors.primaryContainer,
                    borderColor: theme.colors.primary,
                    borderWidth: 2,
                  },
                ]}
              >
                <Card.Content>
                  <View style={styles.spaceHeader}>
                    <View style={styles.spaceInfo}>
                      <MaterialCommunityIcons
                        name="folder"
                        size={40}
                        color={theme.colors.primary}
                      />
                      <View style={styles.spaceDetails}>
                        <Text variant="titleMedium">{space.name}</Text>
                        {selectedSplitSpace?.id === space.id && (
                          <Text variant="bodySmall" style={{ color: theme.colors.primary }}>
                            Currently Active
                          </Text>
                        )}
                      </View>
                    </View>
                    <View style={styles.actions}>
                      {selectedSplitSpace?.id !== space.id && (
                        <IconButton
                          icon="check-circle"
                          size={20}
                          onPress={() => handleSelect(space)}
                        />
                      )}
                      <IconButton
                        icon="pencil"
                        size={20}
                        onPress={() => handleEdit(space)}
                      />
                      {deleteLoading === space.id ? (
                        <ActivityIndicator size="small" />
                      ) : (
                        <IconButton
                          icon="delete"
                          size={20}
                          onPress={() => handleDelete(space)}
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
          setEditingSpace(null);
          setName('');
          setDialogOpen(true);
        }}
      />

      <Portal>
        <Dialog
          visible={dialogOpen}
          onDismiss={() => setDialogOpen(false)}
          style={styles.dialog}
        >
          <Dialog.Title>{editingSpace ? 'Edit SplitSpace' : 'Create SplitSpace'}</Dialog.Title>
          <Dialog.Content>
            <TextInput
              label="Name *"
              value={name}
              onChangeText={setName}
              mode="outlined"
              style={styles.input}
              placeholder="e.g., Home, Office, Trip"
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
              {editingSpace ? 'Update' : 'Create'}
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
  spaceCard: {
    marginBottom: 12,
    elevation: 2,
  },
  spaceHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  spaceInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  spaceDetails: {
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

