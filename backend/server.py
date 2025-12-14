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
from jose import JWTError, jwt
from passlib.context import CryptContext
import json
import re

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ.get('DB_NAME', 'stylo_ai')]

app = FastAPI(title="Stylo AI - AI Fashion Assistant")
api_router = APIRouter(prefix="/api")

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

# Auth Config
SECRET_KEY = os.getenv("JWT_SECRET_KEY", "stylo-ai-secret-key-2024")
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60 * 24 * 7

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
security = HTTPBearer()

# =====================
# PYDANTIC MODELS
# =====================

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
    biometric_profile: Optional[Dict] = None
    created_at: str

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse

class BiometricAnalysis(BaseModel):
    skin_undertone: str  # warm, cool, neutral
    skin_tone: str  # fair, light, medium, tan, deep
    face_shape: str  # oval, round, square, heart, oblong
    body_type: str  # kibbe types: dramatic, soft dramatic, romantic, theatrical romantic, natural, soft natural, classic, dramatic classic, soft classic, gamine, soft gamine, flamboyant gamine
    color_season: str  # spring, summer, autumn, winter + sub-seasons
    hair_color: str
    eye_color: str
    best_colors: List[str]
    avoid_colors: List[str]
    style_recommendations: List[str]

class OutfitGenerateRequest(BaseModel):
    user_image: str
    occasion: str
    text_prompt: Optional[str] = None
    change_background: bool = False
    specific_style: Optional[str] = None

class OutfitEditRequest(BaseModel):
    user_image: str
    generated_image: str
    edit_area: str  # "top", "bottom", "accessories", "shoes", "full"
    new_prompt: Optional[str] = None
    change_color: Optional[str] = None

class GarmentTryOnRequest(BaseModel):
    user_image: str
    garment_image: str
    garment_type: Optional[str] = None
    add_accessories: bool = False
    accessories_prompt: Optional[str] = None
    change_background: bool = False
    background_prompt: Optional[str] = None

class StealLookRequest(BaseModel):
    user_image: str
    celebrity_image: str
    budget: Optional[str] = None

class FindSimilarRequest(BaseModel):
    image: str
    item_type: Optional[str] = None  # "full_outfit", "top", "bottom", "shoes", "accessories", "all"

class WardrobeItem(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    category: str
    image: str
    ai_analysis: Optional[Dict] = None
    user_id: Optional[str] = None
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class WardrobeStyleRequest(BaseModel):
    occasion: str
    specific_request: Optional[str] = None

class ChatMessage(BaseModel):
    role: str
    content: str
    image: Optional[str] = None
    timestamp: Optional[str] = None

class StylistChatRequest(BaseModel):
    messages: List[ChatMessage]
    context: Optional[Dict] = None

# =====================
# AUTH UTILITIES
# =====================

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)

def get_password_hash(password: str) -> str:
    return pwd_context.hash(password)

def create_access_token(data: dict):
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        payload = jwt.decode(credentials.credentials, SECRET_KEY, algorithms=[ALGORITHM])
        user_id = payload.get("sub")
        if not user_id:
            raise HTTPException(status_code=401, detail="Invalid token")
        user = await db.users.find_one({"id": user_id})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        return user
    except JWTError:
        raise HTTPException(status_code=401, detail="Invalid token")

# =====================
# AI CORE FUNCTIONS
# =====================

