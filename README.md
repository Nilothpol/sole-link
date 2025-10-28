# SoulLink - Couple Chat App

**Where Hearts Connect Forever** ❤️

SoulLink is a beautiful, secure, and emotional mobile app designed exclusively for couples. Built with React Native (Expo), FastAPI, and Firebase.

## Features

### Core Features (MVP)
- ✅ **Firebase Authentication** - Secure OAuth login (Google, Apple, Facebook)
- ✅ **Partner Connection System** - Unique partner codes to link couples
- ✅ **Real-time Chat** - Instant messaging with your partner
- ✅ **Memories Gallery** - Store and cherish shared moments
- ✅ **Personal Profiles** - View each other's profiles and social links
- ✅ **Relationship Tracking** - Days together counter
- ✅ **Beautiful UI** - Romantic pastel pink & blue gradient design

### Tech Stack

**Frontend:**
- React Native with Expo (Expo Router for navigation)
- Firebase JS SDK (Auth, Firestore, Storage)
- Zustand for state management
- Axios for API calls
- Date-fns for date formatting

**Backend:**
- FastAPI (Python) - running on port 8001
- Firebase Admin SDK
- MongoDB (supplementary data)
- Firebase Firestore (real-time data)
- Firebase Storage (media storage)

**Frontend:**
- React Native app - running on port 3000

## API Endpoints

### Authentication
- All endpoints require Firebase ID token in Authorization header
- Format: `Authorization: Bearer <firebase_id_token>`

### Endpoints
- `GET /api/` - API status
- `POST /api/users/profile` - Create/update user profile
- `GET /api/users/profile` - Get current user profile
- `GET /api/users/partner` - Get partner's profile
- `POST /api/partner/connect` - Connect with partner using code
- `POST /api/partner/breakup` - End relationship
- `GET /api/chat/messages` - Get all messages
- `POST /api/chat/messages` - Send new message
- `GET /api/memories` - Get all memories
- `POST /api/memories` - Create new memory

## App Flow

1. **Onboarding** → User signs up → Creates profile → Generates partner code
2. **Partner Connection** → Enter partner's code → Get connected
3. **Main App** → Chat, Memories, Profile tabs

Built with ❤️ for couples everywhere
