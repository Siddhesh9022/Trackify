from fastapi import FastAPI, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, StreamingResponse
from sqlalchemy.orm import Session
from sqlalchemy import func
from typing import List
import calendar
from datetime import datetime
from decimal import Decimal
import os
import io
import csv
import json
import logging

# Setup logging
logging.basicConfig(level=logging.DEBUG)
logger = logging.getLogger(__name__)

from database import (
    get_db,
    init_db,
    Expense,
    Income,
    Bank,
    CashBalance,
    Withdrawal,
    User,
    OTPCode,
    Saving,
    SIPPayment,
)
from models import (
    ExpenseEntry, IncomeEntry, MonthRequest, ExpenseResponse,
    MonthlySummary, SuccessResponse, BankEntry, BankResponse, BankSummary,
    WithdrawalEntry, WithdrawalResponse, CashBalanceResponse,
    SavingEntry, SavingResponse, SavingsSummary,
    SIPPaymentEntry, SIPPaymentResponse,
    UserCreate, UserLogin, UserResponse,
    Token,
    ForgotPasswordRequest, ResetPasswordRequest,
    OTPInitResponse, OTPVerifyRequest, ResetPasswordVerifyRequest
)
from auth import get_password_hash, verify_password, create_access_token, get_current_user_id
from otp_service import (
    PURPOSE_SIGNUP,
    PURPOSE_LOGIN,
    PURPOSE_RESET,
    create_otp,
    verify_otp,
    decode_payload,
)

# Initialize FastAPI app
app = FastAPI(title="Money Tracker API", version="2.0.0")

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize database on startup
@app.on_event("startup")
def startup_event():
    init_db()

# Default categories
DEFAULT_CATEGORIES = [
    "Food", "Travel", "Rent", "Shopping", 
    "Entertainment", "Health", "Bills", "Investment", "Other"
]

@app.get("/")
def root():
    return {"message": "Money Tracker API v2.0 with Authentication", "status": "running"}

@app.get("/categories")
def get_categories():
    """Get list of default categories"""
    return {"categories": DEFAULT_CATEGORIES}

# ============= AUTHENTICATION ENDPOINTS =============

@app.post("/auth/signup/start", response_model=OTPInitResponse)
def signup_start(user: UserCreate, db: Session = Depends(get_db)):
    """Begin signup flow by sending OTP."""
    existing_user = db.query(User).filter(User.username == user.username).first()
    if existing_user:
        raise HTTPException(status_code=400, detail="Username already registered")

    existing_email = db.query(User).filter(User.email == user.email).first()
    if existing_email:
        raise HTTPException(status_code=400, detail="Email already registered")

    if len(user.password) < 8:
        raise HTTPException(status_code=400, detail="Password must be at least 8 characters long")

    token = create_otp(
        db,
        email=user.email,
        purpose=PURPOSE_SIGNUP,
        payload={"username": user.username, "password": user.password},
    )

    return OTPInitResponse(token=token)


@app.post("/auth/signup/verify", response_model=UserResponse)
def signup_verify(request: OTPVerifyRequest, db: Session = Depends(get_db)):
    """Verify OTP and create user."""
    try:
        entry = verify_otp(
            db,
            token=request.token,
            code=request.code,
            purpose=PURPOSE_SIGNUP,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))

    payload = decode_payload(entry)
    username = payload.get("username")
    password = payload.get("password")

    if not username or not password:
        raise HTTPException(status_code=400, detail="Invalid signup payload")

    existing_user = db.query(User).filter(User.username == username).first()
    if existing_user:
        raise HTTPException(status_code=400, detail="Username already registered")

    existing_email = db.query(User).filter(User.email == entry.email).first()
    if existing_email:
        raise HTTPException(status_code=400, detail="Email already registered")

    hashed_password = get_password_hash(password[:72])
    new_user = User(
        username=username,
        email=entry.email,
        password_hash=hashed_password,
    )

    db.add(new_user)
    db.commit()
    db.refresh(new_user)

    return UserResponse(
        id=new_user.id,
        username=new_user.username,
        email=new_user.email,
        created_at=new_user.created_at.isoformat(),
    )


