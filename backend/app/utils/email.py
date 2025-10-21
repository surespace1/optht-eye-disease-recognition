import aiosmtplib
from email.message import EmailMessage
from ..core.config import settings
from .security import store_verification_code, generate_code

async def send_verification_email(email: str):
    """Send verification email with code stored in Redis
    
    Args:
        email: User's email address
    
    Returns:
        True if email sent and code stored successfully
    """
    code = generate_code()
    if not store_verification_code(email, code):
        return False
        
    msg = EmailMessage()
    msg["From"] = settings.EMAIL_FROM
    msg["To"] = email
    msg["Subject"] = "邮箱验证码"
    msg.set_content(settings.EMAIL_TEMPLATE.format(code=code))

    await aiosmtplib.send(
        msg,
        hostname="smtp.qq.com",
        port=465,
        username=settings.SMTP_USER,
        password=settings.SMTP_PASSWORD,
        use_tls=True
    )
