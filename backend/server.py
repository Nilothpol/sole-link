from fastapi import FastAPI, APIRouter, HTTPException, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel
from typing import Optional, List
import random
import string
from datetime import datetime
import firebase_admin
from firebase_admin import credentials, auth as firebase_auth, firestore, storage

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# Initialize Firebase Admin
cred = credentials.Certificate(ROOT_DIR / 'firebase_service.json')
firebase_app = firebase_admin.initialize_app(cred, {
    'storageBucket': 'soul-link8-12.appspot.com'
})
firestore_client = firestore.client()
storage_bucket = storage.bucket()

# MongoDB connection (for supplementary data)
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

app = FastAPI()
api_router = APIRouter(prefix="/api")
security = HTTPBearer()

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# ============ MODELS ============

class UserProfile(BaseModel):
    name: str
    loveQuote: Optional[str] = None
    photoURL: Optional[str] = None
    instagram: Optional[str] = None
    spotify: Optional[str] = None
    twitter: Optional[str] = None

class PartnerCodeRequest(BaseModel):
    partnerCode: str

class MessageCreate(BaseModel):
    message: str
    type: str = "text"  # text, voice, sticker, image
    mediaURL: Optional[str] = None

class MemoryCreate(BaseModel):
    title: str
    description: Optional[str] = None
    mediaURLs: List[str]
    date: str
    tags: Optional[List[str]] = []

# ============ AUTHENTICATION MIDDLEWARE ============

