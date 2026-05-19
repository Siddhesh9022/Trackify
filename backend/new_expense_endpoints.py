@app.post("/expense/add")
def add_expense(expense: ExpenseEntry, db: Session = Depends(get_db)):
    """Add a new expense and deduct from bank or cash"""
    
    # Handle payment source
    if expense.payment_source == "cash":
        # Deduct from cash
        cash = db.query(CashBalance).first()
        if not cash or cash.balance < Decimal(str(expense.amount)):
            raise HTTPException(status_code=400, detail="Insufficient cash balance")
        cash.balance -= Decimal(str(expense.amount))
    else:
        # payment_source should be "bank_X" where X is bank ID
        if not expense.payment_source.startswith("bank_"):
            raise HTTPException(status_code=400, detail="Invalid payment source")
        
        try:
            bank_id = int(expense.payment_source.split("_")[1])
        except:
            raise HTTPException(status_code=400, detail="Invalid bank ID in payment source")
        
        bank = db.query(Bank).filter(Bank.id == bank_id).first()
        if not bank:
            raise HTTPException(status_code=404, detail="Bank not found")
        if bank.balance < Decimal(str(expense.amount)):
            raise HTTPException(status_code=400, detail=f"Insufficient balance in {bank.name}")
        
        bank.balance -= Decimal(str(expense.amount))
    
    # Create new expense
    new_expense = Expense(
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
def delete_expense(expense_id: int, db: Session = Depends(get_db)):
    """Delete an expense and refund to bank or cash"""
    expense = db.query(Expense).filter(Expense.id == expense_id).first()
    
    if not expense:
        raise HTTPException(status_code=404, detail="Expense not found")
    
    # Refund payment
    if expense.payment_source == "cash":
        cash = db.query(CashBalance).first()
        if cash:
            cash.balance += expense.amount
    else:
        try:
            bank_id = int(expense.payment_source.split("_")[1])
            bank = db.query(Bank).filter(Bank.id == bank_id).first()
            if bank:
                bank.balance += expense.amount
        except:
            pass
    
    db.delete(expense)
    db.commit()
    
    return {"message": "Expense deleted and amount refunded", "success": True}

@app.get("/expenses/{year}/{month}/{date}/{category}")
def get_expenses_for_day_category(year: int, month: int, date: int, category: str, db: Session = Depends(get_db)):
    """Get all expenses for a specific day and category"""
    expenses = db.query(Expense).filter(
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
