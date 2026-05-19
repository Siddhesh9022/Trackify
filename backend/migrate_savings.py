"""
Migration script to add bank_id and sip_day columns to savings table
"""
from database import engine, SessionLocal
from sqlalchemy import text
import logging

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

def migrate():
    """Add new columns to savings table"""
    db = SessionLocal()
    try:
        # Check if columns exist
        with engine.connect() as connection:
            # Get existing columns
            result = connection.execute(text("DESCRIBE savings")).fetchall()
            column_names = [row[0] for row in result]
            
            logger.info(f"Current columns: {column_names}")
            
            # Add bank_id column if it doesn't exist
            if 'bank_id' not in column_names:
                logger.info("Adding bank_id column...")
                connection.execute(text("ALTER TABLE savings ADD COLUMN bank_id INT NULL"))
                connection.commit()
                logger.info("✓ bank_id column added")
            else:
                logger.info("✓ bank_id column already exists")
            
            # Add sip_day column if it doesn't exist
            if 'sip_day' not in column_names:
                logger.info("Adding sip_day column...")
                connection.execute(text("ALTER TABLE savings ADD COLUMN sip_day INT NULL"))
                connection.commit()
                logger.info("✓ sip_day column added")
            else:
                logger.info("✓ sip_day column already exists")
            
            logger.info("Migration completed successfully!")
            
    except Exception as e:
        logger.error(f"Migration failed: {str(e)}")
        raise
    finally:
        db.close()

if __name__ == "__main__":
    migrate()
