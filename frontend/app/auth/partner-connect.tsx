import { View, Text, StyleSheet, TextInput, TouchableOpacity, Alert, ActivityIndicator, Animated } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'expo-router';
import { useAuthStore } from '../../store/authStore';
import { theme } from '../../constants/theme';
import { Ionicons } from '@expo/vector-icons';
import axios from 'axios';

const BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

export default function PartnerConnect() {
  const router = useRouter();
  const { user } = useAuthStore();
  const [partnerCode, setPartnerCode] = useState('');
  const [myCode, setMyCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [fetchingCode, setFetchingCode] = useState(true);
  const heartScale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    fetchMyCode();
    
    // Animate hearts
    Animated.loop(
      Animated.sequence([
        Animated.timing(heartScale, {
          toValue: 1.2,
          duration: 1000,
          useNativeDriver: true,
        }),
        Animated.timing(heartScale, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, []);

  const fetchMyCode = async () => {
    try {
      const token = await user?.getIdToken();
      const response = await axios.get(
        `${BACKEND_URL}/api/users/profile`,
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );
      setMyCode(response.data.partnerCode || '');
    } catch (error) {
      console.error('Error fetching code:', error);
    } finally {
      setFetchingCode(false);
    }
  };

  const copyCode = async () => {
    await Clipboard.setStringAsync(myCode);
    Alert.alert('Copied!', 'Your partner code has been copied');
  };

  const handleConnect = async () => {
    if (!partnerCode) {
      Alert.alert('Error', 'Please enter a partner code');
      return;
    }

    setLoading(true);
    try {
      const token = await user?.getIdToken();
      
      const response = await axios.post(
        `${BACKEND_URL}/api/partner/connect`,
        { partnerCode: partnerCode.toUpperCase() },
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );

      if (response.data.success) {
        Alert.alert(
          'Connected! ❤️',
          `You are now SoulLinked with ${response.data.partner.name}`,
          [{ text: 'Continue', onPress: () => router.replace('/(main)/chat') }]
        );
      }
    } catch (error: any) {
      Alert.alert('Error', error.response?.data?.detail || 'Failed to connect');
    } finally {
      setLoading(false);
    }
  };

  if (fetchingCode) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Animated.View style={{ transform: [{ scale: heartScale }] }}>
          <Ionicons name="heart" size={80} color={theme.colors.primary} />
        </Animated.View>
        <Text style={styles.title}>Find Your SoulLink</Text>
        <Text style={styles.subtitle}>Connect with your partner using their code</Text>
      </View>

      <View style={styles.content}>
        <View style={styles.codeSection}>
          <Text style={styles.sectionTitle}>Your Partner Code</Text>
          <View style={styles.codeContainer}>
            <Text style={styles.codeText}>{myCode}</Text>
            <TouchableOpacity onPress={copyCode} style={styles.copyButton}>
              <Ionicons name="copy-outline" size={24} color={theme.colors.primary} />
            </TouchableOpacity>
          </View>
          <Text style={styles.helperText}>Share this code with your partner</Text>
        </View>

        <View style={styles.divider}>
          <View style={styles.dividerLine} />
          <Text style={styles.dividerText}>OR</Text>
          <View style={styles.dividerLine} />
        </View>

        <View style={styles.connectSection}>
          <Text style={styles.sectionTitle}>Enter Partner's Code</Text>
          <View style={styles.inputContainer}>
            <TextInput
              style={styles.input}
              placeholder="ABC123"
              value={partnerCode}
              onChangeText={(text) => setPartnerCode(text.toUpperCase())}
              maxLength={6}
              autoCapitalize="characters"
              placeholderTextColor={theme.colors.textLight}
            />
          </View>

          <TouchableOpacity 
            style={styles.button}
            onPress={handleConnect}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color={theme.colors.white} />
            ) : (
              <>
                <Ionicons name="link" size={24} color={theme.colors.white} />
                <Text style={styles.buttonText}>Connect</Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      </View>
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
    alignItems: 'center',
    paddingTop: theme.spacing.xxl * 2,
    paddingBottom: theme.spacing.xl,
  },
  title: {
    ...theme.typography.h1,
    color: theme.colors.text,
    marginTop: theme.spacing.md,
  },
  subtitle: {
    ...theme.typography.body,
    color: theme.colors.textLight,
    marginTop: theme.spacing.sm,
    textAlign: 'center',
    paddingHorizontal: theme.spacing.lg,
  },
  content: {
    flex: 1,
    paddingHorizontal: theme.spacing.lg,
  },
  codeSection: {
    alignItems: 'center',
    marginBottom: theme.spacing.xl,
  },
  sectionTitle: {
    ...theme.typography.h3,
    color: theme.colors.text,
    marginBottom: theme.spacing.md,
  },
  codeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.white,
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.md,
    borderRadius: theme.borderRadius.md,
    borderWidth: 2,
    borderColor: theme.colors.primary,
    shadowColor: theme.colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  codeText: {
    fontSize: 32,
    fontWeight: '700',
    color: theme.colors.primary,
    letterSpacing: 4,
  },
  copyButton: {
    marginLeft: theme.spacing.md,
    padding: theme.spacing.sm,
  },
  helperText: {
    ...theme.typography.caption,
    color: theme.colors.textLight,
    marginTop: theme.spacing.sm,
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: theme.spacing.xl,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: theme.colors.border,
  },
  dividerText: {
    ...theme.typography.body,
    color: theme.colors.textLight,
    marginHorizontal: theme.spacing.md,
  },
  connectSection: {
    alignItems: 'center',
  },
  inputContainer: {
    width: '100%',
    backgroundColor: theme.colors.white,
    borderRadius: theme.borderRadius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    marginBottom: theme.spacing.lg,
  },
  input: {
    paddingVertical: theme.spacing.md,
    paddingHorizontal: theme.spacing.lg,
    fontSize: 24,
    fontWeight: '600',
    color: theme.colors.text,
    textAlign: 'center',
    letterSpacing: 4,
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.primary,
    paddingVertical: 16,
    paddingHorizontal: 48,
    borderRadius: theme.borderRadius.full,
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
    marginLeft: theme.spacing.sm,
  },
});
