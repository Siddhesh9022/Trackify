@app.put("/expense/{expense_id}/update")
def update_expense(expense_id: int, expense: ExpenseEntry, db: Session = Depends(get_db)):
    """Update an existing expense"""
    existing = db.query(Expense).filter(Expense.id == expense_id).first()
    
    if not existing:
        raise HTTPException(status_code=404, detail="Expense not found")
    
    # Refund old payment
    if existing.payment_source == "cash":
        cash = db.query(CashBalance).first()
        if cash:
            cash.balance += existing.amount
    else:
        try:
            old_bank_id = int(existing.payment_source.split("_")[1])
            old_bank = db.query(Bank).filter(Bank.id == old_bank_id).first()
            if old_bank:
                old_bank.balance += existing.amount
        except:
            pass
    
    # Deduct new payment
    if expense.payment_source == "cash":
        cash = db.query(CashBalance).first()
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
        
        bank = db.query(Bank).filter(Bank.id == bank_id).first()
        if not bank:
            raise HTTPException(status_code=404, detail="Bank not found")
        if bank.balance < Decimal(str(expense.amount)):
            raise HTTPException(status_code=400, detail=f"Insufficient balance in {bank.name}")
        
        bank.balance -= Decimal(str(expense.amount))
    
    # Update expense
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

@app.get("/income/history/{year}/{month}")
def get_income_history(year: int, month: int, db: Session = Depends(get_db)):
    """Get all income entries for a month"""
    incomes = db.query(Income).filter(
        Income.year == year,
        Income.month == month
    ).all()
    
    income_list = []
    for inc in incomes:
        bank = db.query(Bank).filter(Bank.id == inc.bank_id).first()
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
