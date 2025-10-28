import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Image, ActivityIndicator, Alert, RefreshControl } from 'react-native';
import { useState, useEffect } from 'react';
import { useAuthStore } from '../../store/authStore';
import { theme } from '../../constants/theme';
import { Ionicons } from '@expo/vector-icons';
import axios from 'axios';
import * as ImagePicker from 'expo-image-picker';
import { format } from 'date-fns';

const BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

interface Memory {
  memoryId: string;
  title: string;
  description?: string;
  mediaURLs: string[];
  date: string;
  tags: string[];
  createdBy: string;
}

export default function Memories() {
  const { user } = useAuthStore();
  const [memories, setMemories] = useState<Memory[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    fetchMemories();
  }, []);

  const fetchMemories = async () => {
    try {
      const token = await user?.getIdToken();
      const response = await axios.get(
        `${BACKEND_URL}/api/memories`,
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );
      setMemories(response.data);
    } catch (error) {
      console.error('Error fetching memories:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleAddMemory = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission needed', 'Please grant camera roll permissions');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      quality: 0.5,
      base64: true,
    });

    if (!result.canceled && result.assets[0].base64) {
      const photoBase64 = `data:image/jpeg;base64,${result.assets[0].base64}`;
      
      Alert.prompt(
        'Add Memory',
        'Give this memory a title',
        async (title) => {
          if (title) {
            try {
              const token = await user?.getIdToken();
              await axios.post(
                `${BACKEND_URL}/api/memories`,
                {
                  title,
                  description: '',
                  mediaURLs: [photoBase64],
                  date: new Date().toISOString(),
                  tags: [],
                },
                {
                  headers: { Authorization: `Bearer ${token}` }
                }
              );
              
              Alert.alert('Success', 'Memory added!');
              fetchMemories();
            } catch (error) {
              Alert.alert('Error', 'Failed to add memory');
            }
          }
        },
        'plain-text',
        '',
        'default'
      );
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    fetchMemories();
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Our Memories</Text>
        <TouchableOpacity style={styles.addButton} onPress={handleAddMemory}>
          <Ionicons name="add" size={28} color={theme.colors.white} />
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {memories.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Ionicons name="images-outline" size={64} color={theme.colors.textLight} />
            <Text style={styles.emptyText}>No memories yet</Text>
            <Text style={styles.emptySubtext}>Tap + to create your first memory</Text>
          </View>
        ) : (
          <View style={styles.grid}>
            {memories.map((memory) => (
              <View key={memory.memoryId} style={styles.memoryCard}>
                <Image 
                  source={{ uri: memory.mediaURLs[0] }} 
                  style={styles.memoryImage}
                />
                <View style={styles.memoryInfo}>
                  <Text style={styles.memoryTitle} numberOfLines={2}>{memory.title}</Text>
                  <Text style={styles.memoryDate}>
                    {format(new Date(memory.date), 'MMM dd, yyyy')}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: theme.colors.background,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 50,
    paddingBottom: 16,
    paddingHorizontal: theme.spacing.md,
    backgroundColor: theme.colors.white,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  title: {
    ...theme.typography.h2,
    color: theme.colors.text,
  },
  addButton: {
    backgroundColor: theme.colors.primary,
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollContent: {
    flexGrow: 1,
    padding: theme.spacing.md,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 100,
  },
  emptyText: {
    ...theme.typography.h3,
    color: theme.colors.text,
    marginTop: theme.spacing.md,
  },
  emptySubtext: {
    ...theme.typography.body,
    color: theme.colors.textLight,
    marginTop: theme.spacing.xs,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  memoryCard: {
    width: '48%',
    marginBottom: theme.spacing.md,
    backgroundColor: theme.colors.white,
    borderRadius: theme.borderRadius.md,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  memoryImage: {
    width: '100%',
    height: 150,
    backgroundColor: theme.colors.border,
  },
  memoryInfo: {
    padding: theme.spacing.sm,
  },
  memoryTitle: {
    ...theme.typography.body,
    fontWeight: '600',
    color: theme.colors.text,
    marginBottom: 4,
  },
  memoryDate: {
    ...theme.typography.caption,
    color: theme.colors.textLight,
  },
});
