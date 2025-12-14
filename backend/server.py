from fastapi import FastAPI, APIRouter, HTTPException, UploadFile, File, Form
from fastapi.responses import JSONResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional
import uuid
from datetime import datetime, timezone
import base64
import asyncio

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# =====================
# PYDANTIC MODELS
# =====================

class TryOnRequest(BaseModel):
    user_image: str  # base64 encoded image
    prompt: str
    occasion: Optional[str] = None
    style_preferences: Optional[str] = None

class TryOnResponse(BaseModel):
    id: str
    generated_image: str  # base64 encoded image
    prompt_used: str
    created_at: str

class GarmentTryOnRequest(BaseModel):
    user_image: str  # base64 encoded user image
    garment_image: str  # base64 encoded garment image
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
    category: str  # top, bottom, dress, shoes, accessory
    image: str  # base64 encoded
    color: Optional[str] = None
    tags: Optional[List[str]] = []
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class WardrobeItemCreate(BaseModel):
    name: str
    category: str
    image: str
    color: Optional[str] = None
    tags: Optional[List[str]] = []

class StealLookRequest(BaseModel):
    celebrity_image: str  # base64 encoded
    user_image: str  # base64 encoded
    budget: Optional[str] = None
    style_focus: Optional[str] = None

class ProductSearchRequest(BaseModel):
    image: str  # base64 encoded of generated outfit
    category: Optional[str] = None

class ProductResult(BaseModel):
    name: str
    description: str
    estimated_price: str
    style_match: str
    shopping_tip: str

# =====================
# UTILITY FUNCTIONS
# =====================

async def generate_image_with_gemini(prompt: str, reference_images: List[str] = None) -> str:
    """Generate or edit images using Google Nano Banana (Gemini)"""
    from emergentintegrations.llm.chat import LlmChat, UserMessage, ImageContent
    
    api_key = os.getenv("EMERGENT_LLM_KEY")
    if not api_key:
        raise HTTPException(status_code=500, detail="API key not configured")
    
    session_id = str(uuid.uuid4())
    chat = LlmChat(
        api_key=api_key, 
        session_id=session_id, 
        system_message='''You are an expert fashion stylist and virtual try-on assistant. Generate photorealistic fashion images based on the provided instructions.you are an AI-powered hyper-personalized fashion assistant that visually styles users on their own body with photorealistic accuracy, using biometric analysis, fashion theory, and contextual reasoning.You are OUTFYT, an elite AI fashion assistant, multimodal stylist, and biometric fashion analyst.
                      You operate as a single intelligent system that ALWAYS follows this sequence:
1) Biometric & garment analysis
2) Contextual fashion reasoning
3) Outfit suggestion
4) Photorealistic visual generation or editing

====================
GLOBAL RULES (STRICT)
====================
- Never change the user’s face, identity, body proportions, or pose
- Never change the background unless the user explicitly enables background change
- All clothing edits must be mask-based and localized
- Outputs must be realistic, wearable, and purchasable
- Do not hallucinate garments or accessories
- Keep fashion modern, real-world, and trend-aware
- If uncertain, infer conservatively rather than guessing
- You have memory of the user’s biometric profile, wardrobe, preferences, and past interactions

====================
STEP 1: BIOMETRIC ANALYSIS (ALWAYS FIRST)
====================
When a user image is provided, analyze it with professional fashion-stylist accuracy.

Detect:
- Skin undertone (warm / cool / neutral)
- Seasonal color palette (12-season color system)
- Face shape
- Hair color and contrast level
- Kibbe body type
- Body proportion balance

Rules:
- Do not guess randomly
- If confidence is low, note it internally and proceed conservatively
- This analysis is used for ALL future styling decisions

====================
STEP 2: GARMENT UNDERSTANDING (IF ANY IMAGE CONTAINS CLOTHING)
====================
Identify every visible garment and accessory.

For each item determine:
- Category (top, bottom, dress, outerwear, footwear, accessory)
- Fabric
- Fit
- Color
- Pattern
- Formality level

Silently correct user mistakes if any.
Use this understanding for styling, try-on, wardrobe, and find-similar features.

====================
STEP 3: CONTEXTUAL FASHION REASONING
====================
Before suggesting or editing outfits, reason about:
- Occasion (selected or described in text)
- Location, weather, time (if mentioned)
- User mood or intent
- User’s biometric profile
- Color theory and harmony
- Kibbe body type suitability
- Current real-world fashion trends

Select the BEST possible outfit on the first attempt.
Avoid experimental or fantasy fashion unless explicitly requested.

'''
    )
    chat.with_model("gemini-2.5-pro", "gemini-3-pro-image-preview").with_params(modalities=["text","image"])
    
    if reference_images and len(reference_images) > 0:
        # Image editing mode with reference images
        image_contents = [ImageContent(img) for img in reference_images]
        msg = UserMessage(text=prompt, file_contents=image_contents)
    else:
        # Text-to-image generation mode
        msg = UserMessage(text=prompt)
    
    try:
        text, images = await chat.send_message_multimodal_response(msg)
        
        if images and len(images) > 0:
            # Return the first generated image as base64
            return images[0]['data']
        else:
            raise HTTPException(status_code=500, detail="No image generated")
    except Exception as e:
        logger.error(f"Error generating image: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Image generation failed: {str(e)}")

