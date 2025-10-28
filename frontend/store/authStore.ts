import { create } from 'zustand';
import { User } from 'firebase/auth';

interface UserProfile {
  uid: string;
  email: string;
  name: string;
  photoURL?: string;
  loveQuote?: string;
  partnerCode?: string;
  partnerId?: string;
  status: 'single' | 'connected' | 'deactivated';
  relationshipStartDate?: any;
  socialLinks?: {
    instagram?: string;
    spotify?: string;
    twitter?: string;
  };
}

interface AuthState {
  user: User | null;
  userProfile: UserProfile | null;
  partnerProfile: UserProfile | null;
  loading: boolean;
  setUser: (user: User | null) => void;
  setUserProfile: (profile: UserProfile | null) => void;
  setPartnerProfile: (profile: UserProfile | null) => void;
  setLoading: (loading: boolean) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  userProfile: null,
  partnerProfile: null,
  loading: true,
  setUser: (user) => set({ user }),
  setUserProfile: (userProfile) => set({ userProfile }),
  setPartnerProfile: (partnerProfile) => set({ partnerProfile }),
  setLoading: (loading) => set({ loading }),
  logout: () => set({ user: null, userProfile: null, partnerProfile: null }),
}));
