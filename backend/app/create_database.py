import logging
from sqlalchemy import inspect, create_engine
from .db.base import Base
# 配置日志
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

from .core.config import settings
# 创建数据库连接
engine = create_engine(settings.DATABASE_URL)

def check_database_health():
    """检查数据库连接是否正常"""
    try:
        with engine.connect() as conn:
            # 使用 text() 包装 SQL 语句以兼容 SQLAlchemy 2.0
            from sqlalchemy import text
            conn.execute(text("SELECT 1"))
        return True
    except Exception as e:
        logger.error(f"数据库连接检查失败: {str(e)}")
        logger.debug(f"详细错误信息: {e.__class__.__name__}: {str(e)}")
        return False

def get_database_version():
    """获取数据库版本"""
    try:
        with engine.connect() as conn:
            from sqlalchemy import text
            result = conn.execute(text("SELECT VERSION()"))
            return result.scalar()
    except Exception as e:
        logger.error(f"获取数据库版本失败: {e}")
        return None


# 导入表模型
from .model.user import User
from .model.history import History
def check_table_exists(table_name):
    """检查表是否存在"""
    inspector = inspect(engine)
    return table_name in inspector.get_table_names()

def drop_tables():
    """删除所有表"""
    try:
        logger.info("开始删除所有表...")
        inspector = inspect(engine)
        existing_tables = inspector.get_table_names()
        if existing_tables:
            logger.info(f"检测到以下现有表: {existing_tables}")
            with engine.begin() as connection:
                Base.metadata.drop_all(bind=connection)
            logger.info("所有表已删除")
        else:
            logger.info("数据库中没有表，无需删除")
    except Exception as e:
        logger.error(f"删除表时发生错误: {e}")
        raise

def create_tables():
    """创建所有表"""
    try:
        logger.info("开始创建数据库表...")
        tables = Base.metadata.tables
        logger.info(f"检测到以下表定义: {list(tables.keys())}")
        with engine.begin() as connection:
            Base.metadata.create_all(bind=connection)
        logger.info("所有表创建完成")
        logger.info("当前数据库中的表: %s", inspect(engine).get_table_names())
    except Exception as e:
        logger.error(f"创建表时发生错误: {e}")
        raise

def initialize_database():
    """初始化数据库"""
    import os
    
    # 环境检查
    if os.getenv("ENVIRONMENT") == "production":
        logger.error("禁止在生产环境中执行数据库初始化操作！")
        return False
        
    # 确认提示
    logger.warning("警告：此操作将删除所有表并重建数据库结构！")
    confirm = input("确认要继续吗？(yes/no): ")
    if confirm.lower() != "yes":
        logger.info("操作已取消")
        return False
    
    logger.info("开始初始化数据库...")
    
    # 检查数据库连接
    if not check_database_health():
        logger.error("数据库连接检查失败，无法继续初始化")
        return False
        
    # 获取并记录数据库版本
    db_version = get_database_version()
    if db_version:
        logger.info(f"当前数据库版本: {db_version}")
    
    # 备份提示
    logger.warning("建议在执行前备份数据库！")
    
    # 删除并重建表结构
    drop_tables()
    create_tables()
    
    logger.info("数据库初始化完成")
    return True


if __name__ == "__main__":
    initialize_database()
