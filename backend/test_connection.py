# Test MySQL Connection
import pymysql

try:
    connection = pymysql.connect(
        host='localhost',
        user='root',
        password='123456789',
        database='Money_Track'
    )
    print("✅ MySQL connection successful!")
    print(f"Server version: {connection.get_server_info()}")
    connection.close()
except Exception as e:
    print(f"❌ MySQL connection failed: {e}")
    print("\nPlease ensure:")
    print("1. MySQL server is running")
    print("2. Database 'Money_Track' exists")
    print("3. Username 'root' and password '123456789' are correct")
