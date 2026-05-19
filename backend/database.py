from sqlalchemy import create_engine, Column, Integer, String, Numeric, UniqueConstraint, DateTime, Text, Boolean
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker
from datetime import datetime

from config import DATABASE_URL

# Create engine
engine = create_engine(DATABASE_URL, echo=True)

# Create session
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# Base class for models
Base = declarative_base()

# User model
class User(Base):
    __tablename__ = "users"
    
    id = Column(Integer, primary_key=True, autoincrement=True)
    username = Column(String(50), unique=True, nullable=False)
    email = Column(String(100), unique=True, nullable=False)
    password_hash = Column(String(255), nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)

# Expense model
class Expense(Base):
    __tablename__ = "expenses"
    
    id = Column(Integer, primary_key=True, autoincrement=True)
    user_id = Column(Integer, nullable=False)  # Which user this expense belongs to
    year = Column(Integer, nullable=False)
    month = Column(Integer, nullable=False)
    date = Column(Integer, nullable=False)  # day of month (1-31)
    category = Column(String(50), nullable=False)
    amount = Column(Numeric(10, 2), nullable=False, default=0)
    description = Column(String(255), nullable=False)  # Required: what was purchased
    payment_source = Column(String(50), nullable=False)  # "bank_X" or "cash" - REQUIRED
    
    # No unique constraint - allows multiple expenses per day per category

# Income model
class Income(Base):
    __tablename__ = "income"
    
    id = Column(Integer, primary_key=True, autoincrement=True)
    user_id = Column(Integer, nullable=False)  # Which user this income belongs to
    year = Column(Integer, nullable=False)
    month = Column(Integer, nullable=False)
    amount = Column(Numeric(10, 2), nullable=False, default=0)
    description = Column(String(255), nullable=False)  # Required: "Salary", "Gift", etc.
    bank_id = Column(Integer, nullable=False)  # Required: which bank received income
    
    # No unique constraint - allows multiple income entries per month

# Bank model
class Bank(Base):
    __tablename__ = "banks"
    
    id = Column(Integer, primary_key=True, autoincrement=True)
    user_id = Column(Integer, nullable=False)  # Which user this bank belongs to
    name = Column(String(100), nullable=False)  # e.g., "ICICI", "SBI"
    balance = Column(Numeric(12, 2), nullable=False, default=0)  # Current balance

# Cash balance tracking
class CashBalance(Base):
    __tablename__ = "cash_balance"
    
    id = Column(Integer, primary_key=True, autoincrement=True)
    user_id = Column(Integer, unique=True, nullable=False)  # One cash balance per user
    balance = Column(Numeric(12, 2), nullable=False, default=0)  # Current cash on hand

# Cash withdrawal transactions
class Withdrawal(Base):
    __tablename__ = "withdrawals"
    
    id = Column(Integer, primary_key=True, autoincrement=True)
    user_id = Column(Integer, nullable=False)  # Which user this withdrawal belongs to
    year = Column(Integer, nullable=False)
    month = Column(Integer, nullable=False)
    date = Column(Integer, nullable=False)
    amount = Column(Numeric(10, 2), nullable=False)
    bank_id = Column(Integer, nullable=False)  # Which bank withdrawn from
    description = Column(String(255), nullable=True)  # Optional note


class OTPCode(Base):
    __tablename__ = "otp_codes"

    id = Column(Integer, primary_key=True, autoincrement=True)
    token = Column(String(128), unique=True, nullable=False, index=True)
    email = Column(String(100), nullable=False)
    purpose = Column(String(32), nullable=False)
    code = Column(String(128), nullable=False)
    expires_at = Column(DateTime, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    consumed = Column(Boolean, default=False, nullable=False)
    attempts = Column(Integer, default=0, nullable=False)
    payload = Column(Text, nullable=True)
    user_id = Column(Integer, nullable=True)

# Savings model for tracking SIPs, stocks, and monthly savings
class Saving(Base):
    __tablename__ = "savings"
    
    id = Column(Integer, primary_key=True, autoincrement=True)
    user_id = Column(Integer, nullable=False)  # Which user this saving belongs to
    saving_type = Column(String(50), nullable=False)  # "SIP", "Stock", "Fixed Deposit", "Crypto", etc.
    name = Column(String(100), nullable=False)  # e.g., "ICICI SIP", "Apple Stock"
    amount = Column(Numeric(12, 2), nullable=False)  # Current value/amount invested
    monthly_contribution = Column(Numeric(10, 2), nullable=True)  # For SIPs
    bank_id = Column(Integer, nullable=True)  # Which bank the SIP is linked to (for SIPs)
    sip_day = Column(Integer, nullable=True)  # Day of month for recurring SIP (1-28)
    purchase_date = Column(DateTime, nullable=True)  # Date of purchase
    description = Column(String(255), nullable=True)  # Additional notes
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

# SIP Payment History - track when SIPs are paid from bank
class SIPPayment(Base):
    __tablename__ = "sip_payments"
    
    id = Column(Integer, primary_key=True, autoincrement=True)
    user_id = Column(Integer, nullable=False)
    saving_id = Column(Integer, nullable=False)  # Which SIP this payment belongs to
    bank_id = Column(Integer, nullable=False)  # Which bank was debited
    year = Column(Integer, nullable=False)
    month = Column(Integer, nullable=False)
    date = Column(Integer, nullable=False)
    amount = Column(Numeric(10, 2), nullable=False)  # Amount deducted
    status = Column(String(50), nullable=False, default='completed')  # "completed", "pending", "failed"
    description = Column(String(255), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

# Create all tables
def init_db():
    Base.metadata.create_all(bind=engine)

# Dependency to get DB session
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