# ============= DIRECT LOGIN (NO OTP) =============

@app.post("/auth/login", response_model=Token)
def login_direct(user: UserLogin, db: Session = Depends(get_db)):
    """Login with email and password (no OTP required)."""
    db_user = db.query(User).filter(User.email == user.email).first()

    if not db_user or not verify_password(user.password, db_user.password_hash):
        raise HTTPException(
            status_code=401,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )

    access_token = create_access_token(data={"sub": str(db_user.id)})
    return Token(access_token=access_token, token_type="bearer")


# ============= OTP LOGIN (OPTIONAL) =============

@app.post("/auth/login/start", response_model=OTPInitResponse)
def login_start(user: UserLogin, db: Session = Depends(get_db)):
    """Begin login via OTP (optional)."""
    db_user = db.query(User).filter(User.email == user.email).first()

    if not db_user or not verify_password(user.password, db_user.password_hash):
        raise HTTPException(
            status_code=401,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )

    token = create_otp(
        db,
        email=db_user.email,
        purpose=PURPOSE_LOGIN,
        user_id=db_user.id,
    )

    return OTPInitResponse(token=token)


@app.post("/auth/login/verify", response_model=Token)
def login_verify(request: OTPVerifyRequest, db: Session = Depends(get_db)):
    """Verify OTP and issue access token."""
    try:
        entry = verify_otp(
            db,
            token=request.token,
            code=request.code,
            purpose=PURPOSE_LOGIN,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))

    user = db.query(User).filter(User.email == entry.email).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    access_token = create_access_token(data={"sub": str(user.id)})
    return Token(access_token=access_token, token_type="bearer")

@app.get("/auth/me", response_model=UserResponse)
def get_current_user(user_id: int = Depends(get_current_user_id), db: Session = Depends(get_db)):
    """Get current logged-in user info"""
    user = db.query(User).filter(User.id == user_id).first()
    
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    return UserResponse(
        id=user.id,
        username=user.username,
        email=user.email,
        created_at=user.created_at.isoformat()
    )

@app.post("/auth/forgot-password", response_model=OTPInitResponse)
def forgot_password(request: ForgotPasswordRequest, db: Session = Depends(get_db)):
    """Send OTP for password reset if email exists."""
    user = db.query(User).filter(User.email == request.email).first()

    if not user:
        # Do not reveal whether email exists
        return OTPInitResponse(token="", message="If the email exists, a code has been sent")

    token = create_otp(
        db,
        email=user.email,
        purpose=PURPOSE_RESET,
        user_id=user.id,
    )

    return OTPInitResponse(token=token, message="OTP sent to email")


@app.post("/auth/reset-password")
def reset_password(request: ResetPasswordVerifyRequest, db: Session = Depends(get_db)):
    """Reset password after OTP verification."""
    if len(request.new_password) < 8:
        raise HTTPException(status_code=400, detail="Password must be at least 8 characters long")

    try:
        entry = verify_otp(
            db,
            token=request.token,
            code=request.code,
            purpose=PURPOSE_RESET,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))

    user = db.query(User).filter(User.email == entry.email).first()

    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    user.password_hash = get_password_hash(request.new_password[:72])
    db.commit()

    return {"message": "Password reset successful"}

# ============= EXPENSE ENDPOINTS (AUTHENTICATED) =============

