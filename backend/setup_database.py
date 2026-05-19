# Create Money_Track Database
import pymysql

try:
    # Connect without specifying database
    connection = pymysql.connect(
        host='localhost',
        user='root',
        password='123456789'
    )
    
    cursor = connection.cursor()
    
    # Create database if it doesn't exist
    cursor.execute("CREATE DATABASE IF NOT EXISTS Money_Track")
    print("✅ Database 'Money_Track' created successfully!")
    
    # Verify
    cursor.execute("SHOW DATABASES LIKE 'Money_Track'")
    result = cursor.fetchone()
    if result:
        print("✅ Database verified!")
    
    cursor.close()
    connection.close()
    
except Exception as e:
    print(f"❌ Error: {e}")
    print("\nPlease ensure MySQL server is running and credentials are correct.")
