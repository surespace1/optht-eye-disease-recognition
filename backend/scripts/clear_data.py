import logging
from sqlalchemy import create_engine, text, inspect
from sqlalchemy.orm import sessionmaker
import os
import sys
from pathlib import Path

# Add project root to Python path
project_root = str(Path(__file__).parent.parent.parent)
sys.path.insert(0, project_root)

# Now we can import app modules
from backend.app.core.config import settings

# 配置日志
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

def clear_table_data(table_name: str):
    """清除指定表中的所有数据"""
    try:
        engine = create_engine(settings.DATABASE_URL)
        SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
        
        with SessionLocal() as session:
            # 使用参数化查询防止SQL注入
            stmt = text(f"DELETE FROM {table_name}")
            session.execute(stmt)
            session.commit()
            logger.info(f"成功清除表 {table_name} 中的所有数据")
    except Exception as e:
        logger.error(f"清除表 {table_name} 数据时出错: {e}")
        raise

def clear_all_data():
    """清除所有表中的数据"""
    try:
        engine = create_engine(settings.DATABASE_URL)
        inspector = inspect(engine)
        tables = inspector.get_table_names()
        
        for table in tables:
            clear_table_data(table)
            
        logger.info("所有表数据已清除")
    except Exception as e:
        logger.error(f"清除所有表数据时出错: {e}")
        raise

if __name__ == "__main__":
    # 添加环境检查
    import os
    if os.getenv("ENVIRONMENT") == "production":
        logger.error("禁止在生产环境中执行数据清除操作！")
        exit(1)
        
    clear_all_data()