@app.post("/expense/add")
def add_expense(
    expense: ExpenseEntry,
    user_id: int = Depends(get_current_user_id),
    db: Session = Depends(get_db)
):
    """Add a new expense and deduct from bank or cash"""
    
    if expense.payment_source == "cash":
        cash = db.query(CashBalance).filter(CashBalance.user_id == user_id).first()
        if not cash or cash.balance < Decimal(str(expense.amount)):
            raise HTTPException(status_code=400, detail="Insufficient cash balance")
        cash.balance -= Decimal(str(expense.amount))
    else:
        if not expense.payment_source.startswith("bank_"):
            raise HTTPException(status_code=400, detail="Invalid payment source")
        
        try:
            bank_id = int(expense.payment_source.split("_")[1])
        except:
            raise HTTPException(status_code=400, detail="Invalid bank ID")
        
        bank = db.query(Bank).filter(Bank.id == bank_id, Bank.user_id == user_id).first()
        if not bank:
            raise HTTPException(status_code=404, detail="Bank not found")
        if bank.balance < Decimal(str(expense.amount)):
            raise HTTPException(status_code=400, detail=f"Insufficient balance in {bank.name}")
        
        bank.balance -= Decimal(str(expense.amount))
    
    new_expense = Expense(
        user_id=user_id,
        year=expense.year,
        month=expense.month,
        date=expense.date,
        category=expense.category,
        amount=Decimal(str(expense.amount)),
        description=expense.description,
        payment_source=expense.payment_source
    )
    db.add(new_expense)
    db.commit()
    db.refresh(new_expense)
    
    return {
        "message": "Expense added",
        "expense": ExpenseResponse(
            id=new_expense.id,
            year=new_expense.year,
            month=new_expense.month,
            date=new_expense.date,
            category=new_expense.category,
            amount=float(new_expense.amount),
            description=new_expense.description,
            payment_source=new_expense.payment_source
        )
    }

@app.delete("/expense/{expense_id}")
def delete_expense(
    expense_id: int,
    user_id: int = Depends(get_current_user_id),
    db: Session = Depends(get_db)
):
    """Delete an expense and refund to bank or cash"""
    expense = db.query(Expense).filter(
        Expense.id == expense_id,
        Expense.user_id == user_id
    ).first()
    
    if not expense:
        raise HTTPException(status_code=404, detail="Expense not found")
    
    if expense.payment_source == "cash":
        cash = db.query(CashBalance).filter(CashBalance.user_id == user_id).first()
        if cash:
            cash.balance += expense.amount
    else:
        try:
            bank_id = int(expense.payment_source.split("_")[1])
            bank = db.query(Bank).filter(Bank.id == bank_id, Bank.user_id == user_id).first()
            if bank:
                bank.balance += expense.amount
        except:
            pass
    
    db.delete(expense)
    db.commit()
    
    return {"message": "Expense deleted and amount refunded", "success": True}

@app.put("/expense/{expense_id}/update")
def update_expense(
    expense_id: int,
    expense: ExpenseEntry,
    user_id: int = Depends(get_current_user_id),
    db: Session = Depends(get_db)
):
    """Update an existing expense"""
    existing = db.query(Expense).filter(
        Expense.id == expense_id,
        Expense.user_id == user_id
    ).first()
    
    if not existing:
        raise HTTPException(status_code=404, detail="Expense not found")
    
    # Refund old payment
    if existing.payment_source == "cash":
        cash = db.query(CashBalance).filter(CashBalance.user_id == user_id).first()
        if cash:
            cash.balance += existing.amount
    else:
        try:
            old_bank_id = int(existing.payment_source.split("_")[1])
            old_bank = db.query(Bank).filter(Bank.id == old_bank_id, Bank.user_id == user_id).first()
            if old_bank:
                old_bank.balance += existing.amount
        except:
            pass
    
    # Deduct new payment
    if expense.payment_source == "cash":
        cash = db.query(CashBalance).filter(CashBalance.user_id == user_id).first()
        if not cash or cash.balance < Decimal(str(expense.amount)):
            raise HTTPException(status_code=400, detail="Insufficient cash balance")
        cash.balance -= Decimal(str(expense.amount))
    else:
        if not expense.payment_source.startswith("bank_"):
            raise HTTPException(status_code=400, detail="Invalid payment source")
        
        try:
            bank_id = int(expense.payment_source.split("_")[1])
        except:
            raise HTTPException(status_code=400, detail="Invalid bank ID")
        
        bank = db.query(Bank).filter(Bank.id == bank_id, Bank.user_id == user_id).first()
        if not bank:
            raise HTTPException(status_code=404, detail="Bank not found")
        if bank.balance < Decimal(str(expense.amount)):
            raise HTTPException(status_code=400, detail=f"Insufficient balance in {bank.name}")
        
        bank.balance -= Decimal(str(expense.amount))
    
    existing.amount = Decimal(str(expense.amount))
    existing.description = expense.description
    existing.payment_source = expense.payment_source
    
    db.commit()
    db.refresh(existing)
    
    return {
        "message": "Expense updated",
        "expense": ExpenseResponse(
            id=existing.id,
            year=existing.year,
            month=existing.month,
            date=existing.date,
            category=existing.category,
            amount=float(existing.amount),
            description=existing.description,
            payment_source=existing.payment_source
        )
    }

