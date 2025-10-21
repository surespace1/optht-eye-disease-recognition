from pydantic_settings import BaseSettings
import os

class Settings(BaseSettings):
    PROJECT_NAME: str = "眼底医学影像识别"
    PROJECT_DESCRIPTION: str = "A simple FastAPI project"
    PROJECT_VERSION: str = "0.1.0"

    SECRET_KEY: str = "1234567"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30
    DATABASE_URL: str

    # Redis settings
    redis_host: str = "localhost"
    redis_port: int = 6379
    redis_db: int = 0

    # Email settings
    SMTP_SERVER: str = "smtp.qq.com"
    SMTP_PORT: int = 465
    SMTP_USER: str
    SMTP_PASSWORD: str
    EMAIL_FROM: str
    EMAIL_TEMPLATE: str = "您的验证码是：{code}，有效期10分钟"

    class Config:
        env_file = r"/home/ai/python/optht/backend/.env"

    @property
    def async_database_url(self):
        return self.DATABASE_URL

    @property
    def upload_dir(self):
        """返回上传目录的绝对路径"""
        return os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), 'uploads')

settings = Settings()