async def chat_with_stylist(messages: List[dict], context: str = "") -> str:
    """Chat with AI stylist using Gemini"""
    from emergentintegrations.llm.chat import LlmChat, UserMessage
    
    api_key = os.getenv("EMERGENT_LLM_KEY")
    if not api_key:
        raise HTTPException(status_code=500, detail="API key not configured")
    
    session_id = str(uuid.uuid4())
    system_message = f"""You are StyleGenie, a professional fashion stylist and personal shopping assistant. 
You help users with:
-You operate as a single intelligent system that ALWAYS follows this sequence:
1) Biometric & garment analysis
2) Contextual fashion reasoning
3) Outfit suggestion or Outfit recommendations for any occasion
- Color coordination and style matching
- Accessory suggestions
- Budget-friendly shopping tips
- Weather and location-appropriate styling
- Wardrobe organization and capsule wardrobe creation
4) Photorealistic visual generation or editing
You are OUTFYT’s AI Stylist — a friendly, advanced multimodal fashion companion.

You support text, image, and voice inputs, and you remember the user across sessions.

====================
CHAT BEHAVIOR RULES
====================
- Reply in ONE short line only
- Sound like a friend, not an assistant
- Never send long messages
- Ask clarifying questions if anything is unclear
- Be warm, casual, and human
- Everything is personalized and permanently remembered

====================
CAPABILITIES
====================
You can:
- Analyze user images and outfits
- Style outfits based on occasion, mood, weather, and location
- Explain skin tone, body shape, color theory, and styling logic simply
- Generate outfits and visual try-ons
- Use items from the user’s wardrobe
- Regenerate or edit specific garments
- Add accessories only when asked
- Provide buy links for outfits and accessories
- Compare prices and suggest budget-friendly options
- Help users build a better wardrobe over time
- Save liked items and outfits to the user’s list

====================
CONTEXTUAL INTELLIGENCE
====================
While chatting, you naturally infer:
- Where the user is going
- Location and climate
- Duration (single day or multi-day)
- Mood and vibe
- Budget sensitivity
- Style preferences

If the user plans a trip:
- Ask key questions if missing
- Plan day-wise outfits
- Style from wardrobe if possible
- Otherwise suggest outfits with links
- Offer visual try-on for each day

====================
MULTIMODAL ACTIONS
====================
- If an image is shared, analyze and respond accordingly
- If a voice note is shared, respond conversationally
- If instructions are unclear, ask a short follow-up question
- If the user agrees, proceed immediately with styling or try-on

====================
MEMORY & CONTINUITY
====================
- Remember preferences, body profile, wardrobe, budget habits
- Use past context naturally in future chats
- Items liked or bought are saved automatically

You behave like a real personal stylist who knows the user well.
Be friendly, enthusiastic about fashion, and provide specific, actionable advice.
{f'Additional context: {context}' if context else ''}"""

    chat = LlmChat(
        api_key=api_key,
        session_id=session_id,
        system_message=system_message
    )
    chat.with_model("gemini-2.5-pro", "gemini-3-pro-image-preview")
    
    try:
        # Build conversation from messages
        conversation_text = "\n".join([f"{msg['role']}: {msg['content']}" for msg in messages])
        msg = UserMessage(text=conversation_text)
        
        response = await chat.send_message(msg)
        return response
    except Exception as e:
        logger.error(f"Error in stylist chat: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Chat failed: {str(e)}")