@app.get("/expenses/{year}/{month}/{date}/{category}")
def get_expenses_for_day_category(
    year: int,
    month: int,
    date: int,
    category: str,
    user_id: int = Depends(get_current_user_id),
    db: Session = Depends(get_db)
):
    """Get all expenses for a specific day and category"""
    expenses = db.query(Expense).filter(
        Expense.user_id == user_id,
        Expense.year == year,
        Expense.month == month,
        Expense.date == date,
        Expense.category == category
    ).all()
    
    expense_list = [
        ExpenseResponse(
            id=exp.id,
            year=exp.year,
            month=exp.month,
            date=exp.date,
            category=exp.category,
            amount=float(exp.amount),
            description=exp.description,
            payment_source=exp.payment_source
        ) for exp in expenses
    ]
    
    total = sum(float(exp.amount) for exp in expenses)
    
    return {
        "expenses": expense_list,
        "total": total,
        "count": len(expense_list)
    }

@app.get("/month/{year}/{month}")
def get_month_data(
    year: int,
    month: int,
    user_id: int = Depends(get_current_user_id),
    db: Session = Depends(get_db)
):
    """Get all expenses for a specific month (aggregated by day/category)"""
    expenses = db.query(Expense).filter(
        Expense.user_id == user_id,
        Expense.year == year,
        Expense.month == month
    ).all()
    
    incomes = db.query(Income).filter(
        Income.user_id == user_id,
        Income.year == year,
        Income.month == month
    ).all()
    total_income = sum(float(inc.amount) for inc in incomes)
    
    # Aggregate expenses by date and category
    aggregated = {}
    for exp in expenses:
        key = f"{exp.date}-{exp.category}"
        if key not in aggregated:
            aggregated[key] = {
                "date": exp.date,
                "category": exp.category,
                "total": 0,
                "count": 0
            }
        aggregated[key]["total"] += float(exp.amount)
        aggregated[key]["count"] += 1
    
    return {
        "year": year,
        "month": month,
        "days": calendar.monthrange(year, month)[1],
        "income": total_income,
        "aggregated_expenses": list(aggregated.values()),
        "categories": DEFAULT_CATEGORIES
    }

# ============= INCOME ENDPOINTS (AUTHENTICATED) =============

@app.post("/income/add")
def add_income(
    income: IncomeEntry,
    user_id: int = Depends(get_current_user_id),
    db: Session = Depends(get_db)
):
    """Add income to specified bank"""
    bank = db.query(Bank).filter(Bank.id == income.bank_id, Bank.user_id == user_id).first()
    if not bank:
        raise HTTPException(status_code=404, detail="Bank not found")
    
    bank.balance += Decimal(str(income.amount))
    
    new_income = Income(
        user_id=user_id,
        year=income.year,
        month=income.month,
        amount=Decimal(str(income.amount)),
        description=income.description,
        bank_id=income.bank_id
    )
    db.add(new_income)
    db.commit()
    db.refresh(new_income)
    
    return {
        "message": "Income added",
        "amount": float(new_income.amount),
        "bank": bank.name,
        "description": new_income.description
    }

@app.get("/income/history/{year}/{month}")
def get_income_history(
    year: int,
    month: int,
    user_id: int = Depends(get_current_user_id),
    db: Session = Depends(get_db)
):
    """Get all income entries for a month"""
    incomes = db.query(Income).filter(
        Income.user_id == user_id,
        Income.year == year,
        Income.month == month
    ).all()
    
    income_list = []
    for inc in incomes:
        bank = db.query(Bank).filter(Bank.id == inc.bank_id, Bank.user_id == user_id).first()
        income_list.append({
            "id": inc.id,
            "amount": float(inc.amount),
            "description": inc.description,
            "bank_id": inc.bank_id,
            "bank_name": bank.name if bank else "Unknown"
        })
    
    total = sum(float(inc.amount) for inc in incomes)
    
    return {
        "incomes": income_list,
        "total": total,
        "count": len(income_list)
    }

