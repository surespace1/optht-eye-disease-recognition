from datetime import datetime
from sqlalchemy import Column, Integer, String, Float, DateTime, ForeignKey, JSON, Text
from sqlalchemy.dialects.mysql import LONGTEXT
from sqlalchemy.orm import relationship
from ..db.base import Base

from datetime import datetime, timezone, timedelta

def generate_analysis_time():
    """获取当前北京时间"""
    utc_now = datetime.now(timezone.utc)
    beijing_tz = timezone(timedelta(hours=8))
    beijing_now = utc_now.astimezone(beijing_tz)
    return beijing_now

class History(Base):
    __tablename__ = "history"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("user.id"))
    analysis_time = Column(DateTime, default=generate_analysis_time(), comment="分析时间")
    file_name = Column(String(255), comment="文件的名字")
    image_path = Column(String(1024), comment="文件系统中图片的存储路径")
    analysis_data = Column(JSON, comment="完整分析数据")

    user = relationship("User", back_populates="histories")

    def __repr__(self):
        return f"<History {self.id} - 文件名：{self.file_name} - 分析结果数据：{self.analysis_data}>"
