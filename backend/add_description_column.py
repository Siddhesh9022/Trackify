# Add description column to expenses table
import pymysql

try:
    connection = pymysql.connect(
        host='localhost',
        user='root',
        password='123456789',
        database='Money_Track'
    )
    
    cursor = connection.cursor()
    
    # Check if column exists
    cursor.execute("SHOW COLUMNS FROM expenses LIKE 'description'")
    result = cursor.fetchone()
    
    if not result:
        # Add description column
        cursor.execute("ALTER TABLE expenses ADD COLUMN description VARCHAR(255) NULL")
        connection.commit()
        print("✅ Description column added successfully!")
    else:
        print("✅ Description column already exists!")
    
    cursor.close()
    connection.close()
    
except Exception as e:
    print(f"❌ Error: {e}")
