import { View, Text, StyleSheet, TouchableOpacity, Animated, Image } from 'react-native';
import { useRouter } from 'expo-router';
import { useEffect, useRef } from 'react';
import { useAuthStore } from '../store/authStore';
import { theme } from '../constants/theme';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';

export default function Index() {
  const router = useRouter();
  const { user, userProfile } = useAuthStore();
  const heartScale = useRef(new Animated.Value(0.8)).current;

  useEffect(() => {
    // Heart animation
    Animated.loop(
      Animated.sequence([
        Animated.timing(heartScale, {
          toValue: 1.2,
          duration: 1500,
          useNativeDriver: true,
        }),
        Animated.timing(heartScale, {
          toValue: 0.8,
          duration: 1500,
          useNativeDriver: true,
        }),
      ])
    ).start();

    // Check user status and navigate accordingly
    if (user) {
      if (userProfile) {
        if (userProfile.partnerId) {
          router.replace('/(main)/chat');
        } else {
          router.replace('/auth/partner-connect');
        }
      } else {
        router.replace('/auth/setup-profile');
      }
    }
  }, [user, userProfile]);

  return (
    <View style={styles.container}>
      <View style={styles.content}>
        <Animated.View style={[styles.heartContainer, { transform: [{ scale: heartScale }] }]}>
          <Ionicons name="heart" size={100} color={theme.colors.primary} />
        </Animated.View>

        <Text style={styles.title}>SoulLink</Text>
        <Text style={styles.subtitle}>Where Hearts Connect Forever</Text>

        <TouchableOpacity 
          style={styles.button}
          onPress={() => router.push('/auth/login')}
        >
          <Text style={styles.buttonText}>Get Started</Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.tagline}>Private • Emotional • Secure</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFF5F9',
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: theme.spacing.lg,
  },
  heartContainer: {
    marginBottom: theme.spacing.xl,
  },
  title: {
    ...theme.typography.h1,
    fontSize: 42,
    color: theme.colors.primary,
    marginBottom: theme.spacing.sm,
  },
  subtitle: {
    ...theme.typography.body,
    color: theme.colors.textLight,
    marginBottom: theme.spacing.xxl,
    textAlign: 'center',
  },
  button: {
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
  },
  tagline: {
    ...theme.typography.caption,
    textAlign: 'center',
    color: theme.colors.textLight,
    paddingBottom: theme.spacing.xl,
  },
});