BIOMETRIC_ANALYSIS_PROMPT = """You are an expert fashion consultant and image analyst with deep knowledge of:
- Color theory and seasonal color analysis (12-season system)
- Kibbe body type system
- Face shape analysis
- Skin undertone detection (warm, cool, neutral)

Analyze this person's image with professional accuracy. Look at:

1. SKIN UNDERTONE: Examine the veins (green=warm, blue=cool, mix=neutral), how gold vs silver looks, and natural flush
2. SKIN TONE: Fair, Light, Medium, Tan, or Deep
3. FACE SHAPE: Oval, Round, Square, Heart, Oblong, Diamond
4. BODY TYPE (Kibbe): Look at bone structure, body flesh, and facial features to determine:
   - Dramatic (angular, sharp)
   - Soft Dramatic (angular with curves)
   - Romantic (rounded, soft)
   - Theatrical Romantic (delicate with some sharpness)
   - Natural (broad, blunt)
   - Soft Natural (broad with softness)
   - Classic (balanced, symmetrical)
   - Dramatic Classic (balanced with sharpness)
   - Soft Classic (balanced with softness)
   - Gamine (compact, mixed)
   - Soft Gamine (compact with softness)
   - Flamboyant Gamine (compact with sharpness)
5. COLOR SEASON: Based on contrast level and undertone:
   - Spring (warm, light, bright)
   - Summer (cool, soft, muted)
   - Autumn (warm, deep, muted)
   - Winter (cool, deep, bright)
   Include sub-season if clear (Light Spring, True Spring, Bright Spring, etc.)
6. HAIR COLOR: Natural shade
7. EYE COLOR: Detailed color

Based on analysis, provide:
- Best colors (10 specific colors that enhance their features)
- Colors to avoid (5 colors that clash)
- Style recommendations (5 specific style tips based on body type)

Return ONLY valid JSON in this exact format:
{
  "skin_undertone": "warm/cool/neutral",
  "skin_tone": "fair/light/medium/tan/deep",
  "face_shape": "shape",
  "body_type": "kibbe type",
  "color_season": "season (sub-season)",
  "hair_color": "color",
  "eye_color": "color",
  "best_colors": ["color1", "color2", ...],
  "avoid_colors": ["color1", ...],
  "style_recommendations": ["tip1", "tip2", ...]
}"""

OUTFIT_GENERATION_PROMPT = """You are Stylo AI, an expert fashion stylist creating personalized outfits.

USER PROFILE:
{biometric_profile}

OCCASION: {occasion}
USER REQUEST: {user_request}
CHANGE BACKGROUND: {change_background}

Generate a photorealistic image of this person wearing a perfect outfit for the occasion.

CRITICAL RULES:
1. NEVER change the person's face, facial features, skin tone, or body shape
2. Keep the exact same pose and body proportions
3. Only modify clothing, accessories, and styling
4. {background_instruction}
5. Choose colors from their "best_colors" palette
6. Match style to their body type recommendations
7. Make it occasion-appropriate and trendy
8. Include appropriate accessories (jewelry, bags, shoes)
9. Ensure photorealistic quality - it should look like a real photo
10. The outfit should be something that exists and can be purchased

OUTFIT DETAILS:
- Consider current fashion trends
- Match the formality to the occasion
- Ensure color harmony based on their color season
- Style according to their Kibbe body type"""

GARMENT_DETECTION_PROMPT = """Analyze this clothing/accessory image with expert precision.

Identify:
1. Exact item type (e.g., "oversized cotton t-shirt", "slim fit chinos", "leather crossbody bag")
2. Category (top, bottom, dress, outerwear, shoes, accessory, bag, jewelry)
3. Primary color and any secondary colors/patterns
4. Material/fabric (cotton, silk, leather, denim, etc.)
5. Style (casual, formal, streetwear, bohemian, minimalist, etc.)
6. Fit (oversized, slim, regular, relaxed)
7. Occasions suitable for
8. What items it pairs well with
9. Season suitability
10. Estimated price range (budget/mid/luxury)

Return ONLY valid JSON:
{
  "item_name": "detailed name",
  "category": "category",
  "primary_color": "color",
  "secondary_colors": ["colors"],
  "pattern": "solid/striped/floral/etc",
  "material": "material",
  "style": "style",
  "fit": "fit",
  "occasions": ["occasions"],
  "pairs_with": ["items"],
  "season": "season",
  "price_range": "range",
  "description": "brief description"
}"""

FIND_SIMILAR_PROMPT = """Analyze this outfit/fashion image and identify ALL items visible.

For EACH item (clothing, shoes, accessories, jewelry, bags, etc.), provide:
1. Detailed description
2. Search keywords for finding similar items online
3. Multiple store suggestions where this style can be found
4. Price range estimates
5. Alternative options at different price points

Return JSON:
{
  "items": [
    {
      "item_name": "name",
      "category": "category",
      "description": "detailed description",
      "color": "color",
      "style": "style",
      "search_keywords": ["keyword1", "keyword2", "keyword3"],
      "stores": [
        {"name": "Store1", "url": "https://...", "price_range": "$XX-$XX"},
        {"name": "Store2", "url": "https://...", "price_range": "$XX-$XX"}
      ],
      "alternatives": [
        {"name": "Budget option", "where": "Store", "price": "$XX"},
        {"name": "Mid-range", "where": "Store", "price": "$XX"},
        {"name": "Luxury", "where": "Store", "price": "$XX"}
      ],
      "google_shopping_url": "https://www.google.com/search?tbm=shop&q=ENCODED_KEYWORDS"
    }
  ],
  "complete_look_keywords": ["keywords to find the complete outfit"],
  "style_summary": "brief style description"
}"""

