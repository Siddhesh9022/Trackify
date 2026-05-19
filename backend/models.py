from pydantic import BaseModel, field_serializer
from typing import List, Dict, Optional
from decimal import Decimal
from datetime import datetime

# Request/Response models

class ExpenseEntry(BaseModel):
    year: int
    month: int
    date: int
    category: str
    amount: float
    description: str  # Required: what was purchased
    payment_source: str  # Required: "bank_X" or "cash"

class IncomeEntry(BaseModel):
    year: int
    month: int
    amount: float
    description: str  # Required: "Salary", "Gift", etc.
    bank_id: int  # Required: which bank to deposit

class MonthRequest(BaseModel):
    year: int
    month: int

class ExpenseResponse(BaseModel):
    id: int
    year: int
    month: int
    date: int
    category: str
    amount: float
    description: str
    payment_source: str  # "bank_X" or "cash"
    
    class Config:
        from_attributes = True

class MonthlySummary(BaseModel):
    year: int
    month: int
    total_income: float
    total_expense: float
    remaining_balance: float
    average_daily_spend: float
    expenses: List[ExpenseResponse]

class SuccessResponse(BaseModel):
    message: str
    success: bool = True

class BankEntry(BaseModel):
    name: str
    balance: float

class BankResponse(BaseModel):
    id: int
    name: str
    balance: float
    
    class Config:
        from_attributes = True

class BankSummary(BaseModel):
    total_balance: float
    banks: List[BankResponse]

class WithdrawalEntry(BaseModel):
    year: int
    month: int
    date: int
    amount: float
    bank_id: int  # Required: which bank to withdraw from
    description: str = ""  # Optional note

class WithdrawalResponse(BaseModel):
    id: int
    year: int
    month: int
    date: int
    amount: float
    bank_id: int
    bank_name: str
    description: str
    
    class Config:
        from_attributes = True

class CashBalanceResponse(BaseModel):
    balance: float

# ============= SAVINGS MODELS =============

class SavingEntry(BaseModel):
    saving_type: str  # "SIP", "Stock", "Fixed Deposit", "Crypto", etc.
    name: str
    amount: float
    monthly_contribution: Optional[float] = None
    bank_id: Optional[int] = None  # Bank account for SIPs
    sip_day: Optional[int] = None  # Day of month for recurring SIP (1-28)
    description: str = ""

class SavingResponse(BaseModel):
    id: int
    saving_type: str
    name: str
    amount: float
    monthly_contribution: Optional[float] = None
    bank_id: Optional[int] = None
    sip_day: Optional[int] = None
    purchase_date: Optional[datetime] = None
    description: str
    created_at: datetime
    
    @field_serializer('amount', 'monthly_contribution')
    def serialize_decimal(self, value):
        if value is None:
            return None
        return float(value) if isinstance(value, Decimal) else value
    
    @field_serializer('purchase_date', 'created_at')
    def serialize_datetime(self, value):
        if value is None:
            return None
        return value.isoformat() if isinstance(value, datetime) else str(value)
    
    class Config:
        from_attributes = True

class SavingsSummary(BaseModel):
    total_savings: float
    total_monthly_contribution: float
    savings_count: int
    savings_by_type: Dict[str, float]
    savings_list: List[SavingResponse]

# ============= SIP PAYMENT MODELS =============

class SIPPaymentEntry(BaseModel):
    saving_id: int
    bank_id: int
    amount: float
    description: str = ""

class SIPPaymentResponse(BaseModel):
    id: int
    saving_id: int
    bank_id: int
    year: int
    month: int
    date: int
    amount: float
    status: str
    description: str
    created_at: datetime
    
    @field_serializer('amount')
    def serialize_decimal(self, value):
        if value is None:
            return None
        return float(value) if isinstance(value, Decimal) else value
    
    @field_serializer('created_at')
    def serialize_datetime(self, value):
        return value.isoformat() if isinstance(value, datetime) else str(value)
    
    class Config:
        from_attributes = True

# ============= AUTH MODELS =============

class UserCreate(BaseModel):
    username: str
    email: str
    password: str

class UserLogin(BaseModel):
    email: str
    password: str

class UserResponse(BaseModel):
    id: int
    username: str
    email: str
    created_at: datetime
    
    @field_serializer('created_at')
    def serialize_datetime(self, value):
        return value.isoformat() if isinstance(value, datetime) else str(value)
    
    class Config:
        from_attributes = True

class Token(BaseModel):
    access_token: str
    token_type: str

class ForgotPasswordRequest(BaseModel):
    email: str

class ResetPasswordRequest(BaseModel):
    email: str
    new_password: str

class OTPRequest(BaseModel):
    email: str
    purpose: str
    payload: Dict = {}

class OTPVerifyRequest(BaseModel):
    token: str
    code: str
    purpose: str

class OTPInitResponse(BaseModel):
    token: str
    message: str = "OTP sent to email"
    expires_in: int = 600

class ResetPasswordVerifyRequest(BaseModel):
    token: str
    code: str
    new_password: str
