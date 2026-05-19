#!/usr/bin/env python
"""Quick migration to add bank_id and sip_day to savings table"""

from database import engine
from sqlalchemy import text

print("Starting migration...")

try:
    with engine.connect() as conn:
        # Get current columns
        result = conn.execute(text('DESCRIBE savings'))
        cols = [row[0] for row in result.fetchall()]
        print(f"Current columns: {cols}")
        
        # Add bank_id if missing
        if 'bank_id' not in cols:
            print("Adding bank_id column...")
            conn.execute(text('ALTER TABLE savings ADD COLUMN bank_id INT NULL'))
            conn.commit()
            print("✓ bank_id added successfully")
        else:
            print("✓ bank_id already exists")
        
        # Add sip_day if missing  
        if 'sip_day' not in cols:
            print("Adding sip_day column...")
            conn.execute(text('ALTER TABLE savings ADD COLUMN sip_day INT NULL'))
            conn.commit()
            print("✓ sip_day added successfully")
        else:
            print("✓ sip_day already exists")
            
    print("\n✓ Migration completed successfully!")
    
except Exception as e:
    print(f"✗ Migration failed: {e}")
    import traceback
    traceback.print_exc()
