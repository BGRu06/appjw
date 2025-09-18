from fastapi import FastAPI, APIRouter, HTTPException, Depends, UploadFile, File
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os, logging, hashlib, jwt, asyncio, base64
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone, timedelta
from emergentintegrations.llm.chat import LlmChat, UserMessage, ImageContent
import requests
from bs4 import BeautifulSoup
import re

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# LLM Key
LLM_KEY = os.environ.get('EMERGENT_LLM_KEY')

# JWT Secret
JWT_SECRET = os.environ.get('JWT_SECRET', 'your-secret-key-change-in-production')

# Security
security = HTTPBearer()

# Create the main app without a prefix
app = FastAPI(title="Language Bridge API", version="1.0.0")

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Pydantic Models
class UserCreate(BaseModel):
    username: str
    password: str

class UserLogin(BaseModel):
    username: str
    password: str

class UserProfile(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    username: str
    personal_style: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class TranslationRequest(BaseModel):
    text: str
    from_lang: str
    to_lang: str
    
class TranslationWithImageRequest(BaseModel):
    from_lang: str
    to_lang: str
    image_base64: Optional[str] = None

class JWQuestionRequest(BaseModel):
    question: str
    response_style: Optional[str] = None

class DEXSearchRequest(BaseModel):
    word: str
    language: str

class StyleUpdateRequest(BaseModel):
    personal_style: str

class VisionRequest(BaseModel):
    image_base64: str
    task: str  # "ocr" or "identify"

# Helper Functions
def hash_password(password: str) -> str:
    return hashlib.sha256(password.encode()).hexdigest()

def create_jwt_token(user_id: str) -> str:
    payload = {
        "user_id": user_id,
        "exp": datetime.now(timezone.utc) + timedelta(days=7)
    }
    return jwt.encode(payload, JWT_SECRET, algorithm="HS256")

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        payload = jwt.decode(credentials.credentials, JWT_SECRET, algorithms=["HS256"])
        user_id = payload.get("user_id")
        if not user_id:
            raise HTTPException(status_code=401, detail="Invalid token")
        
        user = await db.users.find_one({"id": user_id})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        
        return UserProfile(**user)
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

async def scrape_jw_content(query: str, lang: str = "ro") -> str:
    """Scrape content from JW.org"""
    try:
        # Search on JW.org
        base_url = f"https://www.jw.org/{lang}/"
        search_url = f"{base_url}search/?q={query.replace(' ', '+')}"
        
        headers = {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
        }
        
        response = requests.get(search_url, headers=headers, timeout=10)
        response.raise_for_status()
        
        soup = BeautifulSoup(response.content, 'html.parser')
        
        # Extract relevant content
        content_parts = []
        
        # Look for search results
        search_results = soup.find_all('div', class_='result')
        for result in search_results[:3]:  # Get first 3 results
            title = result.find('h3')
            snippet = result.find('p')
            if title and snippet:
                content_parts.append(f"**{title.get_text().strip()}**\n{snippet.get_text().strip()}")
        
        # If no search results, try to get general content
        if not content_parts:
            articles = soup.find_all('article')[:2]
            for article in articles:
                title = article.find(['h1', 'h2', 'h3'])
                paragraphs = article.find_all('p')[:2]
                if title and paragraphs:
                    content_parts.append(f"**{title.get_text().strip()}**")
                    for p in paragraphs:
                        content_parts.append(p.get_text().strip())
        
        return "\n\n".join(content_parts) if content_parts else "Nu s-a găsit conținut relevant pe JW.org pentru această întrebare."
        
    except Exception as e:
        logger.error(f"Error scraping JW content: {e}")
        return "Eroare la accesarea conținutului JW.org. Încerc să răspund pe baza cunoștințelor generale."

# Authentication Routes
@api_router.post("/auth/register")
async def register(user_data: UserCreate):
    # Check if user exists
    existing_user = await db.users.find_one({"username": user_data.username})
    if existing_user:
        raise HTTPException(status_code=400, detail="Username already exists")
    
    # Create user
    user = UserProfile(
        username=user_data.username,
        personal_style="Răspunde într-un mod clar și prietenos, folosind exemple practice când este posibil."
    )
    
    user_dict = user.dict()
    user_dict["password_hash"] = hash_password(user_data.password)
    user_dict["created_at"] = user_dict["created_at"].isoformat()
    
    await db.users.insert_one(user_dict)
    
    token = create_jwt_token(user.id)
    return {"token": token, "user": user}

@api_router.post("/auth/login")
async def login(user_data: UserLogin):
    user = await db.users.find_one({"username": user_data.username})
    if not user or user["password_hash"] != hash_password(user_data.password):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    user_profile = UserProfile(**user)
    token = create_jwt_token(user_profile.id)
    return {"token": token, "user": user_profile}

# Translation Routes
@api_router.post("/translate/text")
async def translate_text(request: TranslationRequest, user: UserProfile = Depends(get_current_user)):
    try:
        # Create translation prompt based on language direction
        if request.from_lang == "ro" and request.to_lang == "fr":
            system_prompt = "Tu ești un translator expert română-franceză. Traduce textul dat în franceză de calitate înaltă, păstrând sensul și nuanțele. Răspunde doar cu traducerea, fără explicații suplimentare."
        elif request.from_lang == "fr" and request.to_lang == "ro":
            system_prompt = "Tu ești un translator expert franceză-română. Traduce textul dat în română de calitate înaltă, păstrând sensul și nuanțele. Răspunde doar cu traducerea, fără explicații suplimentare."
        else:
            raise HTTPException(status_code=400, detail="Supported languages: ro (română) and fr (français)")
        
        # Use GPT-5 for translation
        chat = LlmChat(
            api_key=LLM_KEY,
            session_id=f"translation-{user.id}-{uuid.uuid4()}",
            system_message=system_prompt
        ).with_model("openai", "gpt-5")
        
        message = UserMessage(text=request.text)
        response = await chat.send_message(message)
        
        # Save translation history
        translation_history = {
            "id": str(uuid.uuid4()),
            "user_id": user.id,
            "from_lang": request.from_lang,
            "to_lang": request.to_lang,
            "original_text": request.text,
            "translated_text": response,
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        await db.translations.insert_one(translation_history)
        
        return {"translated_text": response}
        
    except Exception as e:
        logger.error(f"Translation error: {e}")
        raise HTTPException(status_code=500, detail="Translation failed")

@api_router.post("/translate/image")
async def translate_image(request: TranslationWithImageRequest, user: UserProfile = Depends(get_current_user)):
    try:
        if not request.image_base64:
            raise HTTPException(status_code=400, detail="Image is required")
        
        # First, extract text from image using Vision API
        system_prompt = "Extract all text from this image. Return only the extracted text, nothing else."
        
        chat = LlmChat(
            api_key=LLM_KEY,
            session_id=f"vision-{user.id}-{uuid.uuid4()}",
            system_message=system_prompt
        ).with_model("openai", "gpt-4o")
        
        image_content = ImageContent(image_base64=request.image_base64)
        message = UserMessage(text="Extract all text from this image.", file_contents=[image_content])
        extracted_text = await chat.send_message(message)
        
        if not extracted_text.strip():
            return {"error": "No text found in image", "extracted_text": "", "translated_text": ""}
        
        # Now translate the extracted text
        if request.from_lang == "ro" and request.to_lang == "fr":
            translation_prompt = "Tu ești un translator expert română-franceză. Traduce textul dat în franceză de calitate înaltă, păstrând sensul și nuanțele. Răspunde doar cu traducerea, fără explicații suplimentare."
        elif request.from_lang == "fr" and request.to_lang == "ro":
            translation_prompt = "Tu ești un translator expert franceză-română. Traduce textul dat în română de calitate înaltă, păstrând sensul și nuanțele. Răspunde doar cu traducerea, fără explicații suplimentare."
        else:
            raise HTTPException(status_code=400, detail="Supported languages: ro (română) and fr (français)")
        
        translation_chat = LlmChat(
            api_key=LLM_KEY,
            session_id=f"translation-{user.id}-{uuid.uuid4()}",
            system_message=translation_prompt
        ).with_model("openai", "gpt-5")
        
        translation_message = UserMessage(text=extracted_text)
        translated_text = await translation_chat.send_message(translation_message)
        
        # Save to history
        translation_history = {
            "id": str(uuid.uuid4()),
            "user_id": user.id,
            "from_lang": request.from_lang,
            "to_lang": request.to_lang,
            "original_text": extracted_text,
            "translated_text": translated_text,
            "source": "image",
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        await db.translations.insert_one(translation_history)
        
        return {
            "extracted_text": extracted_text,
            "translated_text": translated_text
        }
        
    except Exception as e:
        logger.error(f"Image translation error: {e}")
        raise HTTPException(status_code=500, detail="Image translation failed")

# JW.org Question Route
@api_router.post("/jw/question")
async def jw_question(request: JWQuestionRequest, user: UserProfile = Depends(get_current_user)):
    try:
        # Ask user for response style if not provided
        if not request.response_style:
            return {
                "needs_style": True,
                "message": "În ce stil ai dori să primești răspunsul?",
                "style_options": [
                    "Formal și detaliat cu referințe biblice",
                    "Informal și prietenos",
                    "Scurt și la obiect", 
                    "Cu exemple practice din viața de zi cu zi",
                    "Stilul meu personal configurat"
                ]
            }
        
        # Determine the style to use
        if request.response_style == "Stilul meu personal configurat":
            style = user.personal_style or "Răspunde într-un mod clar și prietenos"
        else:
            style = request.response_style
        
        # Scrape JW.org content
        jw_content = await scrape_jw_content(request.question, "ro")
        
        # Create system prompt for Gemini
        system_prompt = f"""Tu ești un asistent specializat în răspunsuri bazate pe conținutul de pe JW.org. 
        Stilul de răspuns dorit: {style}
        
        Folosește conținutul furnizat de pe JW.org pentru a răspunde la întrebare în stilul specificat.
        Dacă conținutul nu acoperă întrebarea complet, menționează acest lucru și oferă un răspuns general relevant."""
        
        # Use Gemini for personalized responses
        chat = LlmChat(
            api_key=LLM_KEY,
            session_id=f"jw-{user.id}-{uuid.uuid4()}",
            system_message=system_prompt
        ).with_model("gemini", "gemini-2.5-pro")
        
        full_question = f"Întrebare: {request.question}\n\nConținut JW.org:\n{jw_content}"
        message = UserMessage(text=full_question)
        response = await chat.send_message(message)
        
        # Save question history
        question_history = {
            "id": str(uuid.uuid4()),
            "user_id": user.id,
            "question": request.question,
            "response": response,
            "style_used": style,
            "jw_content": jw_content,
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        await db.jw_questions.insert_one(question_history)
        
        return {
            "response": response,
            "style_used": style,
            "needs_style": False
        }
        
    except Exception as e:
        logger.error(f"JW question error: {e}")
        raise HTTPException(status_code=500, detail="Failed to process JW question")

# DEX Routes
@api_router.post("/dex/search")
async def dex_search(request: DEXSearchRequest, user: UserProfile = Depends(get_current_user)):
    try:
        if request.language == "ro":
            system_prompt = """Tu ești un dicționar explicativ pentru limba română. Pentru cuvântul dat:
            1. Oferă definiția clară și completă
            2. Indică categoria gramaticală (substantiv, verb, adjectiv etc.)
            3. Dă 2-3 exemple de folosire în propoziții
            4. Menționează sinonime (dacă există)
            5. Oferă 3-5 cuvinte similare sau înrudite"""
        elif request.language == "fr":
            system_prompt = """Tu ești un dicționar explicativ pentru limba franceză. Pentru cuvântul dat:
            1. Oferă definiția clară și completă în franceză
            2. Indică categoria gramaticală (nom, verbe, adjectif etc.)
            3. Dă 2-3 exemple de folosire în propoziții franceze
            4. Menționează sinonimele (dacă există)
            5. Oferă 3-5 cuvinte similare sau înrudite în franceză"""
        else:
            raise HTTPException(status_code=400, detail="Supported languages: ro, fr")
        
        chat = LlmChat(
            api_key=LLM_KEY,
            session_id=f"dex-{user.id}-{uuid.uuid4()}",
            system_message=system_prompt
        ).with_model("openai", "gpt-5")
        
        message = UserMessage(text=request.word)
        response = await chat.send_message(message)
        
        # Save search history
        search_history = {
            "id": str(uuid.uuid4()),
            "user_id": user.id,
            "word": request.word,
            "language": request.language,
            "definition": response,
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        await db.dex_searches.insert_one(search_history)
        
        return {"definition": response}
        
    except Exception as e:
        logger.error(f"DEX search error: {e}")
        raise HTTPException(status_code=500, detail="DEX search failed")

# Vision Routes
@api_router.post("/vision/identify")
async def vision_identify(request: VisionRequest, user: UserProfile = Depends(get_current_user)):
    try:
        if request.task == "identify":
            system_prompt = """Analizează această imagine și identifică obiectele principale. Pentru fiecare obiect identificat:
            1. Spune numele în română
            2. Spune numele în franceză  
            3. Oferă o scurtă descriere
            Formatează răspunsul într-un mod clar și organizat."""
        elif request.task == "ocr":
            system_prompt = "Extrage tot textul din această imagine. Returnează doar textul extras, fără alte explicații."
        else:
            raise HTTPException(status_code=400, detail="Task must be 'identify' or 'ocr'")
        
        chat = LlmChat(
            api_key=LLM_KEY,
            session_id=f"vision-{user.id}-{uuid.uuid4()}",
            system_message=system_prompt
        ).with_model("openai", "gpt-4o")
        
        image_content = ImageContent(image_base64=request.image_base64)
        message = UserMessage(text=f"Execută task-ul: {request.task}", file_contents=[image_content])
        response = await chat.send_message(message)
        
        return {"result": response}
        
    except Exception as e:
        logger.error(f"Vision processing error: {e}")
        raise HTTPException(status_code=500, detail="Vision processing failed")

# Profile Routes
@api_router.get("/profile")
async def get_profile(user: UserProfile = Depends(get_current_user)):
    return user

@api_router.put("/profile/style")
async def update_style(request: StyleUpdateRequest, user: UserProfile = Depends(get_current_user)):
    try:
        await db.users.update_one(
            {"id": user.id},
            {"$set": {"personal_style": request.personal_style}}
        )
        return {"message": "Style updated successfully", "new_style": request.personal_style}
        
    except Exception as e:
        logger.error(f"Style update error: {e}")
        raise HTTPException(status_code=500, detail="Failed to update style")

# History Routes
@api_router.get("/history/translations")
async def get_translation_history(user: UserProfile = Depends(get_current_user)):
    try:
        translations = await db.translations.find({"user_id": user.id}).sort("created_at", -1).limit(50).to_list(50)
        return translations
    except Exception as e:
        logger.error(f"Error fetching translation history: {e}")
        raise HTTPException(status_code=500, detail="Failed to fetch history")

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()