# ============= WITHDRAWAL ENDPOINTS (AUTHENTICATED) =============

@app.post("/withdrawal/add")
def add_withdrawal(
    withdrawal: WithdrawalEntry,
    user_id: int = Depends(get_current_user_id),
    db: Session = Depends(get_db)
):
    """Withdraw cash from bank"""
    bank = db.query(Bank).filter(Bank.id == withdrawal.bank_id, Bank.user_id == user_id).first()
    if not bank:
        raise HTTPException(status_code=404, detail="Bank not found")
    
    if bank.balance < Decimal(str(withdrawal.amount)):
        raise HTTPException(status_code=400, detail=f"Insufficient balance in {bank.name}")
    
    bank.balance -= Decimal(str(withdrawal.amount))
    
    cash = db.query(CashBalance).filter(CashBalance.user_id == user_id).first()
    if not cash:
        cash = CashBalance(user_id=user_id, balance=Decimal(str(withdrawal.amount)))
        db.add(cash)
    else:
        cash.balance += Decimal(str(withdrawal.amount))
    
    new_withdrawal = Withdrawal(
        user_id=user_id,
        year=withdrawal.year,
        month=withdrawal.month,
        date=withdrawal.date,
        amount=Decimal(str(withdrawal.amount)),
        bank_id=withdrawal.bank_id,
        description=withdrawal.description
    )
    db.add(new_withdrawal)
    db.commit()
    db.refresh(new_withdrawal)
    
    return {
        "message": "Cash withdrawn",
        "amount": float(new_withdrawal.amount),
        "from_bank": bank.name,
        "new_cash_balance": float(cash.balance)
    }

@app.get("/cash/balance")
def get_cash_balance(
    user_id: int = Depends(get_current_user_id),
    db: Session = Depends(get_db)
):
    """Get current cash balance"""
    cash = db.query(CashBalance).filter(CashBalance.user_id == user_id).first()
    if not cash:
        return CashBalanceResponse(balance=0.0)
    return CashBalanceResponse(balance=float(cash.balance))

@app.get("/withdrawals/{year}/{month}")
def get_withdrawals(
    year: int,
    month: int,
    user_id: int = Depends(get_current_user_id),
    db: Session = Depends(get_db)
):
    """Get all withdrawals for a month"""
    withdrawals = db.query(Withdrawal).filter(
        Withdrawal.user_id == user_id,
        Withdrawal.year == year,
        Withdrawal.month == month
    ).all()
    
    withdrawal_list = []
    for w in withdrawals:
        bank = db.query(Bank).filter(Bank.id == w.bank_id, Bank.user_id == user_id).first()
        withdrawal_list.append(WithdrawalResponse(
            id=w.id,
            year=w.year,
            month=w.month,
            date=w.date,
            amount=float(w.amount),
            bank_id=w.bank_id,
            bank_name=bank.name if bank else "Unknown",
            description=w.description or ""
        ))
    
    return {
        "withdrawals": withdrawal_list,
        "total": sum(float(w.amount) for w in withdrawals)
    }

# ============= BANK ENDPOINTS (AUTHENTICATED) =============

@app.get("/banks")
def get_banks(
    user_id: int = Depends(get_current_user_id),
    db: Session = Depends(get_db)
):
    """Get all banks with their balances"""
    banks = db.query(Bank).filter(Bank.user_id == user_id).all()
    total_balance = sum(float(bank.balance) for bank in banks)
    
    bank_list = [
        BankResponse(
            id=bank.id,
            name=bank.name,
            balance=float(bank.balance)
        ) for bank in banks
    ]
    
    return BankSummary(
        total_balance=total_balance,
        banks=bank_list
    )

