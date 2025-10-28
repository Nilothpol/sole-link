import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Image, Alert } from 'react-native';
import { useAuthStore } from '../../store/authStore';
import { theme } from '../../constants/theme';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { signOut } from 'firebase/auth';
import { auth } from '../../lib/firebase';
import { differenceInDays } from 'date-fns';

export default function Profile() {
  const router = useRouter();
  const { userProfile, partnerProfile } = useAuthStore();

  const daysTogether = userProfile?.relationshipStartDate
    ? differenceInDays(new Date(), new Date(userProfile.relationshipStartDate._seconds * 1000))
    : 0;

  const handleLogout = async () => {
    Alert.alert(
      'Logout',
      'Are you sure you want to logout?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Logout',
          style: 'destructive',
          onPress: async () => {
            await signOut(auth);
            useAuthStore.getState().logout();
            router.replace('/');
          },
        },
      ]
    );
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Profile</Text>
      </View>

      {/* Relationship Card */}
      {partnerProfile && (
        <View style={styles.relationshipCard}>
          <View style={styles.hearts}>
            <View style={styles.profileCircle}>
              {userProfile?.photoURL ? (
                <Image source={{ uri: userProfile.photoURL }} style={styles.profileImage} />
              ) : (
                <Ionicons name="person" size={40} color={theme.colors.white} />
              )}
            </View>
            <View style={styles.heartIcon}>
              <Ionicons name="heart" size={32} color={theme.colors.primary} />
            </View>
            <View style={styles.profileCircle}>
              {partnerProfile?.photoURL ? (
                <Image source={{ uri: partnerProfile.photoURL }} style={styles.profileImage} />
              ) : (
                <Ionicons name="person" size={40} color={theme.colors.white} />
              )}
            </View>
          </View>
          <Text style={styles.coupleNames}>
            {userProfile?.name} & {partnerProfile?.name}
          </Text>
          <Text style={styles.daysCount}>
            <Ionicons name="heart" size={16} color={theme.colors.primary} />
            {' '}Together for {daysTogether} days
          </Text>
        </View>
      )}

      {/* User Info */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Your Info</Text>
        
        <View style={styles.infoCard}>
          <View style={styles.infoRow}>
            <Ionicons name="person-outline" size={20} color={theme.colors.primary} />
            <Text style={styles.infoLabel}>Name</Text>
            <Text style={styles.infoValue}>{userProfile?.name}</Text>
          </View>

          {userProfile?.loveQuote && (
            <View style={styles.infoRow}>
              <Ionicons name="heart-outline" size={20} color={theme.colors.primary} />
              <Text style={styles.infoLabel}>Love Quote</Text>
              <Text style={styles.infoValue}>{userProfile.loveQuote}</Text>
            </View>
          )}

          <View style={styles.infoRow}>
            <Ionicons name="key-outline" size={20} color={theme.colors.primary} />
            <Text style={styles.infoLabel}>Partner Code</Text>
            <Text style={styles.infoValue}>{userProfile?.partnerCode}</Text>
          </View>
        </View>
      </View>

      {/* Social Links */}
      {(userProfile?.socialLinks?.instagram || userProfile?.socialLinks?.spotify || userProfile?.socialLinks?.twitter) && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Social Links</Text>
          <View style={styles.infoCard}>
            {userProfile.socialLinks.instagram && (
              <View style={styles.infoRow}>
                <Ionicons name="logo-instagram" size={20} color={theme.colors.primary} />
                <Text style={styles.infoLabel}>Instagram</Text>
                <Text style={styles.infoValue}>@{userProfile.socialLinks.instagram}</Text>
              </View>
            )}
            {userProfile.socialLinks.spotify && (
              <View style={styles.infoRow}>
                <Ionicons name="musical-notes" size={20} color={theme.colors.primary} />
                <Text style={styles.infoLabel}>Spotify</Text>
                <Text style={styles.infoValue}>{userProfile.socialLinks.spotify}</Text>
              </View>
            )}
            {userProfile.socialLinks.twitter && (
              <View style={styles.infoRow}>
                <Ionicons name="logo-twitter" size={20} color={theme.colors.primary} />
                <Text style={styles.infoLabel}>Twitter</Text>
                <Text style={styles.infoValue}>@{userProfile.socialLinks.twitter}</Text>
              </View>
            )}
          </View>
        </View>
      )}

      {/* Actions */}
      <View style={styles.section}>
        <TouchableOpacity style={styles.actionButton} onPress={handleLogout}>
          <Ionicons name="log-out-outline" size={24} color={theme.colors.error} />
          <Text style={[styles.actionText, { color: theme.colors.error }]}>Logout</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  header: {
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
  relationshipCard: {
    backgroundColor: theme.colors.white,
    margin: theme.spacing.md,
    padding: theme.spacing.xl,
    borderRadius: theme.borderRadius.lg,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  hearts: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: theme.spacing.md,
  },
  profileCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: theme.colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: theme.colors.white,
  },
  profileImage: {
    width: 80,
    height: 80,
    borderRadius: 40,
  },
  heartIcon: {
    marginHorizontal: theme.spacing.md,
  },
  coupleNames: {
    ...theme.typography.h2,
    color: theme.colors.text,
    marginBottom: theme.spacing.xs,
    textAlign: 'center',
  },
  daysCount: {
    ...theme.typography.body,
    color: theme.colors.primary,
    fontWeight: '600',
  },
  section: {
    paddingHorizontal: theme.spacing.md,
    marginBottom: theme.spacing.lg,
  },
  sectionTitle: {
    ...theme.typography.h3,
    color: theme.colors.text,
    marginBottom: theme.spacing.sm,
  },
  infoCard: {
    backgroundColor: theme.colors.white,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: theme.spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  infoLabel: {
    ...theme.typography.body,
    color: theme.colors.textLight,
    marginLeft: theme.spacing.sm,
    flex: 1,
  },
  infoValue: {
    ...theme.typography.body,
    color: theme.colors.text,
    fontWeight: '600',
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.white,
    padding: theme.spacing.md,
    borderRadius: theme.borderRadius.md,
  },
  actionText: {
    ...theme.typography.body,
    fontWeight: '600',
    marginLeft: theme.spacing.sm,
  },
});
