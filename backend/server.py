from fastapi import FastAPI, APIRouter, HTTPException, Depends, status, Body
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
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
from jose import JWTError, jwt
from passlib.context import CryptContext
import json
import re
import urllib.parse

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ.get('DB_NAME', 'stylo_ai')]

app = FastAPI(title="Stylo AI")
api_router = APIRouter(prefix="/api")

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

SECRET_KEY = os.getenv("JWT_SECRET_KEY", "stylo-ai-secret-2024")
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE = 60 * 24 * 7

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
security = HTTPBearer(auto_error=False)

# Models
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

class WardrobeAddRequest(BaseModel):
    name: str
    category: str
    image: str
    color: Optional[str] = None

class WardrobeStyleRequest(BaseModel):
    occasion: str
    specific_request: Optional[str] = None

class OutfitRequest(BaseModel):
    user_image: str
    occasion: str
    text_prompt: Optional[str] = None
    change_background: bool = False

class GarmentRequest(BaseModel):
    user_image: str
    garment_image: str
    garment_type: Optional[str] = None
    add_accessories: bool = False
    accessories_prompt: Optional[str] = None
    change_background: bool = False

class StealLookRequest(BaseModel):
    user_image: str
    celebrity_image: str
    budget: Optional[str] = None

class FindSimilarRequest(BaseModel):
    image: str
    item_type: Optional[str] = "all"

class ChatRequest(BaseModel):
    messages: List[Dict]

class WardrobeTryOnRequest(BaseModel):
    user_image: str
    item_ids: List[str]

# Auth
def get_password_hash(password: str) -> str:
    return pwd_context.hash(password)

def verify_password(plain: str, hashed: str) -> bool:
    return pwd_context.verify(plain, hashed)

def create_token(user_id: str) -> str:
    expire = datetime.now(timezone.utc) + timedelta(minutes=ACCESS_TOKEN_EXPIRE)
    return jwt.encode({"sub": user_id, "exp": expire}, SECRET_KEY, algorithm=ALGORITHM)

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    if not credentials:
        raise HTTPException(status_code=401, detail="Not authenticated")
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

async def get_optional_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    if not credentials:
        return None
    try:
        return await get_current_user(credentials)
    except:
        return None

# AI Functions
async def get_api_key():
    key = os.getenv("EMERGENT_LLM_KEY")
    if not key:
        raise HTTPException(status_code=500, detail="API key not configured")
    return key

async def analyze_garment(image_base64: str) -> Dict:
    from emergentintegrations.llm.chat import LlmChat, UserMessage, ImageContent
    
    api_key = await get_api_key()
    chat = LlmChat(api_key=api_key, session_id=str(uuid.uuid4()),
                   system_message="You are a fashion expert. Analyze clothing items accurately.")
    chat.with_model("gemini", "gemini-2.5-flash")
    
    prompt = """Analyze this clothing/accessory image precisely.

Return ONLY valid JSON:
{
  "item_name": "specific name",
  "category": "top/bottom/dress/outerwear/shoes/accessory/bag",
  "primary_color": "color",
  "secondary_colors": ["other colors"],
  "pattern": "solid/striped/floral/etc",
  "material": "fabric type",
  "style": "casual/formal/sporty/etc",
  "occasions": ["suitable occasions"],
  "pairs_with": ["what it goes well with"],
  "description": "brief description"
}"""
    
    try:
        msg = UserMessage(text=prompt, file_contents=[ImageContent(image_base64)])
        response = await chat.send_message(msg)
        match = re.search(r'\{[\s\S]*\}', response)
        if match:
            return json.loads(match.group())
        return {"description": response}
    except Exception as e:
        logger.error(f"Analyze error: {e}")
        return {"error": str(e)}

