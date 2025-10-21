from datetime import datetime, timedelta
from typing import Optional
import bcrypt
import redis
from jose import JWTError, jwt
from fastapi.security import OAuth2PasswordBearer
from fastapi import Depends, HTTPException, status
from sqlalchemy.orm import Session
import os

from ..core.config import settings
from ..db.session import get_db
from ..model.user import User

# Redis client
redis_client = redis.Redis(
    host=os.getenv('REDIS_HOST', 'localhost'),
    port=int(os.getenv('REDIS_PORT', 6379)),
    db=int(os.getenv('REDIS_DB', 0)),
    decode_responses=True
)

def store_verification_code(email: str, code: str, expire: int = 600) -> bool:
    """Store verification code in Redis with expiration time
    
    Args:
        email: User's email as key
        code: Verification code
        expire: Expiration time in seconds (default: 600)
    
    Returns:
        True if stored successfully
    """
    try:
        redis_client.setex(f"verification:{email}", expire, code)
        return True
    except Exception:
        return False

def verify_code(email: str, code: str) -> bool:
    """Verify the code from Redis
    
    Args:
        email: User's email
        code: Code to verify
    
    Returns:
        True if code matches and not expired
    """
    stored_code = redis_client.get(f"verification:{email}")
    return stored_code == code

def delete_verification_code(email: str) -> None:
    """Delete verification code from Redis
    
    Args:
        email: User's email
    """
    redis_client.delete(f"verification:{email}")

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="auth/token")

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return bcrypt.checkpw(plain_password.encode('utf-8'), hashed_password.encode('utf-8'))

def get_password_hash(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def authenticate_user(db: Session, username: str, password: str) -> Optional[User]:
    user = db.query(User).filter(User.email == username).first()
    if not user:
        return None
    if not verify_password(password, user.hashed_password):
        return None
    return user

def create_access_token(data: dict, expires_delta: Optional[timedelta] = None):
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.utcnow() + expires_delta
    else:
        expire = datetime.utcnow() + timedelta(minutes=15)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, settings.SECRET_KEY, algorithm=settings.ALGORITHM)
    return encoded_jwt

def generate_code(length: int = 6) -> str:
    """Generate a random alphanumeric code.
    
    Args:
        length: Length of the code to generate (default: 6)
    
    Returns:
        Random string containing uppercase letters and digits
    """
    import random
    import string
    chars = string.ascii_uppercase + string.digits
    return ''.join(random.SystemRandom().choice(chars) for _ in range(length))

async def get_current_user(
    token: str = Depends(oauth2_scheme),
    db: Session = Depends(get_db)
) -> User:
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="无法验证凭据",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        print(token)
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
        username: str = payload.get("sub")
        if username is None:
            raise credentials_exception
    except JWTError:
        raise credentials_exception
    
    user = db.query(User).filter(User.email == username).first()
    if user is None:
        raise credentials_exception
    return user