async def verify_firebase_token(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        decoded_token = firebase_auth.verify_id_token(credentials.credentials)
        return decoded_token
    except Exception as e:
        logger.error(f"Auth error: {str(e)}")
        raise HTTPException(status_code=401, detail="Invalid authentication token")

# ============ HELPER FUNCTIONS ============

def generate_partner_code():
    """Generate a unique 6-character partner code"""
    return ''.join(random.choices(string.ascii_uppercase + string.digits, k=6))

# ============ API ROUTES ============

@api_router.get("/")
async def root():
    return {"message": "SoulLink API - Where hearts connect ❤️"}

# USER PROFILE ROUTES

@api_router.post("/users/profile")
async def create_or_update_profile(
    profile: UserProfile,
    user = Depends(verify_firebase_token)
):
    """Create or update user profile"""
    try:
        uid = user['uid']
        user_ref = firestore_client.collection('users').document(uid)
        
        # Check if user exists
        user_doc = user_ref.get()
        
        profile_data = {
            'name': profile.name,
            'loveQuote': profile.loveQuote,
            'photoURL': profile.photoURL,
            'socialLinks': {
                'instagram': profile.instagram,
                'spotify': profile.spotify,
                'twitter': profile.twitter
            },
            'updatedAt': firestore.SERVER_TIMESTAMP
        }
        
        if not user_doc.exists:
            # New user - generate partner code
            profile_data['partnerCode'] = generate_partner_code()
            profile_data['partnerId'] = None
            profile_data['status'] = 'single'
            profile_data['relationshipStartDate'] = None
            profile_data['createdAt'] = firestore.SERVER_TIMESTAMP
            profile_data['email'] = user.get('email', '')
            profile_data['uid'] = uid
        
        user_ref.set(profile_data, merge=True)
        
        # Return updated profile
        updated_doc = user_ref.get()
        return updated_doc.to_dict()
        
    except Exception as e:
        logger.error(f"Profile update error: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.get("/users/profile")
async def get_profile(user = Depends(verify_firebase_token)):
    """Get user profile"""
    try:
        uid = user['uid']
        user_ref = firestore_client.collection('users').document(uid)
        user_doc = user_ref.get()
        
        if not user_doc.exists:
            raise HTTPException(status_code=404, detail="Profile not found")
        
        return user_doc.to_dict()
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Get profile error: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.get("/users/partner")
async def get_partner_profile(user = Depends(verify_firebase_token)):
    """Get partner's profile"""
    try:
        uid = user['uid']
        user_ref = firestore_client.collection('users').document(uid)
        user_doc = user_ref.get()
        
        if not user_doc.exists:
            raise HTTPException(status_code=404, detail="User not found")
        
        user_data = user_doc.to_dict()
        partner_id = user_data.get('partnerId')
        
        if not partner_id:
            return None
        
        partner_ref = firestore_client.collection('users').document(partner_id)
        partner_doc = partner_ref.get()
        
        if not partner_doc.exists:
            return None
        
        return partner_doc.to_dict()
    except Exception as e:
        logger.error(f"Get partner error: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

# PARTNER CONNECTION ROUTES

@api_router.post("/partner/connect")
async def connect_with_partner(
    request: PartnerCodeRequest,
    user = Depends(verify_firebase_token)
):
    """Connect with a partner using their code"""
    try:
        uid = user['uid']
        partner_code = request.partnerCode.upper()
        
        # Find user with this partner code
        users_ref = firestore_client.collection('users')
        query = users_ref.where('partnerCode', '==', partner_code).limit(1)
        results = query.get()
        
        if not results:
            raise HTTPException(status_code=404, detail="Partner code not found")
        
        partner_doc = results[0]
        partner_data = partner_doc.to_dict()
        partner_id = partner_data['uid']
        
        if partner_id == uid:
            raise HTTPException(status_code=400, detail="You cannot connect with yourself")
        
        if partner_data.get('partnerId'):
            raise HTTPException(status_code=400, detail="This user is already connected")
        
        # Create relationship
        relationship_id = f"{min(uid, partner_id)}_{max(uid, partner_id)}"
        relationship_ref = firestore_client.collection('relationships').document(relationship_id)
        
        relationship_data = {
            'relationshipId': relationship_id,
            'user1Id': uid,
            'user2Id': partner_id,
            'startDate': firestore.SERVER_TIMESTAMP,
            'status': 'active',
            'createdAt': firestore.SERVER_TIMESTAMP
        }
        
        relationship_ref.set(relationship_data)
        
        # Update both users
        user_ref = firestore_client.collection('users').document(uid)
        partner_ref = firestore_client.collection('users').document(partner_id)
        
        user_ref.update({
            'partnerId': partner_id,
            'relationshipId': relationship_id,
            'status': 'connected',
            'relationshipStartDate': firestore.SERVER_TIMESTAMP
        })
        
        partner_ref.update({
            'partnerId': uid,
            'relationshipId': relationship_id,
            'status': 'connected',
            'relationshipStartDate': firestore.SERVER_TIMESTAMP
        })
        
        return {
            "success": True,
            "message": "Successfully connected!",
            "relationshipId": relationship_id,
            "partner": partner_data
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Connection error: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

# CHAT ROUTES

@api_router.post("/chat/messages")
async def send_message(
    message_data: MessageCreate,
    user = Depends(verify_firebase_token)
):
    """Send a message to partner"""
    try:
        uid = user['uid']
        
        # Get user's relationship ID
        user_ref = firestore_client.collection('users').document(uid)
        user_doc = user_ref.get()
        
        if not user_doc.exists:
            raise HTTPException(status_code=404, detail="User not found")
        
        user_data = user_doc.to_dict()
        relationship_id = user_data.get('relationshipId')
        
        if not relationship_id:
            raise HTTPException(status_code=400, detail="You are not connected with anyone")
        
        # Create message
        message_ref = firestore_client.collection('messages').document()
        message = {
            'messageId': message_ref.id,
            'relationshipId': relationship_id,
            'senderId': uid,
            'message': message_data.message,
            'type': message_data.type,
            'mediaURL': message_data.mediaURL,
            'timestamp': firestore.SERVER_TIMESTAMP,
            'read': False
        }
        
        message_ref.set(message)
        
        return {"success": True, "messageId": message_ref.id}
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Send message error: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.get("/chat/messages")
async def get_messages(user = Depends(verify_firebase_token)):
    """Get all messages for the relationship"""
    try:
        uid = user['uid']
        
        # Get relationship ID
        user_ref = firestore_client.collection('users').document(uid)
        user_doc = user_ref.get()
        
        if not user_doc.exists:
            raise HTTPException(status_code=404, detail="User not found")
        
        user_data = user_doc.to_dict()
        relationship_id = user_data.get('relationshipId')
        
        if not relationship_id:
            return []
        
        # Get messages
        messages_ref = firestore_client.collection('messages')
        query = messages_ref.where('relationshipId', '==', relationship_id).order_by('timestamp').limit(100)
        messages = query.get()
        
        return [msg.to_dict() for msg in messages]
        
    except Exception as e:
        logger.error(f"Get messages error: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

# MEMORIES ROUTES

@api_router.post("/memories")
async def create_memory(
    memory: MemoryCreate,
    user = Depends(verify_firebase_token)
):
    """Create a new memory"""
    try:
        uid = user['uid']
        
        # Get relationship ID
        user_ref = firestore_client.collection('users').document(uid)
        user_doc = user_ref.get()
        
        if not user_doc.exists:
            raise HTTPException(status_code=404, detail="User not found")
        
        user_data = user_doc.to_dict()
        relationship_id = user_data.get('relationshipId')
        
        if not relationship_id:
            raise HTTPException(status_code=400, detail="You are not connected with anyone")
        
        # Create memory
        memory_ref = firestore_client.collection('memories').document()
        memory_data = {
            'memoryId': memory_ref.id,
            'relationshipId': relationship_id,
            'title': memory.title,
            'description': memory.description,
            'mediaURLs': memory.mediaURLs,
            'date': memory.date,
            'tags': memory.tags or [],
            'isLocked': False,
            'createdBy': uid,
            'createdAt': firestore.SERVER_TIMESTAMP
        }
        
        memory_ref.set(memory_data)
        
        return {"success": True, "memoryId": memory_ref.id}
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Create memory error: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.get("/memories")
async def get_memories(user = Depends(verify_firebase_token)):
    """Get all memories for the relationship"""
    try:
        uid = user['uid']
        
        # Get relationship ID
        user_ref = firestore_client.collection('users').document(uid)
        user_doc = user_ref.get()
        
        if not user_doc.exists:
            raise HTTPException(status_code=404, detail="User not found")
        
        user_data = user_doc.to_dict()
        relationship_id = user_data.get('relationshipId')
        
        if not relationship_id:
            return []
        
        # Get memories
        memories_ref = firestore_client.collection('memories')
        query = memories_ref.where('relationshipId', '==', relationship_id).order_by('date', direction=firestore.Query.DESCENDING)
        memories = query.get()
        
        return [memory.to_dict() for memory in memories]
        
    except Exception as e:
        logger.error(f"Get memories error: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

# BREAKUP ROUTE

@api_router.post("/partner/breakup")
async def breakup(user = Depends(verify_firebase_token)):
    """End the relationship"""
    try:
        uid = user['uid']
        
        # Get user data
        user_ref = firestore_client.collection('users').document(uid)
        user_doc = user_ref.get()
        
        if not user_doc.exists:
            raise HTTPException(status_code=404, detail="User not found")
        
        user_data = user_doc.to_dict()
        partner_id = user_data.get('partnerId')
        relationship_id = user_data.get('relationshipId')
        
        if not partner_id or not relationship_id:
            raise HTTPException(status_code=400, detail="You are not in a relationship")
        
        # Update relationship status
        relationship_ref = firestore_client.collection('relationships').document(relationship_id)
        relationship_ref.update({
            'status': 'broken',
            'endDate': firestore.SERVER_TIMESTAMP
        })
        
        # Update both users
        user_ref.update({
            'partnerId': None,
            'relationshipId': None,
            'status': 'single',
            'relationshipStartDate': None
        })
        
        partner_ref = firestore_client.collection('users').document(partner_id)
        partner_ref.update({
            'partnerId': None,
            'relationshipId': None,
            'status': 'single',
            'relationshipStartDate': None
        })
        
        return {"success": True, "message": "Relationship ended"}
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Breakup error: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

# Include router
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