async def generate_outfit_image(user_image: str, prompt: str, ref_images: List[str] = None) -> str:
    from emergentintegrations.llm.chat import LlmChat, UserMessage, ImageContent
    
    api_key = await get_api_key()
    chat = LlmChat(api_key=api_key, session_id=str(uuid.uuid4()),
                   system_message="Expert fashion stylist creating photorealistic outfit images.")
    chat.with_model("gemini", "gemini-2.5-flash-image-preview").with_params(modalities=["image", "text"])
    
    images = [ImageContent(user_image)]
    if ref_images:
        for img in ref_images[:3]:
            images.append(ImageContent(img))
    
    try:
        msg = UserMessage(text=prompt, file_contents=images)
        text, generated = await chat.send_message_multimodal_response(msg)
        if generated and len(generated) > 0:
            return generated[0]['data']
        raise HTTPException(status_code=500, detail="No image generated")
    except Exception as e:
        logger.error(f"Generate error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

async def find_similar_products(image_base64: str, item_type: str = "all") -> Dict:
    from emergentintegrations.llm.chat import LlmChat, UserMessage, ImageContent
    
    api_key = await get_api_key()
    chat = LlmChat(api_key=api_key, session_id=str(uuid.uuid4()),
                   system_message="Fashion shopping expert finding similar products.")
    chat.with_model("gemini", "gemini-2.5-flash")
    
    prompt = f"""Analyze this fashion image and identify ALL visible items (clothes, shoes, accessories, jewelry, bags).

For EACH item provide:
1. Item name and description
2. Search keywords for finding similar items
3. Store suggestions

Return JSON:
{{
  "items": [
    {{
      "name": "item name",
      "category": "category",
      "description": "detailed description",
      "color": "color",
      "style": "style",
      "keywords": ["search", "keywords", "for", "shopping"],
      "stores": ["Amazon", "ASOS", "Zara", "H&M", "Myntra"],
      "price_estimate": "$XX-$XX"
    }}
  ],
  "style_summary": "overall style description"
}}

{f'Focus on: {item_type}' if item_type != 'all' else 'Include ALL visible items'}
Only return JSON."""

    try:
        msg = UserMessage(text=prompt, file_contents=[ImageContent(image_base64)])
        response = await chat.send_message(msg)
        
        match = re.search(r'\{[\s\S]*\}', response)
        if match:
            result = json.loads(match.group())
            
            # Add shopping URLs
            for item in result.get("items", []):
                keywords = item.get("keywords", [])
                if keywords:
                    query = " ".join(keywords[:4])
                    encoded = urllib.parse.quote(query)
                    item["shop_links"] = {
                        "Google": f"https://www.google.com/search?tbm=shop&q={encoded}",
                        "Amazon": f"https://www.amazon.com/s?k={encoded}",
                        "ASOS": f"https://www.asos.com/search/?q={encoded}",
                        "Myntra": f"https://www.myntra.com/{encoded.replace('+', '-')}",
                        "Zara": f"https://www.zara.com/search?searchTerm={encoded}",
                        "H&M": f"https://www2.hm.com/search-results.html?q={encoded}"
                    }
            return result
        return {"items": [], "error": "Could not parse"}
    except Exception as e:
        logger.error(f"Find similar error: {e}")
        return {"items": [], "error": str(e)}

async def generate_wardrobe_outfits(items: List[Dict], occasion: str, request: str = None) -> Dict:
    from emergentintegrations.llm.chat import LlmChat, UserMessage
    
    api_key = await get_api_key()
    chat = LlmChat(api_key=api_key, session_id=str(uuid.uuid4()),
                   system_message="Expert stylist creating outfit combinations.")
    chat.with_model("gemini", "gemini-2.5-flash")
    
    # Build wardrobe list
    wardrobe_list = []
    for item in items:
        ai = item.get("ai_analysis", {})
        info = f"ID:{item['id']} | {item['name']} | {ai.get('category', item.get('category', 'item'))} | {ai.get('primary_color', '')} | {ai.get('style', '')}"
        wardrobe_list.append(info)
    
    prompt = f"""Create 2-3 outfit combinations from this wardrobe for: {occasion}
{f'User request: {request}' if request else ''}

WARDROBE:
{chr(10).join(wardrobe_list)}

Return JSON:
{{
  "outfits": [
    {{
      "name": "outfit name",
      "item_ids": ["id1", "id2"],
      "items": [{{"id": "id", "name": "name", "how": "how to wear"}}],
      "why": "why it works",
      "tip": "styling tip"
    }}
  ],
  "missing": ["items to add"],
  "advice": "general advice"
}}

If items don't make a perfect outfit, still suggest best combination and explain what's missing.
Only return JSON."""

    try:
        response = await chat.send_message(UserMessage(text=prompt))
        match = re.search(r'\{[\s\S]*\}', response)
        if match:
            return json.loads(match.group())
    except Exception as e:
        logger.error(f"Outfit gen error: {e}")
    
    return {"outfits": [], "advice": "Could not generate. Try adding more items."}

async def chat_with_stylist(messages: List[Dict], user_id: str) -> str:
    from emergentintegrations.llm.chat import LlmChat, UserMessage
    
    api_key = await get_api_key()
    
    # Get wardrobe for context
    wardrobe = await db.wardrobe.find({"user_id": user_id}, {"_id": 0}).to_list(30)
    wardrobe_str = ""
    if wardrobe:
        items = [f"- {w['name']} ({w.get('ai_analysis', {}).get('category', '')})" for w in wardrobe]
        wardrobe_str = f"\n\nUser's wardrobe:\n" + "\n".join(items)
    
    chat = LlmChat(api_key=api_key, session_id=str(uuid.uuid4()),
                   system_message=f"""You are Stylo AI, a friendly personal fashion stylist.

Keep responses SHORT (1-3 sentences). Chat like a friend.
Help with: outfit suggestions, color advice, wardrobe tips, shopping recommendations.
{wardrobe_str}""")
    chat.with_model("gemini", "gemini-2.5-flash")
    
    try:
        conv = "\n".join([f"{m['role']}: {m['content']}" for m in messages[-10:]])
        response = await chat.send_message(UserMessage(text=conv))
        return response
    except Exception as e:
        return "Sorry, try again."

# Routes
@api_router.get("/")
async def root():
    return {"message": "Stylo AI API"}

@api_router.get("/health")
async def health():
    return {"status": "healthy"}

# Auth
@api_router.post("/auth/signup", response_model=TokenResponse)
async def signup(user: UserCreate):
    existing = await db.users.find_one({"email": user.email.lower()})
    if existing:
        raise HTTPException(status_code=400, detail="Email exists")
    
    user_id = str(uuid.uuid4())
    doc = {
        "id": user_id,
        "email": user.email.lower(),
        "name": user.name,
        "hashed_password": get_password_hash(user.password),
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.users.insert_one(doc)
    
    return TokenResponse(
        access_token=create_token(user_id),
        user=UserResponse(id=user_id, email=doc["email"], name=doc["name"], created_at=doc["created_at"])
    )

@api_router.post("/auth/login", response_model=TokenResponse)
async def login(user: UserLogin):
    db_user = await db.users.find_one({"email": user.email.lower()})
    if not db_user or not verify_password(user.password, db_user["hashed_password"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    return TokenResponse(
        access_token=create_token(db_user["id"]),
        user=UserResponse(id=db_user["id"], email=db_user["email"], name=db_user["name"], created_at=db_user["created_at"])
    )

@api_router.get("/auth/me")
async def get_me(user: dict = Depends(get_current_user)):
    return UserResponse(id=user["id"], email=user["email"], name=user["name"], created_at=user["created_at"])

# Outfit Generation
@api_router.post("/outfit/generate")
async def generate_outfit(req: OutfitRequest, user: dict = Depends(get_current_user)):
    bg_instr = "Keep original background" if not req.change_background else f"Change background to {req.occasion} setting"
    
    prompt = f"""Create a photorealistic image of this person wearing a stylish outfit for: {req.occasion}

{f'User request: {req.text_prompt}' if req.text_prompt else ''}

RULES:
1. NEVER change face, facial features, skin tone, body shape
2. Keep exact same pose
3. Only change clothing and accessories
4. {bg_instr}
5. Make outfit occasion-appropriate and trendy
6. Ensure photorealistic quality"""

    image = await generate_outfit_image(req.user_image, prompt)
    return {"generated_image": f"data:image/png;base64,{image}"}

@api_router.post("/outfit/edit")
async def edit_outfit(user_image: str = Body(...), generated_image: str = Body(...), 
                      edit_area: str = Body(...), new_prompt: str = Body(None),
                      user: dict = Depends(get_current_user)):
    prompts = {
        "top": f"Keep everything same but replace ONLY the top with: {new_prompt or 'something stylish'}",
        "bottom": f"Keep everything same but replace ONLY the bottom with: {new_prompt or 'something stylish'}",
        "shoes": f"Keep everything same but replace ONLY the shoes with: {new_prompt or 'stylish shoes'}",
        "accessories": f"Keep everything same but add/change accessories: {new_prompt or 'add accessories'}",
        "full": f"Generate new outfit: {new_prompt or 'something stylish'}"
    }
    
    prompt = prompts.get(edit_area, prompts["full"])
    prompt += "\n\nCRITICAL: Keep person's face, body, pose EXACTLY same."
    
    image = await generate_outfit_image(user_image, prompt, [generated_image])
    return {"generated_image": f"data:image/png;base64,{image}"}

# Garment Try-on
@api_router.post("/tryon/garment")
async def try_on_garment(req: GarmentRequest, user: dict = Depends(get_current_user)):
    garment_info = await analyze_garment(req.garment_image)
    garment_type = req.garment_type or garment_info.get("category", "clothing")
    
    prompt = f"""Place this {garment_type} on the person.

GARMENT: {garment_info.get('description', '')}

RULES:
1. Keep face, features, skin exactly same
2. Keep body shape and pose exactly same
3. {'Keep original background' if not req.change_background else 'Change background appropriately'}
4. Make garment fit naturally
5. {'Add accessories: ' + req.accessories_prompt if req.add_accessories and req.accessories_prompt else 'No extra accessories'}
6. Photorealistic quality"""

    image = await generate_outfit_image(req.user_image, prompt, [req.garment_image])
    
    result = {"generated_image": f"data:image/png;base64,{image}", "garment_info": garment_info}
    if req.add_accessories:
        result["accessories_links"] = await find_similar_products(image, "accessories")
    return result

# Steal Look
@api_router.post("/steal-look")
async def steal_look(req: StealLookRequest, user: dict = Depends(get_current_user)):
    look_products = await find_similar_products(req.celebrity_image, "all")
    
    prompt = f"""Recreate the outfit from the second image on the person in the first image.

Budget: {req.budget or 'any'}

RULES:
1. Keep face, features, skin EXACTLY same
2. Keep body shape EXACTLY same
3. Keep original background
4. Capture the style essence
5. Photorealistic quality"""

    image = await generate_outfit_image(req.user_image, prompt, [req.celebrity_image])
    
    return {
        "generated_image": f"data:image/png;base64,{image}",
        "similar_products": look_products.get("items", [])
    }

# Find Similar
@api_router.post("/products/find-similar")
async def find_similar(req: FindSimilarRequest):
    return await find_similar_products(req.image, req.item_type)

# Wardrobe - FIXED with proper request body
@api_router.post("/wardrobe/add")
async def add_wardrobe_item(req: WardrobeAddRequest, user: dict = Depends(get_current_user)):
    """Add item to wardrobe"""
    ai_analysis = await analyze_garment(req.image)
    
    item = {
        "id": str(uuid.uuid4()),
        "user_id": user["id"],  # Important: link to user
        "name": req.name,
        "category": ai_analysis.get("category", req.category),
        "image": req.image,
        "color": req.color,
        "ai_analysis": ai_analysis,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.wardrobe.insert_one(item)
    return item

@api_router.get("/wardrobe")
async def get_wardrobe(user: dict = Depends(get_current_user)):
    """Get user's wardrobe items"""
    items = await db.wardrobe.find({"user_id": user["id"]}, {"_id": 0}).to_list(100)
    return items

@api_router.delete("/wardrobe/{item_id}")
async def delete_wardrobe_item(item_id: str, user: dict = Depends(get_current_user)):
    result = await db.wardrobe.delete_one({"id": item_id, "user_id": user["id"]})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Not found")
    return {"success": True}

@api_router.post("/wardrobe/style")
async def style_from_wardrobe(req: WardrobeStyleRequest, user: dict = Depends(get_current_user)):
    """Get outfit suggestions from wardrobe"""
    items = await db.wardrobe.find({"user_id": user["id"]}, {"_id": 0}).to_list(100)
    
    if not items:
        return {"outfits": [], "message": "Wardrobe empty. Add items first!", "advice": "Upload photos of your clothes."}
    
    return await generate_wardrobe_outfits(items, req.occasion, req.specific_request)

@api_router.post("/wardrobe/tryon")
async def try_on_wardrobe(req: WardrobeTryOnRequest, user: dict = Depends(get_current_user)):
    """Try on outfit from wardrobe"""
    items = await db.wardrobe.find({"id": {"$in": req.item_ids}, "user_id": user["id"]}, {"_id": 0}).to_list(10)
    
    if not items:
        raise HTTPException(status_code=404, detail="Items not found")
    
    # Build description
    desc = []
    ref_images = [req.user_image]
    for item in items:
        ai = item.get("ai_analysis", {})
        desc.append(f"{item['name']} ({ai.get('category', '')}): {ai.get('primary_color', '')} {ai.get('style', '')}")
        ref_images.append(item["image"])
    
    prompt = f"""Create photorealistic image of person wearing this outfit combination:

{chr(10).join(f'- {d}' for d in desc)}

RULES:
1. Keep face, features, skin EXACTLY same
2. Keep body shape and pose EXACTLY same
3. Keep original background
4. Combine items into cohesive outfit
5. Style to look polished"""

    image = await generate_outfit_image(req.user_image, prompt, ref_images[:4])
    return {"generated_image": f"data:image/png;base64,{image}", "items_used": desc}

# Chat
@api_router.post("/stylist/chat")
async def chat(req: ChatRequest, user: dict = Depends(get_current_user)):
    response = await chat_with_stylist(req.messages, user["id"])
    
    # Save to history
    await db.chat_history.update_one(
        {"user_id": user["id"]},
        {"$push": {"messages": {"$each": [
            {"role": "user", "content": req.messages[-1]["content"] if req.messages else "", "ts": datetime.now(timezone.utc).isoformat()},
            {"role": "assistant", "content": response, "ts": datetime.now(timezone.utc).isoformat()}
        ]}}},
        upsert=True
    )
    return {"response": response}

@api_router.get("/stylist/history")
async def get_chat_history(user: dict = Depends(get_current_user)):
    history = await db.chat_history.find_one({"user_id": user["id"]}, {"_id": 0})
    return {"messages": history.get("messages", [])[-50:] if history else []}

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
async def shutdown():
    client.close()
