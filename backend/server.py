from fastapi import FastAPI, APIRouter, HTTPException, Depends, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from fastapi.responses import JSONResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, EmailStr
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone, timedelta
import base64
import hashlib
from jose import JWTError, jwt
from passlib.context import CryptContext
import httpx

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ.get('DB_NAME', 'stylo_ai')]

# Create the main app
app = FastAPI(title="Stylo AI - Fashion Assistant")

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# =====================
# AUTH CONFIGURATION
# =====================

SECRET_KEY = os.getenv("JWT_SECRET_KEY", "stylo-ai-secret-key-change-in-production-2024")
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60 * 24 * 7  # 7 days

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
security = HTTPBearer()

# =====================
# PYDANTIC MODELS
# =====================

# Auth Models
class UserCreate(BaseModel):
    email: EmailStr
    password: str
    name: str

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserResponse(BaseModel):
    id: str
    email: str
    name: str
    created_at: str

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse

# Fashion Models
class TryOnRequest(BaseModel):
    user_image: str
    prompt: str
    occasion: Optional[str] = None
    style_preferences: Optional[str] = None

class TryOnResponse(BaseModel):
    id: str
    generated_image: str
    prompt_used: str
    created_at: str

class GarmentTryOnRequest(BaseModel):
    user_image: str
    garment_image: str
    prompt: str
    garment_type: Optional[str] = "clothing"

class ChatMessage(BaseModel):
    role: str
    content: str

class StylistChatRequest(BaseModel):
    messages: List[ChatMessage]
    user_context: Optional[str] = None
    occasion: Optional[str] = None
    weather: Optional[str] = None
    location: Optional[str] = None

class StylistChatResponse(BaseModel):
    response: str
    suggestions: Optional[List[str]] = None

class WardrobeItem(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    category: str
    image: str
    color: Optional[str] = None
    tags: Optional[List[str]] = []
    ai_analysis: Optional[Dict[str, Any]] = None
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class WardrobeItemCreate(BaseModel):
    name: str
    category: str
    image: str
    color: Optional[str] = None
    tags: Optional[List[str]] = []

class StealLookRequest(BaseModel):
    celebrity_image: str
    user_image: str
    budget: Optional[str] = None
    style_focus: Optional[str] = None

class FindSimilarRequest(BaseModel):
    image: str
    item_description: Optional[str] = None

class WardrobeStyleRequest(BaseModel):
    occasion: str
    mood: Optional[str] = "casual"
    weather: Optional[str] = "moderate"
    specific_request: Optional[str] = None

class OutfitSuggestion(BaseModel):
    outfit_name: str
    items: List[Dict[str, str]]
    styling_tips: str
    why_it_works: str
    can_try_on: bool = True

class WardrobeOutfitRequest(BaseModel):
    user_image: str
    item_ids: List[str]
    prompt: Optional[str] = None

# =====================
# AUTH UTILITIES
# =====================

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)

def get_password_hash(password: str) -> str:
    return pwd_context.hash(password)

def create_access_token(data: dict, expires_delta: Optional[timedelta] = None):
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.now(timezone.utc) + expires_delta
    else:
        expire = datetime.now(timezone.utc) + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        token = credentials.credentials
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        user_id: str = payload.get("sub")
        if user_id is None:
            raise credentials_exception
    except JWTError:
        raise credentials_exception
    
    user = await db.users.find_one({"id": user_id})
    if user is None:
        raise credentials_exception
    return user

async def get_optional_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        return await get_current_user(credentials)
    except:
        return None

# =====================
# AI UTILITIES
# =====================