async def get_llm_chat():
    """Get LLM chat instance"""
    from emergentintegrations.llm.chat import LlmChat
    api_key = os.getenv("EMERGENT_LLM_KEY")
    if not api_key:
        raise HTTPException(status_code=500, detail="API key not configured")
    return api_key

async def analyze_biometrics(image_base64: str) -> Dict:
    """Analyze user's biometric features for personalized styling"""
    from emergentintegrations.llm.chat import LlmChat, UserMessage, ImageContent
    
    api_key = await get_llm_chat()
    chat = LlmChat(api_key=api_key, session_id=str(uuid.uuid4()), 
                   system_message="You are an expert fashion and color analyst.")
    chat.with_model("gemini", "gemini-2.5-flash")
    
    try:
        msg = UserMessage(text=BIOMETRIC_ANALYSIS_PROMPT, file_contents=[ImageContent(image_base64)])
        response = await chat.send_message(msg)
        
        # Parse JSON from response
        json_match = re.search(r'\{[\s\S]*\}', response)
        if json_match:
            return json.loads(json_match.group())
        return {"error": "Could not parse biometric analysis"}
    except Exception as e:
        logger.error(f"Biometric analysis error: {e}")
        return {"error": str(e)}

async def analyze_garment(image_base64: str) -> Dict:
    """Analyze a garment image"""
    from emergentintegrations.llm.chat import LlmChat, UserMessage, ImageContent
    
    api_key = await get_llm_chat()
    chat = LlmChat(api_key=api_key, session_id=str(uuid.uuid4()),
                   system_message="You are an expert fashion analyst.")
    chat.with_model("gemini", "gemini-2.5-flash")
    
    try:
        msg = UserMessage(text=GARMENT_DETECTION_PROMPT, file_contents=[ImageContent(image_base64)])
        response = await chat.send_message(msg)
        
        json_match = re.search(r'\{[\s\S]*\}', response)
        if json_match:
            return json.loads(json_match.group())
        return {"description": response}
    except Exception as e:
        logger.error(f"Garment analysis error: {e}")
        return {"error": str(e)}

