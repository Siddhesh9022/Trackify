@app.post("/income/add")
def add_income(income: IncomeEntry, db: Session = Depends(get_db)):
    """Add income to specified bank"""
    # Validate bank exists
    bank = db.query(Bank).filter(Bank.id == income.bank_id).first()
    if not bank:
        raise HTTPException(status_code=404, detail="Bank not found")
    
    # Add to bank balance
    bank.balance += Decimal(str(income.amount))
    
    # Create income record
    new_income = Income(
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

@app.post("/withdrawal/add")
def add_withdrawal(withdrawal: WithdrawalEntry, db: Session = Depends(get_db)):
    """Withdraw cash from bank"""
    # Validate bank
    bank = db.query(Bank).filter(Bank.id == withdrawal.bank_id).first()
    if not bank:
        raise HTTPException(status_code=404, detail="Bank not found")
    
    # Check sufficient balance
    if bank.balance < Decimal(str(withdrawal.amount)):
        raise HTTPException(status_code=400, detail=f"Insufficient balance in {bank.name}")
    
    # Deduct from bank
    bank.balance -= Decimal(str(withdrawal.amount))
    
    # Add to cash
    cash = db.query(CashBalance).first()
    if not cash:
        cash = CashBalance(balance=Decimal(str(withdrawal.amount)))
        db.add(cash)
    else:
        cash.balance += Decimal(str(withdrawal.amount))
    
    # Record withdrawal
    new_withdrawal = Withdrawal(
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
def get_cash_balance(db: Session = Depends(get_db)):
    """Get current cash balance"""
    cash = db.query(CashBalance).first()
    if not cash:
        return CashBalanceResponse(balance=0.0)
    return CashBalanceResponse(balance=float(cash.balance))

@app.get("/withdrawals/{year}/{month}")
def get_withdrawals(year: int, month: int, db: Session = Depends(get_db)):
    """Get all withdrawals for a month"""
    withdrawals = db.query(Withdrawal).filter(
        Withdrawal.year == year,
        Withdrawal.month == month
    ).all()
    
    withdrawal_list = []
    for w in withdrawals:
        bank = db.query(Bank).filter(Bank.id == w.bank_id).first()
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