async def generate_image_with_gemini(prompt: str, reference_images: List[str] = None) -> str:
    """Generate or edit images using Google Gemini"""
    from emergentintegrations.llm.chat import LlmChat, UserMessage, ImageContent
    
    api_key = os.getenv("EMERGENT_LLM_KEY")
    if not api_key:
        raise HTTPException(status_code=500, detail="API key not configured")
    
    session_id = str(uuid.uuid4())
    chat = LlmChat(
        api_key=api_key, 
        session_id=session_id, 
        system_message="You are an expert fashion stylist and virtual try-on assistant. Generate photorealistic fashion images based on the provided instructions."
    )
    chat.with_model("gemini", "gemini-2.5-flash-image-preview").with_params(modalities=["image", "text"])
    
    if reference_images and len(reference_images) > 0:
        image_contents = [ImageContent(img) for img in reference_images]
        msg = UserMessage(text=prompt, file_contents=image_contents)
    else:
        msg = UserMessage(text=prompt)
    
    try:
        text, images = await chat.send_message_multimodal_response(msg)
        
        if images and len(images) > 0:
            return images[0]['data']
        else:
            raise HTTPException(status_code=500, detail="No image generated")
    except Exception as e:
        logger.error(f"Error generating image: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Image generation failed: {str(e)}")

async def analyze_wardrobe_item(image_base64: str, user_provided_info: dict) -> dict:
    """Analyze a wardrobe item image with AI to identify details"""
    from emergentintegrations.llm.chat import LlmChat, UserMessage, ImageContent
    
    api_key = os.getenv("EMERGENT_LLM_KEY")
    if not api_key:
        return user_provided_info
    
    session_id = str(uuid.uuid4())
    chat = LlmChat(
        api_key=api_key,
        session_id=session_id,
        system_message="You are a fashion expert who analyzes clothing items. Provide accurate, detailed analysis."
    )
    chat.with_model("gemini", "gemini-2.5-flash")
    
    prompt = f"""Analyze this clothing item image carefully. The user described it as:
- Name: {user_provided_info.get('name', 'Unknown')}
- Category: {user_provided_info.get('category', 'Unknown')}
- Color: {user_provided_info.get('color', 'Not specified')}

Please provide your expert analysis in this exact JSON format:
{{
    "actual_category": "top/bottom/dress/outerwear/shoes/accessory",
    "actual_color": "primary color",
    "secondary_colors": ["list", "of", "other", "colors"],
    "style": "casual/formal/sporty/bohemian/streetwear/classic/etc",
    "material_guess": "cotton/denim/silk/leather/etc",
    "pattern": "solid/striped/floral/checkered/graphic/etc",
    "season": "summer/winter/spring/fall/all-season",
    "occasions": ["list", "of", "suitable", "occasions"],
    "pairs_well_with": ["types of items this goes well with"],
    "description": "brief description of the item"
}}

Be accurate even if it differs from user's description. Only respond with the JSON, nothing else."""

    try:
        msg = UserMessage(text=prompt, file_contents=[ImageContent(image_base64)])
        response = await chat.send_message(msg)
        
        # Try to parse JSON from response
        import json
        try:
            # Clean up response - remove markdown code blocks if present
            clean_response = response.strip()
            if clean_response.startswith("```"):
                clean_response = clean_response.split("```")[1]
                if clean_response.startswith("json"):
                    clean_response = clean_response[4:]
            clean_response = clean_response.strip()
            
            analysis = json.loads(clean_response)
            return analysis
        except:
            return {"description": response, "user_provided": user_provided_info}
    except Exception as e:
        logger.error(f"Error analyzing item: {str(e)}")
        return user_provided_info