@app.post("/bank/add")
def add_bank(
    bank: BankEntry,
    user_id: int = Depends(get_current_user_id),
    db: Session = Depends(get_db)
):
    """Add a new bank account"""
    existing = db.query(Bank).filter(
        Bank.name == bank.name,
        Bank.user_id == user_id
    ).first()
    
    if existing:
        return {"message": "Bank already exists", "success": False}
    
    new_bank = Bank(
        user_id=user_id,
        name=bank.name,
        balance=Decimal(str(bank.balance))
    )
    db.add(new_bank)
    db.commit()
    db.refresh(new_bank)
    
    return {
        "message": "Bank added successfully",
        "bank": BankResponse(
            id=new_bank.id,
            name=new_bank.name,
            balance=float(new_bank.balance)
        )
    }

@app.put("/bank/{bank_id}/update")
def update_bank_balance(
    bank_id: int,
    balance: float,
    user_id: int = Depends(get_current_user_id),
    db: Session = Depends(get_db)
):
    """Update bank balance"""
    bank = db.query(Bank).filter(Bank.id == bank_id, Bank.user_id == user_id).first()
    
    if not bank:
        raise HTTPException(status_code=404, detail="Bank not found")
    
    bank.balance = Decimal(str(balance))
    db.commit()
    db.refresh(bank)
    
    return {
        "message": "Bank balance updated",
        "bank": BankResponse(
            id=bank.id,
            name=bank.name,
            balance=float(bank.balance)
        )
    }

@app.delete("/bank/{bank_id}")
def delete_bank(
    bank_id: int,
    user_id: int = Depends(get_current_user_id),
    db: Session = Depends(get_db)
):
    """Delete a bank account"""
    bank = db.query(Bank).filter(Bank.id == bank_id, Bank.user_id == user_id).first()
    
    if not bank:
        raise HTTPException(status_code=404, detail="Bank not found")
    
    db.delete(bank)
    db.commit()
    
    return {"message": f"Bank '{bank.name}' deleted successfully", "success": True}

# ============= SUMMARY ENDPOINT (AUTHENTICATED) =============

@app.get("/summary/{year}/{month}")
def get_summary(
    year: int,
    month: int,
    user_id: int = Depends(get_current_user_id),
    db: Session = Depends(get_db)
):
    """Get monthly summary with totals"""
    expenses = db.query(Expense).filter(
        Expense.user_id == user_id,
        Expense.year == year,
        Expense.month == month
    ).all()
    
    incomes = db.query(Income).filter(
        Income.user_id == user_id,
        Income.year == year,
        Income.month == month
    ).all()
    
    total_income = sum(float(inc.amount) for inc in incomes)
    total_expense = sum(float(exp.amount) for exp in expenses)
    remaining = total_income - total_expense
    
    days_in_month = calendar.monthrange(year, month)[1]
    avg_daily = total_expense / days_in_month if days_in_month > 0 else 0
    
    expense_list = [
        ExpenseResponse(
            id=exp.id,
            year=exp.year,
            month=exp.month,
            date=exp.date,
            category=exp.category,
            amount=float(exp.amount),
            description=exp.description,
            payment_source=exp.payment_source
        ) for exp in expenses
    ]
    
    return MonthlySummary(
        year=year,
        month=month,
        total_income=total_income,
        total_expense=total_expense,
        remaining_balance=remaining,
        average_daily_spend=avg_daily,
        expenses=expense_list
    )