async def generate_outfit_image(user_image: str, prompt: str, reference_images: List[str] = None) -> str:
    """Generate outfit visualization"""
    from emergentintegrations.llm.chat import LlmChat, UserMessage, ImageContent
    
    api_key = await get_llm_chat()
    chat = LlmChat(api_key=api_key, session_id=str(uuid.uuid4()),
                   system_message="You are an expert fashion stylist creating photorealistic outfit visualizations.")
    chat.with_model("gemini", "gemini-2.5-flash-image-preview").with_params(modalities=["image", "text"])
    
    images = [ImageContent(user_image)]
    if reference_images:
        for img in reference_images[:3]:
            images.append(ImageContent(img))
    
    try:
        msg = UserMessage(text=prompt, file_contents=images)
        text, generated_images = await chat.send_message_multimodal_response(msg)
        
        if generated_images and len(generated_images) > 0:
            return generated_images[0]['data']
        raise HTTPException(status_code=500, detail="No image generated")
    except Exception as e:
        logger.error(f"Image generation error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

async def find_similar_products(image_base64: str, item_type: str = "all") -> Dict:
    """Find similar products from the image"""
    from emergentintegrations.llm.chat import LlmChat, UserMessage, ImageContent
    import urllib.parse
    
    api_key = await get_llm_chat()
    chat = LlmChat(api_key=api_key, session_id=str(uuid.uuid4()),
                   system_message="You are a fashion shopping expert who finds similar products.")
    chat.with_model("gemini", "gemini-2.5-flash")
    
    prompt = FIND_SIMILAR_PROMPT
    if item_type != "all":
        prompt += f"\n\nFocus especially on: {item_type}"
    
    try:
        msg = UserMessage(text=prompt, file_contents=[ImageContent(image_base64)])
        response = await chat.send_message(msg)
        
        json_match = re.search(r'\{[\s\S]*\}', response)
        if json_match:
            result = json.loads(json_match.group())
            
            # Add proper Google Shopping URLs
            for item in result.get("items", []):
                keywords = item.get("search_keywords", [])
                if keywords:
                    query = " ".join(keywords[:3])
                    item["google_shopping_url"] = f"https://www.google.com/search?tbm=shop&q={urllib.parse.quote(query)}"
                    
                    # Add store-specific search URLs
                    item["store_links"] = {
                        "Amazon": f"https://www.amazon.com/s?k={urllib.parse.quote(query)}",
                        "Myntra": f"https://www.myntra.com/{urllib.parse.quote(query.replace(' ', '-'))}",
                        "ASOS": f"https://www.asos.com/search/?q={urllib.parse.quote(query)}",
                        "Zara": f"https://www.zara.com/search?searchTerm={urllib.parse.quote(query)}",
                        "H&M": f"https://www2.hm.com/en_us/search-results.html?q={urllib.parse.quote(query)}"
                    }
            
            return result
        return {"items": [], "error": "Could not parse response"}
    except Exception as e:
        logger.error(f"Find similar error: {e}")
        return {"items": [], "error": str(e)}

async def chat_with_stylist(messages: List[Dict], user_profile: Dict = None, wardrobe: List[Dict] = None) -> str:
    """Chat with AI stylist"""
    from emergentintegrations.llm.chat import LlmChat, UserMessage, ImageContent
    
    api_key = await get_llm_chat()
    
    system_msg = """You are Stylo AI, a friendly and knowledgeable personal fashion stylist.

PERSONALITY:
- Chat like a friend, keep responses SHORT (1-3 sentences max unless asked for details)
- Be enthusiastic but not over the top
- Ask clarifying questions when needed
- Remember previous conversations

CAPABILITIES:
- Outfit suggestions based on occasion, weather, mood
- Color and style advice based on user's features
- Wardrobe organization tips
- Shopping recommendations with budget options
- Trip outfit planning
- Trend updates and style inspiration

USER PROFILE:
{profile}

USER'S WARDROBE:
{wardrobe}

Keep responses concise and actionable. If you need to generate an outfit, describe it briefly and offer to visualize it."""
    
    profile_str = json.dumps(user_profile, indent=2) if user_profile else "Not analyzed yet"
    wardrobe_str = ""
    if wardrobe:
        wardrobe_items = [f"- {item.get('name', 'Unknown')} ({item.get('ai_analysis', {}).get('category', 'item')})" for item in wardrobe[:20]]
        wardrobe_str = "\n".join(wardrobe_items) if wardrobe_items else "Empty"
    
    chat = LlmChat(
        api_key=api_key, 
        session_id=str(uuid.uuid4()),
        system_message=system_msg.format(profile=profile_str, wardrobe=wardrobe_str)
    )
    chat.with_model("gemini", "gemini-2.5-flash")
    
    try:
        # Build conversation
        conversation = "\n".join([f"{m['role']}: {m['content']}" for m in messages[-10:]])
        msg = UserMessage(text=conversation)
        response = await chat.send_message(msg)
        return response
    except Exception as e:
        logger.error(f"Chat error: {e}")
        return "Sorry, I had trouble with that. Can you try again?"

# =====================
# API ENDPOINTS
# =====================

@api_router.get("/")
async def root():
    return {"message": "Stylo AI - Your Personal Fashion Assistant"}

@api_router.get("/health")
async def health():
    return {"status": "healthy", "timestamp": datetime.now(timezone.utc).isoformat()}

# AUTH ENDPOINTS
@api_router.post("/auth/signup", response_model=TokenResponse)
async def signup(user: UserCreate):
    existing = await db.users.find_one({"email": user.email.lower()})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    user_id = str(uuid.uuid4())
    user_doc = {
        "id": user_id,
        "email": user.email.lower(),
        "name": user.name,
        "hashed_password": get_password_hash(user.password),
        "biometric_profile": None,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.users.insert_one(user_doc)
    
    return TokenResponse(
        access_token=create_access_token({"sub": user_id}),
        user=UserResponse(id=user_id, email=user_doc["email"], name=user_doc["name"], 
                         biometric_profile=None, created_at=user_doc["created_at"])
    )

@api_router.post("/auth/login", response_model=TokenResponse)
async def login(user: UserLogin):
    db_user = await db.users.find_one({"email": user.email.lower()})
    if not db_user or not verify_password(user.password, db_user["hashed_password"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    return TokenResponse(
        access_token=create_access_token({"sub": db_user["id"]}),
        user=UserResponse(
            id=db_user["id"], email=db_user["email"], name=db_user["name"],
            biometric_profile=db_user.get("biometric_profile"),
            created_at=db_user["created_at"]
        )
    )

@api_router.get("/auth/me")
async def get_me(current_user: dict = Depends(get_current_user)):
    return UserResponse(
        id=current_user["id"], email=current_user["email"], name=current_user["name"],
        biometric_profile=current_user.get("biometric_profile"),
        created_at=current_user["created_at"]
    )

# BIOMETRIC ANALYSIS
@api_router.post("/analyze/biometrics")
async def analyze_user_biometrics(image: str = None, current_user: dict = Depends(get_current_user)):
    """Analyze user's biometric features for personalized styling"""
    if not image:
        raise HTTPException(status_code=400, detail="Image required")
    
    analysis = await analyze_biometrics(image)
    
    if "error" not in analysis:
        await db.users.update_one(
            {"id": current_user["id"]},
            {"$set": {"biometric_profile": analysis}}
        )
    
    return analysis

# OUTFIT GENERATION
@api_router.post("/outfit/generate")
async def generate_outfit(request: OutfitGenerateRequest, current_user: dict = Depends(get_current_user)):
    """Generate personalized outfit based on occasion"""
    
    # Get or create biometric profile
    biometric = current_user.get("biometric_profile")
    if not biometric:
        biometric = await analyze_biometrics(request.user_image)
        if "error" not in biometric:
            await db.users.update_one(
                {"id": current_user["id"]},
                {"$set": {"biometric_profile": biometric}}
            )
    
    background_instruction = "Keep the original background exactly the same" if not request.change_background else f"Change background to match a {request.occasion} setting"
    
    prompt = OUTFIT_GENERATION_PROMPT.format(
        biometric_profile=json.dumps(biometric, indent=2) if biometric else "Not available",
        occasion=request.occasion,
        user_request=request.text_prompt or f"Create a perfect outfit for {request.occasion}",
        change_background=request.change_background,
        background_instruction=background_instruction
    )
    
    generated_image = await generate_outfit_image(request.user_image, prompt)
    
    # Save to history
    await db.outfit_history.insert_one({
        "id": str(uuid.uuid4()),
        "user_id": current_user["id"],
        "occasion": request.occasion,
        "generated_image": generated_image[:100] + "...",  # Store reference
        "created_at": datetime.now(timezone.utc).isoformat()
    })
    
    return {
        "generated_image": f"data:image/png;base64,{generated_image}",
        "biometric_profile": biometric,
        "occasion": request.occasion
    }

@api_router.post("/outfit/edit")
async def edit_outfit(request: OutfitEditRequest, current_user: dict = Depends(get_current_user)):
    """Edit specific part of generated outfit"""
    
    edit_prompts = {
        "top": "Keep everything the same but replace ONLY the top/shirt/blouse with: ",
        "bottom": "Keep everything the same but replace ONLY the pants/skirt/bottom with: ",
        "shoes": "Keep everything the same but replace ONLY the shoes with: ",
        "accessories": "Keep everything the same but add/change accessories: ",
        "full": "Generate a completely new outfit: "
    }
    
    base_prompt = edit_prompts.get(request.edit_area, edit_prompts["full"])
    
    if request.change_color:
        prompt = f"{base_prompt}Change the color to {request.change_color}. Keep all other aspects the same."
    else:
        prompt = f"{base_prompt}{request.new_prompt or 'something stylish and trendy'}"
    
    prompt += "\n\nCRITICAL: Keep the person's face, body shape, and pose EXACTLY the same. Only modify the specified clothing item."
    
    generated_image = await generate_outfit_image(request.user_image, prompt, [request.generated_image])
    
    return {"generated_image": f"data:image/png;base64,{generated_image}"}

# GARMENT TRY-ON
@api_router.post("/tryon/garment")
async def try_on_garment(request: GarmentTryOnRequest, current_user: dict = Depends(get_current_user)):
    """Try on a specific garment"""
    
    # Analyze garment if type not provided
    garment_info = await analyze_garment(request.garment_image)
    garment_type = request.garment_type or garment_info.get("category", "clothing")
    
    prompt = f"""Place this {garment_type} on the person in the first image.

GARMENT DETAILS: {json.dumps(garment_info)}

CRITICAL RULES:
1. Keep the person's face, facial features, skin tone exactly the same
2. Keep their body shape and proportions exactly the same
3. Keep their pose exactly the same
4. {"Keep the original background" if not request.change_background else f"Change background to: {request.background_prompt or 'appropriate setting'}"}
5. Make the garment fit naturally on their body
6. Maintain realistic shadows and lighting
7. {"Add appropriate accessories: " + request.accessories_prompt if request.add_accessories else "Do not add any extra accessories"}

The result should look like a professional fashion photo."""

    generated_image = await generate_outfit_image(request.user_image, prompt, [request.garment_image])
    
    result = {
        "generated_image": f"data:image/png;base64,{generated_image}",
        "garment_analysis": garment_info
    }
    
    # If accessories were added, analyze for shopping links
    if request.add_accessories:
        accessories_info = await find_similar_products(generated_image, "accessories")
        result["accessories_links"] = accessories_info.get("items", [])
    
    return result

# STEAL THE LOOK
@api_router.post("/steal-look")
async def steal_the_look(request: StealLookRequest, current_user: dict = Depends(get_current_user)):
    """Recreate a celebrity/inspiration look"""
    
    # Analyze the inspiration look
    look_analysis = await find_similar_products(request.celebrity_image, "all")
    
    prompt = f"""Recreate the outfit/style from the second image (inspiration) on the person in the first image.

CRITICAL RULES:
1. Keep the person's face, facial features, skin tone EXACTLY the same
2. Keep their body shape and proportions EXACTLY the same  
3. Keep the original background
4. Capture the essence and style of the inspiration outfit
5. Adapt it to look natural on this person
6. Include similar accessories and styling
7. Make it photorealistic

Budget preference: {request.budget or 'any'}"""

    generated_image = await generate_outfit_image(request.user_image, prompt, [request.celebrity_image])
    
    return {
        "generated_image": f"data:image/png;base64,{generated_image}",
        "similar_products": look_analysis.get("items", []),
        "style_summary": look_analysis.get("style_summary", "")
    }

# FIND SIMILAR PRODUCTS
@api_router.post("/products/find-similar")
async def find_similar(request: FindSimilarRequest):
    """Find similar products from an image"""
    result = await find_similar_products(request.image, request.item_type or "all")
    return result

# WARDROBE ENDPOINTS
@api_router.post("/wardrobe/add")
async def add_to_wardrobe(name: str, category: str, image: str, current_user: dict = Depends(get_current_user)):
    """Add item to wardrobe with AI analysis"""
    
    ai_analysis = await analyze_garment(image)
    
    item = WardrobeItem(
        name=name,
        category=ai_analysis.get("category", category),
        image=image,
        ai_analysis=ai_analysis,
        user_id=current_user["id"]
    )
    
    await db.wardrobe.insert_one(item.model_dump())
    return item

@api_router.get("/wardrobe")
async def get_wardrobe(current_user: dict = Depends(get_current_user)):
    """Get user's wardrobe"""
    items = await db.wardrobe.find({"user_id": current_user["id"]}, {"_id": 0}).to_list(100)
    return items

@api_router.delete("/wardrobe/{item_id}")
async def delete_wardrobe_item(item_id: str, current_user: dict = Depends(get_current_user)):
    """Delete wardrobe item"""
    result = await db.wardrobe.delete_one({"id": item_id, "user_id": current_user["id"]})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Item not found")
    return {"success": True}

@api_router.post("/wardrobe/style")
async def style_from_wardrobe(request: WardrobeStyleRequest, current_user: dict = Depends(get_current_user)):
    """Get outfit suggestions from wardrobe"""
    from emergentintegrations.llm.chat import LlmChat, UserMessage
    
    items = await db.wardrobe.find({"user_id": current_user["id"]}, {"_id": 0}).to_list(100)
    
    if not items:
        return {
            "outfits": [],
            "message": "Your wardrobe is empty. Add some items first!",
            "advice": "Start by adding photos of your favorite clothes."
        }
    
    # Build wardrobe summary
    wardrobe_summary = []
    for item in items:
        ai = item.get("ai_analysis", {})
        summary = f"- ID: {item['id']}, {item['name']}: {ai.get('category', 'item')}, {ai.get('primary_color', 'unknown color')}, {ai.get('style', '')}"
        wardrobe_summary.append(summary)
    
    api_key = await get_llm_chat()
    chat = LlmChat(api_key=api_key, session_id=str(uuid.uuid4()),
                   system_message="You are an expert stylist creating outfit combinations.")
    chat.with_model("gemini", "gemini-2.5-flash")
    
    prompt = f"""Create 2-3 outfit combinations from this wardrobe for: {request.occasion}
{f"Specific request: {request.specific_request}" if request.specific_request else ""}

WARDROBE:
{chr(10).join(wardrobe_summary)}

Return JSON:
{{
  "outfits": [
    {{
      "name": "outfit name",
      "item_ids": ["id1", "id2"],
      "items": [{{"id": "id", "name": "name", "how_to_wear": "styling tip"}}],
      "why_it_works": "brief explanation",
      "styling_tip": "one tip"
    }}
  ],
  "missing_items": ["items to consider adding"],
  "advice": "overall advice"
}}

If items don't make a perfect outfit, still suggest the best combination and explain what's missing."""

    try:
        response = await chat.send_message(UserMessage(text=prompt))
        json_match = re.search(r'\{[\s\S]*\}', response)
        if json_match:
            return json.loads(json_match.group())
    except Exception as e:
        logger.error(f"Wardrobe style error: {e}")
    
    return {"outfits": [], "message": "Could not generate suggestions", "advice": "Try adding more items to your wardrobe."}

@api_router.post("/wardrobe/tryon")
async def try_on_wardrobe_outfit(
    user_image: str, 
    item_ids: List[str],
    current_user: dict = Depends(get_current_user)
):
    """Try on outfit combination from wardrobe"""
    
    items = await db.wardrobe.find({"id": {"$in": item_ids}, "user_id": current_user["id"]}, {"_id": 0}).to_list(10)
    
    if not items:
        raise HTTPException(status_code=404, detail="Items not found")
    
    # Build outfit description
    outfit_desc = []
    item_images = [user_image]
    for item in items:
        ai = item.get("ai_analysis", {})
        outfit_desc.append(f"{item['name']} ({ai.get('category', 'item')}): {ai.get('primary_color', '')} {ai.get('style', '')}")
        item_images.append(item["image"])
    
    prompt = f"""Create a photorealistic image of this person wearing this outfit combination:

{chr(10).join(f'- {desc}' for desc in outfit_desc)}

CRITICAL RULES:
1. Keep the person's face, facial features, skin tone EXACTLY the same
2. Keep their body shape and pose EXACTLY the same
3. Keep the original background
4. Combine all items into a cohesive, styled outfit
5. Make each garment fit naturally
6. Add appropriate styling to make the outfit look polished"""

    generated_image = await generate_outfit_image(user_image, prompt, item_images[:4])
    
    return {
        "generated_image": f"data:image/png;base64,{generated_image}",
        "items_used": outfit_desc
    }

# STYLIST CHAT
@api_router.post("/stylist/chat")
async def chat_with_ai_stylist(request: StylistChatRequest, current_user: dict = Depends(get_current_user)):
    """Chat with AI stylist"""
    
    # Get user profile and wardrobe
    user_profile = current_user.get("biometric_profile")
    wardrobe = await db.wardrobe.find({"user_id": current_user["id"]}, {"_id": 0}).to_list(50)
    
    # Save message to history
    for msg in request.messages:
        if msg.role == "user":
            await db.chat_history.update_one(
                {"user_id": current_user["id"]},
                {"$push": {"messages": {"role": msg.role, "content": msg.content, "timestamp": datetime.now(timezone.utc).isoformat()}}},
                upsert=True
            )
    
    messages = [{"role": m.role, "content": m.content} for m in request.messages]
    response = await chat_with_stylist(messages, user_profile, wardrobe)
    
    # Save assistant response
    await db.chat_history.update_one(
        {"user_id": current_user["id"]},
        {"$push": {"messages": {"role": "assistant", "content": response, "timestamp": datetime.now(timezone.utc).isoformat()}}}
    )
    
    return {"response": response}

@api_router.get("/stylist/history")
async def get_chat_history(current_user: dict = Depends(get_current_user)):
    """Get chat history"""
    history = await db.chat_history.find_one({"user_id": current_user["id"]}, {"_id": 0})
    return {"messages": history.get("messages", []) if history else []}

# Include router
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("shutdown")
async def shutdown():
    client.close()
