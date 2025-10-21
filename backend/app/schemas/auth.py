from datetime import datetime
from pydantic import BaseModel, EmailStr

class Token(BaseModel):
    access_token: str
    token_type: str

class TokenData(BaseModel):
    email: str | None = None

class UserBase(BaseModel):
    email: EmailStr
    username: str

class UserCreate(UserBase):
    password: str

class User(UserBase):
    id: int
    is_active: bool

    class Config:
        orm_mode = True


class VerifyCode(BaseModel):
    code: str
    email: EmailStr
    created_at: datetime | None = None


class Login(BaseModel):
    email: EmailStr
    password: str

class LoginWithCode(BaseModel):
    email: EmailStr
    code: str

class VerificationCodeSent(BaseModel):
    message: str

class SendCodeRequest(BaseModel):
    email: EmailStr

class UserMe(BaseModel):
    username: str
    email: EmailStr
    created_at: datetime

class UpdatePassword(BaseModel):
    old_password: str
    new_password: str

class ResetPassword(BaseModel):
    email: EmailStr
    code: str
    new_password: str