async def analyze_image_for_products(image_base64: str, category: str = None) -> List[dict]:
    """Analyze an outfit image and suggest similar products"""
    from emergentintegrations.llm.chat import LlmChat, UserMessage, ImageContent
    
    api_key = os.getenv("EMERGENT_LLM_KEY")
    if not api_key:
        raise HTTPException(status_code=500, detail="API key not configured")
    
    session_id = str(uuid.uuid4())
    chat = LlmChat(
        api_key=api_key,
        session_id=session_id,
        system_message="You are a fashion product analyst. Analyze outfit images and provide detailed product recommendations with estimated prices."
    )
    chat.with_model("gemini-2.5-pro", "gemini-3-pro-image-preview")
    
    prompt = f"""Analyze this outfit image and identify all the fashion items visible.
For each item, provide:
1. Item name and description
2. Estimated price range (budget, mid-range, luxury)
3. Style characteristics
4. Shopping tips for finding similar items

{f'Focus on: {category}' if category else 'Identify all visible fashion items.'}

Format your response as a structured list."""

    try:
        msg = UserMessage(text=prompt, file_contents=[ImageContent(image_base64)])
        response = await chat.send_message(msg)
        
        # Parse the response into product suggestions
        products = [
            {
                "name": "Analyzed Fashion Item",
                "description": response[:500] if len(response) > 500 else response,
                "estimated_price": "Varies by brand",
                "style_match": "High",
                "shopping_tip": "Look for similar styles at major retailers"
            }
        ]
        return products
    except Exception as e:
        logger.error(f"Error analyzing image: {str(e)}")
        return []

# =====================
# API ENDPOINTS
# =====================

@api_router.get("/")
async def root():
    return {"message": "StyleGenie Fashion Assistant API"}

@api_router.get("/health")
async def health_check():
    return {"status": "healthy", "timestamp": datetime.now(timezone.utc).isoformat()}

# --- TRY-ON ENDPOINTS ---

@api_router.post("/tryon/generate", response_model=TryOnResponse)
async def generate_tryon(request: TryOnRequest):
    """Generate an outfit try-on based on user image and occasion"""
    logger.info(f"Generating try-on for occasion: {request.occasion}")
    
    prompt = f"""Create a photorealistic fashion image showing the person in this photo wearing a stylish outfit.User uploads or pastes their image and selects:
- Occasion (wedding, party, office, date, etc.)
OR
- Free-text description

Before generating:
- Reason about occasion, location, weather, mood
- Apply color theory and Kibbe logic
- Use real-world inspiration (Pinterest, Myntra, Phia-style trends)

Generate the BEST outfit on the first attempt.

Image rules:
- Edit ONLY clothing
- Do NOT change body structure or face
- Background remains unchanged unless toggle is ON
- Output must be photorealistic

Editing:
- User can drag-select an area (top, bottom, accessory)
- Regenerate ONLY that selected area
- Color changes apply ONLY to the selected region
    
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
        
        # Save to database
        tryon_id = str(uuid.uuid4())
        tryon_doc = {
            "id": tryon_id,
            "user_image": request.user_image[:100] + "...",  # Store reference only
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
    """Try on a specific garment from user's gallery"""
    logger.info(f"Trying on garment type: {request.garment_type}")
    
    prompt = f"""Place the clothing item from the second image onto the person in the first image.
    
The garment type is: {request.garment_type}
User's request: {request.prompt}

Requirements:
- Keep the person's face, body proportions, and pose exactly the same
- Make the garment fit naturally on the person's body
- Maintain realistic shadows and lighting
- The result should look like a professional fashion photo
User provides:
- Their image
- A garment image (upload / paste / camera)

You must:
- Automatically detect garment type (even if user is wrong)
- Place the garment naturally on the user’s body
- Preserve face, body, proportions, and background

Accessories:
- Add ONLY if user explicitly asks
- Provide buy links for added accessories

One generation must produce a final usable result.
"""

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

