import { View, Text, StyleSheet, TextInput, TouchableOpacity, Alert, ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, Image } from 'react-native';
import { useState } from 'react';
import { useRouter } from 'expo-router';
import { useAuthStore } from '../../store/authStore';
import { theme } from '../../constants/theme';
import { Ionicons } from '@expo/vector-icons';
import axios from 'axios';
import * as ImagePicker from 'expo-image-picker';

const BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

export default function SetupProfile() {
  const router = useRouter();
  const { user } = useAuthStore();
  const [name, setName] = useState('');
  const [loveQuote, setLoveQuote] = useState('');
  const [photo, setPhoto] = useState<string | null>(null);
  const [instagram, setInstagram] = useState('');
  const [spotify, setSpotify] = useState('');
  const [twitter, setTwitter] = useState('');
  const [loading, setLoading] = useState(false);

  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission needed', 'Please grant camera roll permissions');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.5,
      base64: true,
    });

    if (!result.canceled && result.assets[0].base64) {
      setPhoto(`data:image/jpeg;base64,${result.assets[0].base64}`);
    }
  };

  const handleSubmit = async () => {
    if (!name) {
      Alert.alert('Error', 'Please enter your name');
      return;
    }

    setLoading(true);
    try {
      const token = await user?.getIdToken();
      
      await axios.post(
        `${BACKEND_URL}/api/users/profile`,
        {
          name,
          loveQuote,
          photoURL: photo,
          instagram,
          spotify,
          twitter,
        },
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );

      router.replace('/auth/partner-connect');
    } catch (error: any) {
      Alert.alert('Error', error.response?.data?.detail || 'Failed to create profile');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView 
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <Text style={styles.title}>Create Your Profile</Text>
        <Text style={styles.subtitle}>Let your partner know you better</Text>

        <TouchableOpacity style={styles.photoContainer} onPress={pickImage}>
          {photo ? (
            <Image source={{ uri: photo }} style={styles.photo} />
          ) : (
            <View style={styles.photoPlaceholder}>
              <Ionicons name="camera" size={40} color={theme.colors.textLight} />
              <Text style={styles.photoText}>Add Photo</Text>
            </View>
          )}
        </TouchableOpacity>

        <View style={styles.form}>
          <View style={styles.inputContainer}>
            <Ionicons name="person-outline" size={20} color={theme.colors.textLight} style={styles.icon} />
            <TextInput
              style={styles.input}
              placeholder="Your Name *"
              value={name}
              onChangeText={setName}
              placeholderTextColor={theme.colors.textLight}
            />
          </View>

          <View style={styles.inputContainer}>
            <Ionicons name="heart-outline" size={20} color={theme.colors.textLight} style={styles.icon} />
            <TextInput
              style={styles.input}
              placeholder="Love Quote (Optional)"
              value={loveQuote}
              onChangeText={setLoveQuote}
              placeholderTextColor={theme.colors.textLight}
              multiline
            />
          </View>

          <Text style={styles.sectionTitle}>Social Links (Optional)</Text>

          <View style={styles.inputContainer}>
            <Ionicons name="logo-instagram" size={20} color={theme.colors.textLight} style={styles.icon} />
            <TextInput
              style={styles.input}
              placeholder="Instagram Username"
              value={instagram}
              onChangeText={setInstagram}
              placeholderTextColor={theme.colors.textLight}
            />
          </View>

          <View style={styles.inputContainer}>
            <Ionicons name="musical-notes-outline" size={20} color={theme.colors.textLight} style={styles.icon} />
            <TextInput
              style={styles.input}
              placeholder="Spotify"
              value={spotify}
              onChangeText={setSpotify}
              placeholderTextColor={theme.colors.textLight}
            />
          </View>

          <View style={styles.inputContainer}>
            <Ionicons name="logo-twitter" size={20} color={theme.colors.textLight} style={styles.icon} />
            <TextInput
              style={styles.input}
              placeholder="Twitter Handle"
              value={twitter}
              onChangeText={setTwitter}
              placeholderTextColor={theme.colors.textLight}
            />
          </View>

          <TouchableOpacity 
            style={styles.button}
            onPress={handleSubmit}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color={theme.colors.white} />
            ) : (
              <Text style={styles.buttonText}>Continue</Text>
            )}
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.xxl,
  },
  title: {
    ...theme.typography.h1,
    color: theme.colors.text,
    marginBottom: theme.spacing.sm,
    textAlign: 'center',
  },
  subtitle: {
    ...theme.typography.body,
    color: theme.colors.textLight,
    marginBottom: theme.spacing.xl,
    textAlign: 'center',
  },
  photoContainer: {
    alignSelf: 'center',
    marginBottom: theme.spacing.xl,
  },
  photo: {
    width: 120,
    height: 120,
    borderRadius: 60,
  },
  photoPlaceholder: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: theme.colors.white,
    borderWidth: 2,
    borderColor: theme.colors.border,
    borderStyle: 'dashed',
    justifyContent: 'center',
    alignItems: 'center',
  },
  photoText: {
    ...theme.typography.caption,
    color: theme.colors.textLight,
    marginTop: theme.spacing.xs,
  },
  form: {
    width: '100%',
  },
  sectionTitle: {
    ...theme.typography.h3,
    color: theme.colors.text,
    marginTop: theme.spacing.md,
    marginBottom: theme.spacing.md,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.white,
    borderRadius: theme.borderRadius.md,
    paddingHorizontal: theme.spacing.md,
    marginBottom: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  icon: {
    marginRight: theme.spacing.sm,
  },
  input: {
    flex: 1,
    paddingVertical: theme.spacing.md,
    fontSize: 16,
    color: theme.colors.text,
  },
  button: {
    backgroundColor: theme.colors.primary,
    paddingVertical: 16,
    borderRadius: theme.borderRadius.full,
    alignItems: 'center',
    marginTop: theme.spacing.lg,
    shadowColor: theme.colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  buttonText: {
    color: theme.colors.white,
    fontSize: 18,
    fontWeight: '600',
  },
});
