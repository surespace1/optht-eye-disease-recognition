#!/usr/bin/env python3
"""
Database initialization script
"""
import os
import sys
from alembic import command
from alembic.config import Config
from sqlalchemy import create_engine

# Add project root to path
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.core.config import settings
from app.db.base import Base
from app.db.session import engine, SessionLocal
from app.model.user import User  # noqa: F401

def init_db() -> None:
    """
    Initialize database tables and run migrations
    """
    # Create all tables
    Base.metadata.create_all(bind=engine)
    print("Database tables created successfully")

if __name__ == "__main__":
    init_db()
