import sys
import os
sys.path.append(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import create_engine
from .core.config import settings
from .db.base import Base
from .db.session import engine
from .router import auth, image

engine = create_engine(settings.DATABASE_URL)

app = FastAPI(title=settings.PROJECT_NAME,
              description=settings.PROJECT_DESCRIPTION, 
              version=settings.PROJECT_VERSION)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("startup")
def startup():
    # Create database tables
    Base.metadata.create_all(bind=engine)

app.include_router(auth.router)
app.include_router(image.router)

@app.get("/")
def read_root():
    return {"message": "经典的hello world"}
