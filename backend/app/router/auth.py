from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session
from datetime import datetime, timedelta
from typing import Annotated

from ..db.session import get_db
from ..schemas.auth import (
    Token, UserCreate, VerifyCode, LoginWithCode, 
    VerificationCodeSent, Login, SendCodeRequest,
    UserMe, UpdatePassword, ResetPassword
)
from ..utils.security import (
    authenticate_user,
    create_access_token,
    get_password_hash,
    verify_code,
    delete_verification_code,
    get_current_user,
    verify_password
)
from ..model.user import User
from ..utils.email import send_verification_email

router = APIRouter(prefix="/auth", tags=["auth"])

@router.post("/register", response_model=VerificationCodeSent)
async def register(
    user: UserCreate,
    db: Session = Depends(get_db)
):
    # Check if email or username already exists
    db_user = db.query(User).filter(
        (User.email == user.email) | (User.username == user.username)
    ).first()
    if db_user:
        if db_user.email == user.email:
            raise HTTPException(status_code=400, detail="Email already registered")
        else:
            raise HTTPException(status_code=400, detail="Username already taken")
    
    # Create new user
    hashed_password = get_password_hash(user.password)
    db_user = User(
        email=user.email,
        hashed_password=hashed_password,
        username=user.username
    )
    db.add(db_user)
    db.commit()
    db.refresh(db_user)
    
    # Generate and send verification code
    await send_verification_email(db_user.email)
    db.commit()

    return {"message": "Verification code sent"}

@router.post("/verify", response_model=Token)
async def verify_code(
    verify_data: VerifyCode,
    db: Session = Depends(get_db)
):
    user = db.query(User).filter(User.email == verify_data.email).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    if not verify_code(user.email, verify_data.code):
        raise HTTPException(status_code=400, detail="Invalid verification code")
    
    # Mark user as verified
    user.is_active = True
    delete_verification_code(user.email)
    db.commit()

    # Generate access token
    access_token = create_access_token(data={"sub": user.email})
    return {"access_token": access_token, "token_type": "bearer"}

@router.post("/login", response_model=Token)
async def login(
    login_data: Login,
    db: Session = Depends(get_db)
):
    user = authenticate_user(db, login_data.email, login_data.password)
    if not user:
        raise HTTPException(
            status_code=401,
            detail="Incorrect username or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    if not user.is_active:
        raise HTTPException(
            status_code=403,
            detail="Account not verified",
        )
    access_token = create_access_token(data={"sub": user.email})
    return {"access_token": access_token, "token_type": "bearer"}

@router.post("/send-code")
async def send_code(
    request: SendCodeRequest,
    db: Session = Depends(get_db)
):
    email = request.email
    user = db.query(User).filter(User.email == email).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    # Send verification code
    await send_verification_email(email)
    return {"message": "Verification code sent"}

@router.post("/login-with-code", response_model=Token)
async def login_with_code(
    login_data: LoginWithCode,
    db: Session = Depends(get_db)
):
    user = db.query(User).filter(User.email == login_data.email).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    if not verify_code(user.email, login_data.code):
        raise HTTPException(status_code=400, detail="Invalid verification code")
    
    # Generate access token
    access_token = create_access_token(data={"sub": user.email})
    return {"access_token": access_token, "token_type": "bearer"}

@router.get("/me", response_model=UserMe)
async def get_current_user_info(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    return {
        "username": current_user.username,
        "email": current_user.email,
        "created_at": current_user.created_at
    }

@router.put("/update-password")
async def update_password(
    password_data: UpdatePassword,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if not verify_password(password_data.old_password, current_user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect old password"
        )
    
    current_user.hashed_password = get_password_hash(password_data.new_password)
    db.commit()
    return {"message": "Password updated successfully"}

@router.post("/reset-password")
async def reset_password(
    reset_data: ResetPassword,
    db: Session = Depends(get_db)
):
    user = db.query(User).filter(User.email == reset_data.email).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    if not verify_code(reset_data.email, reset_data.code):
        raise HTTPException(status_code=400, detail="Invalid verification code")
    
    user.hashed_password = get_password_hash(reset_data.new_password)
    delete_verification_code(reset_data.email)
    db.commit()
    return {"message": "Password reset successfully"}


@router.post("/token")
async def auth_token(
    login_data: OAuth2PasswordRequestForm = Depends(),
    db: Session = Depends(get_db)
):
    print(login_data)
    user = authenticate_user(db, login_data.username, login_data.password)
    if not user:
        raise HTTPException(
            status_code=401,
            detail="Incorrect username or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    if not user.is_active:
        raise HTTPException(
            status_code=403,
            detail="Account not verified",
        )
    access_token = create_access_token(data={"sub": user.email})
    return {"access_token": access_token, "token_type": "bearer"}