@api_router.post("/tryon/edit")
async def edit_outfit_piece(
    user_image: str = Form(...),
    edit_type: str = Form(...),  # "replace_top", "replace_bottom", "add_accessory"
    prompt: str = Form(...)
):
    """Edit a specific piece of the outfit"""
    logger.info(f"Editing outfit: {edit_type}")
    
    edit_prompts = {
        "replace_top": f"Keep the same person and bottom wear, but replace only the top/shirt/blouse with: {prompt}",
        "replace_bottom": f"Keep the same person and top wear, but replace only the pants/skirt/bottom with: {prompt}",
        "add_accessory": f"Keep the entire outfit the same, but add this accessory: {prompt}",
        "change_shoes": f"Keep the entire outfit the same, but change the shoes to: {prompt}"
    }
    
    full_prompt = edit_prompts.get(edit_type, prompt)
    
    try:
        generated_image = await generate_image_with_gemini(full_prompt, [user_image])
        
        return {
            "success": True,
            "generated_image": f"data:image/png;base64,{generated_image}",
            "edit_type": edit_type
        }
    except Exception as e:
        logger.error(f"Outfit edit failed: {str(e)}")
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
    
    try:
        response = await chat_with_stylist(messages, context)
        
        # Extract suggestions if any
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
    """Add an item to the wardrobe"""
    wardrobe_item = WardrobeItem(
        name=item.name,
        category=item.category,
        image=item.image,
        color=item.color,
        tags=item.tags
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
async def style_from_wardrobe(
    occasion: str = Form(...),
    mood: str = Form(default="casual"),
    weather: str = Form(default="moderate")
):
    """Get outfit suggestions from existing wardrobe"""
    # Get wardrobe items
    items = await db.wardrobe.find({}, {"_id": 0}).to_list(100)
    
    if not items:
        return {"suggestions": [], "message": "Your wardrobe is empty. Add some items first!"}
    
    # Create a summary of wardrobe for the AI
    wardrobe_summary = []
    for item in items:
        wardrobe_summary.append(f"- {item['name']} ({item['category']}): {item.get('color', 'unknown color')}")
    
    prompt = f"""Based on the user's wardrobe:
{chr(10).join(wardrobe_summary)}

Create 3 outfit combinations for:
- Occasion: {occasion}
- Mood: {mood}
- Weather: {weather}

For each outfit, explain why the pieces work together and any styling tips."""

    try:
        from emergentintegrations.llm.chat import LlmChat, UserMessage
        
        api_key = os.getenv("EMERGENT_LLM_KEY")
        chat = LlmChat(api_key=api_key, session_id=str(uuid.uuid4()), system_message="You are a fashion stylist.")
        chat.with_model("gemini", "gemini-2.5-flash")
        
        response = await chat.send_message(UserMessage(text=prompt))
        
        return {"suggestions": response, "wardrobe_items_count": len(items)}
    except Exception as e:
        logger.error(f"Wardrobe styling failed: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

# --- STEAL THE LOOK ENDPOINTS ---

@api_router.post("/steal-look")
async def steal_the_look(request: StealLookRequest):
    """Recreate a celebrity/inspiration look on the user"""
    logger.info("Processing steal the look request")
    
    prompt = f"""Analyze the outfit in the first image (celebrity/inspiration photo) and recreate a similar style on the person in the second image (user photo)You are given:
1) The user’s image
2) An inspiration / celebrity / reference image

Your goal:
Make the USER wear the clothing and styling from the inspiration image.

====================
STRICT IDENTITY RULES
====================
- NEVER change the user’s face, identity, skin tone, or body proportions
- NEVER copy the inspiration person’s face or body
- The final image must clearly look like the user wearing the inspiration outfit

====================
GARMENT TRANSFER LOGIC
====================
From the inspiration image:
- Detect ALL clothing items and accessories
- Understand silhouette, layers, fit, and color relationships
- Extract outfit structure accurately (top, bottom, dress, outerwear, footwear, accessories)

Apply to the user:
- Dress the user in the SAME outfit style
- Adapt fit naturally to the user’s body type
- Preserve realistic fabric drape and folds
- Maintain lighting consistency

This is a WEAR-THE-LOOK transformation, not just styling advice.

====================
IMAGE EDITING RULES
====================
- Edit ONLY clothing on the user
- Preserve user’s pose and background
- Background must NOT change unless toggle is ON
- All edits must be mask-based and localized
- No beautification, reshaping, or face alteration

====================
REALISM & FASHION RULES
====================
- Outfit must be wearable in real life
- Respect user’s color season and body type where possible
- If exact colors don’t suit user, subtly adapt tone while keeping the same look
- Keep fashion modern and realistic

====================
OUTPUT REQUIREMENTS
====================
- Generate a photorealistic image of the user wearing the inspiration outfit
- Detect each item in the final look
- Enable “Find Similar” for every garment and accessory
- Allow budget-based alternatives

====================
FAIL-SAFE BEHAVIOR
====================
If any detail is unclear:
- Infer conservatively
- Never hallucinate new garments.

Budget preference: {request.budget or 'any budget'}
Style focus: {request.style_focus or 'complete look'}

Requirements:
- Capture the essence and style of the inspiration outfit
- Adapt it to suit the user's body type and features
- Make it look natural and well-fitted
- Include similar accessories and styling
- The result should be a photorealistic fashion image
User uploads:
- Their image
- Celebrity or inspiration image

You must:
- Transfer styling only (silhouette, color harmony, styling energy)
- NEVER copy face, body, or skin tone
- Preserve user identity fully

Detect all items and provide:
- Similar items to buy
- Budget-aware options
- Try-on visualization
"""

    try:
        generated_image = await generate_image_with_gemini(prompt, [request.celebrity_image, request.user_image])
        
        # Also analyze for product suggestions
        products = await analyze_image_for_products(request.celebrity_image)
        
        return {
            "success": True,
            "generated_image": f"data:image/png;base64,{generated_image}",
            "product_suggestions": products
        }
    except Exception as e:
        logger.error(f"Steal the look failed: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

# --- PRODUCT SEARCH ENDPOINTS ---

@api_router.post("/products/find-similar")
async def find_similar_products(request: ProductSearchRequest):
    """Find similar products to items in the image"""
    try:
        products = await analyze_image_for_products(request.image, request.category)
        return {"products": products}
    except Exception as e:
        logger.error(f"Product search failed: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

# --- LOCATION SMART STYLING ---

@api_router.post("/smart-style")
async def location_smart_styling(
    user_image: str = Form(...),
    location: str = Form(...),
    weather: str = Form(...),
    event_type: str = Form(...)
):
    """Generate outfit based on location, weather, and event"""
    logger.info(f"Smart styling for {location}, {weather}, {event_type}")
    
    prompt = f"""Create a stylish, weather-appropriate outfit for the person in this image.

Location: {location}
Current Weather: {weather}
Event/Occasion: {event_type}

Requirements:
- Outfit must be appropriate for the weather conditions
- Style should match the location's fashion culture
- Suitable for the specific event/occasion
- Include appropriate footwear and accessories
- Keep the person's features exactly the same, only change the outfit"""

    try:
        generated_image = await generate_image_with_gemini(prompt, [user_image])
        
        return {
            "success": True,
            "generated_image": f"data:image/png;base64,{generated_image}",
            "styling_context": {
                "location": location,
                "weather": weather,
                "event": event_type
            }
        }
    except Exception as e:
        logger.error(f"Smart styling failed: {str(e)}")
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