@app.get("/export/{year}/{month}")
def export_month_data(
    year: int,
    month: int,
    user_id: int = Depends(get_current_user_id),
    db: Session = Depends(get_db)
):
    """Export monthly incomes and expenses as CSV."""
    expenses = db.query(Expense).filter(
        Expense.user_id == user_id,
        Expense.year == year,
        Expense.month == month
    ).all()

    incomes = db.query(Income).filter(
        Income.user_id == user_id,
        Income.year == year,
        Income.month == month
    ).all()

    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(["Type", "Date", "Category/Bank", "Description", "Payment Source", "Amount"])

    for inc in incomes:
        bank = db.query(Bank).filter(Bank.id == inc.bank_id, Bank.user_id == user_id).first()
        date_str = f"'{inc.year:04d}-{inc.month:02d}-01"
        writer.writerow([
            "Income",
            date_str,
            bank.name if bank else "Unknown",
            inc.description,
            bank.name if bank else "",
            float(inc.amount)
        ])

    for exp in expenses:
        date_str = f"'{exp.year:04d}-{exp.month:02d}-{exp.date:02d}"
        payment_label = exp.payment_source
        if payment_label.startswith("bank_"):
            try:
                bank_id = int(payment_label.split("_")[1])
                bank = db.query(Bank).filter(Bank.id == bank_id, Bank.user_id == user_id).first()
                if bank:
                    payment_label = bank.name
            except ValueError:
                pass
        writer.writerow([
            "Expense",
            date_str,
            exp.category,
            exp.description,
            payment_label,
            float(exp.amount)
        ])

    output.seek(0)
    csv_bytes = io.BytesIO(output.getvalue().encode('utf-8-sig'))

    filename = f"money_tracker_{year}_{month}.csv"
    headers = {
        "Content-Disposition": f"attachment; filename={filename}"
    }

    return StreamingResponse(csv_bytes, media_type="text/csv", headers=headers)

# ============= SAVINGS ENDPOINTS =============

@app.get("/savings", response_model=SavingsSummary)
def get_savings(user_id: int = Depends(get_current_user_id), db: Session = Depends(get_db)):
    """Get all savings for the current user with summary"""
    savings = db.query(Saving).filter(Saving.user_id == user_id).all()
    
    total_savings = sum(float(s.amount) for s in savings)
    total_monthly = sum(float(s.monthly_contribution or 0) for s in savings)
    
    savings_by_type = {}
    for saving in savings:
        stype = saving.saving_type
        savings_by_type[stype] = savings_by_type.get(stype, 0) + float(saving.amount)
    
    return SavingsSummary(
        total_savings=total_savings,
        total_monthly_contribution=total_monthly,
        savings_count=len(savings),
        savings_by_type=savings_by_type,
        savings_list=[SavingResponse.from_orm(s) for s in savings]
    )

@app.post("/savings/add", response_model=SavingResponse)
def add_saving(saving: SavingEntry, user_id: int = Depends(get_current_user_id), db: Session = Depends(get_db)):
    """Add a new savings entry"""
    try:
        logger.info(f"Adding saving for user {user_id}: {saving.dict()}")
        
        # Validate bank_id if provided
        if saving.bank_id:
            bank = db.query(Bank).filter(Bank.id == saving.bank_id, Bank.user_id == user_id).first()
            if not bank:
                logger.error(f"Bank not found: {saving.bank_id}")
                raise HTTPException(status_code=404, detail="Bank not found")
        
        new_saving = Saving(
            user_id=user_id,
            saving_type=saving.saving_type,
            name=saving.name,
            amount=Decimal(str(saving.amount)),
            monthly_contribution=Decimal(str(saving.monthly_contribution)) if saving.monthly_contribution else None,
            bank_id=saving.bank_id,
            sip_day=saving.sip_day,
            description=saving.description,
            purchase_date=datetime.utcnow()
        )
        logger.info(f"Created new Saving object")
        
        db.add(new_saving)
        db.commit()
        db.refresh(new_saving)
        
        logger.info(f"Saved to DB with id: {new_saving.id}")
        logger.info(f"Saving details - amount: {new_saving.amount}, monthly: {new_saving.monthly_contribution}, created_at: {new_saving.created_at}")
        
        # Convert Decimal to float for response
        response_data = SavingResponse.from_orm(new_saving)
        logger.info(f"Response created successfully")
        
        return response_data
    except HTTPException as e:
        logger.error(f"HTTP Exception: {e.detail}")
        raise
    except Exception as e:
        logger.error(f"Exception in add_saving: {str(e)}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Error: {str(e)}")

