from sqlalchemy import create_engine, text

def test_connection():
    DATABASE_URL = "mysql+pymysql://optht:123456@132.232.84.248:13306/optht"
    try:
        engine = create_engine(DATABASE_URL)
        with engine.connect() as conn:
            print("Successfully connected to database!")
            # Modify history table image column to LONGTEXT
            conn.execute(text("ALTER TABLE history MODIFY COLUMN image LONGTEXT"))
            print("Successfully modified history.image to LONGTEXT")
    except Exception as e:
        print(f"Database operation failed: {e}")

if __name__ == "__main__":
    test_connection()