async def generate_wardrobe_outfit_suggestions(wardrobe_items: List[dict], occasion: str, mood: str = "casual", weather: str = "moderate", specific_request: str = None) -> List[dict]:
    """Generate outfit suggestions from user's wardrobe"""
    from emergentintegrations.llm.chat import LlmChat, UserMessage
    
    api_key = os.getenv("EMERGENT_LLM_KEY")
    if not api_key:
        raise HTTPException(status_code=500, detail="API key not configured")
    
    # Build wardrobe summary
    wardrobe_summary = []
    for item in wardrobe_items:
        ai_info = item.get('ai_analysis', {})
        summary = f"- ID: {item['id']}, Name: {item['name']}, Category: {ai_info.get('actual_category', item['category'])}, "
        summary += f"Color: {ai_info.get('actual_color', item.get('color', 'unknown'))}, "
        summary += f"Style: {ai_info.get('style', 'unknown')}, "
        summary += f"Occasions: {', '.join(ai_info.get('occasions', []))}"
        if ai_info.get('pairs_well_with'):
            summary += f", Pairs with: {', '.join(ai_info.get('pairs_well_with', []))}"
        wardrobe_summary.append(summary)
    
    session_id = str(uuid.uuid4())
    chat = LlmChat(
        api_key=api_key,
        session_id=session_id,
        system_message="""You are Stylo AI, an expert personal stylist. Your job is to create perfect outfit combinations from the user's existing wardrobe. 
Be creative, suggest combinations the user might not have thought of. 
Always provide practical, wearable outfits.
If the wardrobe is limited, still provide the best possible suggestions with what's available."""
    )
    chat.with_model("gemini", "gemini-2.5-flash")
    
    prompt = f"""Based on the user's wardrobe items below, create outfit suggestions for:
- Occasion: {occasion}
- Mood/Style: {mood}
- Weather: {weather}
{f'- Specific request: {specific_request}' if specific_request else ''}

USER'S WARDROBE:
{chr(10).join(wardrobe_summary)}

Please provide 2-3 outfit combinations in this exact JSON format:
{{
    "outfits": [
        {{
            "outfit_name": "Creative name for the outfit",
            "item_ids": ["id1", "id2", "id3"],
            "items_description": [
                {{"id": "id1", "name": "Item name", "role": "How to wear it"}},
                {{"id": "id2", "name": "Item name", "role": "How to wear it"}}
            ],
            "styling_tips": "How to style this outfit, accessories to add, etc.",
            "why_it_works": "Why these pieces work together for this occasion",
            "confidence": "high/medium/low - how confident you are this outfit works"
        }}
    ],
    "missing_pieces": ["Items they might want to add to their wardrobe for better options"],
    "general_advice": "Overall styling advice for this occasion"
}}

If you cannot create a perfect outfit, still suggest the best possible combination and explain what's missing.
Only respond with the JSON, nothing else."""

    try:
        msg = UserMessage(text=prompt)
        response = await chat.send_message(msg)
        
        import json
        try:
            clean_response = response.strip()
            if clean_response.startswith("```"):
                clean_response = clean_response.split("```")[1]
                if clean_response.startswith("json"):
                    clean_response = clean_response[4:]
            clean_response = clean_response.strip()
            
            result = json.loads(clean_response)
            return result
        except:
            return {"outfits": [], "error": response, "general_advice": "Could not parse outfit suggestions"}
    except Exception as e:
        logger.error(f"Error generating outfits: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

async def chat_with_stylist(messages: List[dict], context: str = "", wardrobe_items: List[dict] = None) -> str:
    """Chat with AI stylist"""
    from emergentintegrations.llm.chat import LlmChat, UserMessage
    
    api_key = os.getenv("EMERGENT_LLM_KEY")
    if not api_key:
        raise HTTPException(status_code=500, detail="API key not configured")
    
    wardrobe_context = ""
    if wardrobe_items:
        wardrobe_summary = []
        for item in wardrobe_items:
            ai_info = item.get('ai_analysis', {})
            wardrobe_summary.append(f"- {item['name']} ({ai_info.get('actual_category', item['category'])}): {ai_info.get('actual_color', item.get('color', 'unknown'))} {ai_info.get('style', '')}")
        wardrobe_context = f"\n\nUser's Wardrobe:\n" + "\n".join(wardrobe_summary)
    
    session_id = str(uuid.uuid4())
    system_message = f"""You are Stylo AI, a professional fashion stylist and personal shopping assistant. 
You help users with:
- Outfit recommendations for any occasion
- Color coordination and style matching
- Accessory suggestions
- Budget-friendly shopping tips
- Wardrobe organization

Be friendly, enthusiastic about fashion, and provide specific, actionable advice.
{f'Additional context: {context}' if context else ''}
{wardrobe_context}"""

    chat = LlmChat(
        api_key=api_key,
        session_id=session_id,
        system_message=system_message
    )
    chat.with_model("gemini", "gemini-2.5-flash")
    
    try:
        conversation_text = "\n".join([f"{msg['role']}: {msg['content']}" for msg in messages])
        msg = UserMessage(text=conversation_text)
        response = await chat.send_message(msg)
        return response
    except Exception as e:
        logger.error(f"Error in stylist chat: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Chat failed: {str(e)}")

async def search_similar_products(image_base64: str, item_description: str = None) -> List[dict]:
    """Analyze image and search for similar products"""
    from emergentintegrations.llm.chat import LlmChat, UserMessage, ImageContent
    
    api_key = os.getenv("EMERGENT_LLM_KEY")
    if not api_key:
        raise HTTPException(status_code=500, detail="API key not configured")
    
    # First, analyze the image to get search keywords
    session_id = str(uuid.uuid4())
    chat = LlmChat(
        api_key=api_key,
        session_id=session_id,
        system_message="You are a fashion expert. Analyze clothing items and provide detailed search keywords."
    )
    chat.with_model("gemini", "gemini-2.5-flash")
    
    analyze_prompt = f"""Analyze this fashion item image and provide search keywords to find similar products online.
{f'User description: {item_description}' if item_description else ''}

Respond in this exact JSON format:
{{
    "item_type": "specific type of clothing/accessory",
    "color": "color description",
    "style": "style description",
    "material": "material if visible",
    "brand_style": "luxury/mid-range/budget",
    "search_queries": [
        "best search query for Google Shopping",
        "alternative search query 1",
        "alternative search query 2"
    ],
    "description": "detailed description of the item"
}}

Only respond with JSON, nothing else."""

    try:
        msg = UserMessage(text=analyze_prompt, file_contents=[ImageContent(image_base64)])
        response = await chat.send_message(msg)
        
        import json
        try:
            clean_response = response.strip()
            if clean_response.startswith("```"):
                clean_response = clean_response.split("```")[1]
                if clean_response.startswith("json"):
                    clean_response = clean_response[4:]
            clean_response = clean_response.strip()
            analysis = json.loads(clean_response)
        except:
            analysis = {
                "search_queries": [item_description or "fashion clothing"],
                "description": response
            }
        
        # Now search for similar products using the keywords
        search_queries = analysis.get("search_queries", [item_description or "fashion clothing"])
        
        products = []
        
        # Generate product suggestions based on analysis
        product_prompt = f"""Based on this fashion item analysis:
{json.dumps(analysis, indent=2)}

Generate 6 realistic product suggestions that would be similar to this item. Include a mix of price ranges.

Respond in this exact JSON format:
{{
    "products": [
        {{
            "name": "Product name",
            "brand": "Brand name",
            "price": "$XX.XX",
            "price_range": "budget/mid-range/luxury",
            "description": "Brief description",
            "where_to_buy": "Store or website name",
            "search_url": "https://www.google.com/search?q=ENCODED_SEARCH_QUERY&tbm=shop",
            "match_score": "95%",
            "why_similar": "Why this is a good match"
        }}
    ]
}}

Make the search_url a real Google Shopping search URL with properly encoded query.
Only respond with JSON, nothing else."""

        chat2 = LlmChat(
            api_key=api_key,
            session_id=str(uuid.uuid4()),
            system_message="You are a fashion shopping expert."
        )
        chat2.with_model("gemini", "gemini-2.5-flash")
        
        product_response = await chat2.send_message(UserMessage(text=product_prompt))
        
        try:
            clean_product = product_response.strip()
            if clean_product.startswith("```"):
                clean_product = clean_product.split("```")[1]
                if clean_product.startswith("json"):
                    clean_product = clean_product[4:]
            clean_product = clean_product.strip()
            product_data = json.loads(clean_product)
            products = product_data.get("products", [])
        except:
            # Fallback products
            import urllib.parse
            query = search_queries[0] if search_queries else "fashion clothing"
            encoded_query = urllib.parse.quote(query)
            products = [
                {
                    "name": f"Similar {analysis.get('item_type', 'Item')}",
                    "brand": "Various Brands",
                    "price": "Check store",
                    "price_range": "various",
                    "description": analysis.get("description", "Similar fashion item"),
                    "where_to_buy": "Google Shopping",
                    "search_url": f"https://www.google.com/search?q={encoded_query}&tbm=shop",
                    "match_score": "N/A",
                    "why_similar": "Based on visual analysis"
                }
            ]
        
        return {
            "analysis": analysis,
            "products": products,
            "search_queries": search_queries
        }
        
    except Exception as e:
        logger.error(f"Error searching similar products: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

# =====================
# API ENDPOINTS
# =====================

@api_router.get("/")
async def root():
    return {"message": "Stylo AI - Fashion Assistant API"}

@api_router.get("/health")
async def health_check():
    return {"status": "healthy", "timestamp": datetime.now(timezone.utc).isoformat()}

# --- AUTH ENDPOINTS ---

@api_router.post("/auth/signup", response_model=TokenResponse)
async def signup(user: UserCreate):
    """Register a new user"""
    # Check if user exists
    existing_user = await db.users.find_one({"email": user.email.lower()})
    if existing_user:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    # Create user
    user_id = str(uuid.uuid4())
    user_doc = {
        "id": user_id,
        "email": user.email.lower(),
        "name": user.name,
        "hashed_password": get_password_hash(user.password),
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.users.insert_one(user_doc)
    
    # Create token
    access_token = create_access_token(data={"sub": user_id})
    
    return TokenResponse(
        access_token=access_token,
        user=UserResponse(
            id=user_id,
            email=user_doc["email"],
            name=user_doc["name"],
            created_at=user_doc["created_at"]
        )
    )

@api_router.post("/auth/login", response_model=TokenResponse)
async def login(user: UserLogin):
    """Login user"""
    db_user = await db.users.find_one({"email": user.email.lower()})
    if not db_user or not verify_password(user.password, db_user["hashed_password"]):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    
    access_token = create_access_token(data={"sub": db_user["id"]})
    
    return TokenResponse(
        access_token=access_token,
        user=UserResponse(
            id=db_user["id"],
            email=db_user["email"],
            name=db_user["name"],
            created_at=db_user["created_at"]
        )
    )

@api_router.get("/auth/me", response_model=UserResponse)
async def get_me(current_user: dict = Depends(get_current_user)):
    """Get current user info"""
    return UserResponse(
        id=current_user["id"],
        email=current_user["email"],
        name=current_user["name"],
        created_at=current_user["created_at"]
    )

# --- TRY-ON ENDPOINTS ---

@api_router.post("/tryon/generate", response_model=TryOnResponse)
async def generate_tryon(request: TryOnRequest):
    """Generate an outfit try-on"""
    logger.info(f"Generating try-on for occasion: {request.occasion}")
    
    prompt = f"""Create a photorealistic fashion image showing the person in this photo wearing a stylish outfit.
    
Occasion: {request.occasion or 'casual outing'}
Style preferences: {request.style_preferences or 'modern and trendy'}

The outfit should be:
- Appropriate for the occasion
- Flattering and well-fitted
- Stylish and fashion-forward
- Including appropriate accessories

User's specific request: {request.prompt}

Keep the person's face, body shape, and skin tone exactly the same. Only change the clothing and accessories."""

    try:
        generated_image = await generate_image_with_gemini(prompt, [request.user_image])
        
        tryon_id = str(uuid.uuid4())
        tryon_doc = {
            "id": tryon_id,
            "generated_image": generated_image,
            "prompt": request.prompt,
            "occasion": request.occasion,
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        await db.tryons.insert_one(tryon_doc)
        
        return TryOnResponse(
            id=tryon_id,
            generated_image=f"data:image/png;base64,{generated_image}",
            prompt_used=prompt[:200],
            created_at=tryon_doc["created_at"]
        )
    except Exception as e:
        logger.error(f"Try-on generation failed: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.post("/tryon/garment", response_model=TryOnResponse)
async def try_on_garment(request: GarmentTryOnRequest):
    """Try on a specific garment"""
    logger.info(f"Trying on garment type: {request.garment_type}")
    
    prompt = f"""Place the clothing item from the second image onto the person in the first image.
    
The garment type is: {request.garment_type}
User's request: {request.prompt}

Requirements:
- Keep the person's face, body proportions, and pose exactly the same
- Make the garment fit naturally on the person's body
- Maintain realistic shadows and lighting
- The result should look like a professional fashion photo"""

    try:
        generated_image = await generate_image_with_gemini(prompt, [request.user_image, request.garment_image])
        
        tryon_id = str(uuid.uuid4())
        tryon_doc = {
            "id": tryon_id,
            "type": "garment_tryon",
            "generated_image": generated_image,
            "garment_type": request.garment_type,
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        await db.tryons.insert_one(tryon_doc)
        
        return TryOnResponse(
            id=tryon_id,
            generated_image=f"data:image/png;base64,{generated_image}",
            prompt_used=prompt[:200],
            created_at=tryon_doc["created_at"]
        )
    except Exception as e:
        logger.error(f"Garment try-on failed: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.post("/tryon/wardrobe-outfit")
async def try_on_wardrobe_outfit(request: WardrobeOutfitRequest):
    """Try on an outfit combination from wardrobe"""
    logger.info(f"Trying on wardrobe outfit with {len(request.item_ids)} items")
    
    # Get the wardrobe items
    items = await db.wardrobe.find({"id": {"$in": request.item_ids}}, {"_id": 0}).to_list(10)
    
    if not items:
        raise HTTPException(status_code=404, detail="Wardrobe items not found")
    
    # Build prompt with item descriptions
    items_description = []
    item_images = [request.user_image]
    
    for item in items:
        ai_info = item.get('ai_analysis', {})
        desc = f"{item['name']} ({ai_info.get('actual_category', item['category'])}): {ai_info.get('actual_color', item.get('color', ''))}"
        items_description.append(desc)
        item_images.append(item['image'])
    
    prompt = f"""Create a photorealistic image of the person in the first image wearing the outfit combination from their wardrobe.

The outfit consists of:
{chr(10).join(f'- {desc}' for desc in items_description)}

{f'Additional request: {request.prompt}' if request.prompt else ''}

Requirements:
- Keep the person's face, body proportions, and pose exactly the same
- Combine all the wardrobe items into a cohesive outfit
- Make each garment fit naturally
- Maintain realistic shadows and lighting
- Style the outfit to look polished and put-together"""

    try:
        generated_image = await generate_image_with_gemini(prompt, item_images[:4])  # Limit to 4 images
        
        return {
            "success": True,
            "generated_image": f"data:image/png;base64,{generated_image}",
            "items_used": items_description
        }
    except Exception as e:
        logger.error(f"Wardrobe outfit try-on failed: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

# --- STYLIST CHAT ENDPOINTS ---

@api_router.post("/stylist/chat", response_model=StylistChatResponse)
async def chat_with_stylist_endpoint(request: StylistChatRequest):
    """Chat with the AI fashion stylist"""
    context_parts = []
    if request.occasion:
        context_parts.append(f"Occasion: {request.occasion}")
    if request.weather:
        context_parts.append(f"Weather: {request.weather}")
    if request.location:
        context_parts.append(f"Location: {request.location}")
    if request.user_context:
        context_parts.append(request.user_context)
    
    context = ". ".join(context_parts)
    messages = [{"role": msg.role, "content": msg.content} for msg in request.messages]
    
    # Get user's wardrobe if available
    wardrobe_items = await db.wardrobe.find({}, {"_id": 0}).to_list(50)
    
    try:
        response = await chat_with_stylist(messages, context, wardrobe_items)
        
        suggestions = []
        if "suggest" in response.lower() or "recommend" in response.lower():
            suggestions = ["View outfit suggestions", "Save this advice", "Generate try-on"]
        
        return StylistChatResponse(response=response, suggestions=suggestions)
    except Exception as e:
        logger.error(f"Stylist chat failed: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

# --- WARDROBE ENDPOINTS ---

@api_router.post("/wardrobe/add", response_model=WardrobeItem)
async def add_wardrobe_item(item: WardrobeItemCreate):
    """Add an item to the wardrobe with AI analysis"""
    
    # Analyze the item with AI
    ai_analysis = await analyze_wardrobe_item(item.image, {
        "name": item.name,
        "category": item.category,
        "color": item.color
    })
    
    wardrobe_item = WardrobeItem(
        name=item.name,
        category=item.category,
        image=item.image,
        color=item.color,
        tags=item.tags,
        ai_analysis=ai_analysis
    )
    
    doc = wardrobe_item.model_dump()
    await db.wardrobe.insert_one(doc)
    
    return wardrobe_item

@api_router.get("/wardrobe", response_model=List[WardrobeItem])
async def get_wardrobe():
    """Get all wardrobe items"""
    items = await db.wardrobe.find({}, {"_id": 0}).to_list(100)
    return items

@api_router.delete("/wardrobe/{item_id}")
async def delete_wardrobe_item(item_id: str):
    """Delete a wardrobe item"""
    result = await db.wardrobe.delete_one({"id": item_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Item not found")
    return {"success": True}

@api_router.post("/wardrobe/style")
async def style_from_wardrobe(request: WardrobeStyleRequest):
    """Get AI outfit suggestions from existing wardrobe"""
    items = await db.wardrobe.find({}, {"_id": 0}).to_list(100)
    
    if not items:
        return {
            "outfits": [],
            "message": "Your wardrobe is empty. Add some items first!",
            "missing_pieces": ["tops", "bottoms", "shoes"],
            "general_advice": "Start building your wardrobe by adding photos of your clothes."
        }
    
    try:
        result = await generate_wardrobe_outfit_suggestions(
            items, 
            request.occasion,
            request.mood,
            request.weather,
            request.specific_request
        )
        return result
    except Exception as e:
        logger.error(f"Wardrobe styling failed: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.get("/wardrobe/{item_id}")
async def get_wardrobe_item(item_id: str):
    """Get a specific wardrobe item"""
    item = await db.wardrobe.find_one({"id": item_id}, {"_id": 0})
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")
    return item

# --- STEAL THE LOOK ENDPOINTS ---

@api_router.post("/steal-look")
async def steal_the_look(request: StealLookRequest):
    """Recreate a celebrity/inspiration look on the user"""
    logger.info("Processing steal the look request")
    
    prompt = f"""Analyze the outfit in the first image (celebrity/inspiration photo) and recreate a similar style on the person in the second image (user photo).

Budget preference: {request.budget or 'any budget'}
Style focus: {request.style_focus or 'complete look'}

Requirements:
- Capture the essence and style of the inspiration outfit
- Adapt it to suit the user's body type and features
- Make it look natural and well-fitted
- Include similar accessories and styling
- The result should be a photorealistic fashion image"""

    try:
        generated_image = await generate_image_with_gemini(prompt, [request.celebrity_image, request.user_image])
        
        return {
            "success": True,
            "generated_image": f"data:image/png;base64,{generated_image}"
        }
    except Exception as e:
        logger.error(f"Steal the look failed: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

# --- FIND SIMILAR PRODUCTS ---

@api_router.post("/products/find-similar")
async def find_similar_products_endpoint(request: FindSimilarRequest):
    """Find similar products to an item in the image"""
    try:
        result = await search_similar_products(request.image, request.item_description)
        return result
    except Exception as e:
        logger.error(f"Find similar failed: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

# --- HISTORY ENDPOINTS ---

@api_router.get("/history/tryons")
async def get_tryon_history():
    """Get history of try-ons"""
    tryons = await db.tryons.find({}, {"_id": 0}).sort("created_at", -1).to_list(50)
    return {"tryons": tryons}

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