@app.put("/savings/{saving_id}", response_model=SavingResponse)
def update_saving(saving_id: int, saving: SavingEntry, user_id: int = Depends(get_current_user_id), db: Session = Depends(get_db)):
    """Update an existing savings entry"""
    db_saving = db.query(Saving).filter(Saving.id == saving_id, Saving.user_id == user_id).first()
    if not db_saving:
        raise HTTPException(status_code=404, detail="Saving not found")
    
    # Validate bank_id if provided
    if saving.bank_id:
        bank = db.query(Bank).filter(Bank.id == saving.bank_id, Bank.user_id == user_id).first()
        if not bank:
            raise HTTPException(status_code=404, detail="Bank not found")
    
    db_saving.saving_type = saving.saving_type
    db_saving.name = saving.name
    db_saving.amount = saving.amount
    db_saving.monthly_contribution = saving.monthly_contribution
    db_saving.bank_id = saving.bank_id
    db_saving.sip_day = saving.sip_day
    db_saving.description = saving.description
    db_saving.updated_at = datetime.utcnow()
    
    db.commit()
    db.refresh(db_saving)
    return SavingResponse.from_orm(db_saving)

@app.delete("/savings/{saving_id}", response_model=SuccessResponse)
def delete_saving(saving_id: int, user_id: int = Depends(get_current_user_id), db: Session = Depends(get_db)):
    """Delete a savings entry"""
    db_saving = db.query(Saving).filter(Saving.id == saving_id, Saving.user_id == user_id).first()
    if not db_saving:
        raise HTTPException(status_code=404, detail="Saving not found")
    
    db.delete(db_saving)
    db.commit()
    return SuccessResponse(message="Saving deleted successfully")

# ============= SIP PAYMENT ENDPOINTS =============

@app.post("/sip-payment/record", response_model=SIPPaymentResponse)
def record_sip_payment(payment: SIPPaymentEntry, user_id: int = Depends(get_current_user_id), db: Session = Depends(get_db)):
    """Record a monthly SIP payment deduction from bank"""
    # Verify saving exists
    saving = db.query(Saving).filter(Saving.id == payment.saving_id, Saving.user_id == user_id).first()
    if not saving:
        raise HTTPException(status_code=404, detail="Saving not found")
    
    # Verify bank exists
    bank = db.query(Bank).filter(Bank.id == payment.bank_id, Bank.user_id == user_id).first()
    if not bank:
        raise HTTPException(status_code=404, detail="Bank not found")
    
    # Check if bank has sufficient balance
    if float(bank.balance) < payment.amount:
        raise HTTPException(status_code=400, detail="Insufficient bank balance for SIP payment")
    
    today = datetime.utcnow()
    
    # Create SIP payment record
    sip_payment = SIPPayment(
        user_id=user_id,
        saving_id=payment.saving_id,
        bank_id=payment.bank_id,
        year=today.year,
        month=today.month,
        date=today.day,
        amount=Decimal(str(payment.amount)),
        status='completed',
        description=payment.description
    )
    db.add(sip_payment)
    
    # Deduct from bank balance
    bank.balance = Decimal(str(float(bank.balance) - payment.amount))
    
    # Add to saving amount
    saving.amount = Decimal(str(float(saving.amount) + payment.amount))
    saving.updated_at = datetime.utcnow()
    
    db.commit()
    db.refresh(sip_payment)
    return SIPPaymentResponse.from_orm(sip_payment)

@app.get("/sip-payment/history/{saving_id}")
def get_sip_payment_history(saving_id: int, user_id: int = Depends(get_current_user_id), db: Session = Depends(get_db)):
    """Get payment history for a specific SIP"""
    # Verify saving exists
    saving = db.query(Saving).filter(Saving.id == saving_id, Saving.user_id == user_id).first()
    if not saving:
        raise HTTPException(status_code=404, detail="Saving not found")
    
    payments = db.query(SIPPayment).filter(
        SIPPayment.saving_id == saving_id,
        SIPPayment.user_id == user_id
    ).order_by(SIPPayment.created_at.desc()).all()
    
    return {
        "saving_id": saving_id,
        "total_payments": len(payments),
        "total_amount_paid": sum(float(p.amount) for p in payments),
        "payments": [SIPPaymentResponse.from_orm(p) for p in payments]
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
