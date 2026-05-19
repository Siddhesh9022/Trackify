@app.post("/expense/add")
def add_expense(expense: ExpenseEntry, db: Session = Depends(get_db)):
    """Add or update an expense entry and update bank balance"""
    # Check if entry exists
    existing = db.query(Expense).filter(
        Expense.year == expense.year,
        Expense.month == expense.month,
        Expense.date == expense.date,
        Expense.category == expense.category
    ).first()
    
    if existing:
        # Restore previous bank balance if bank was used
        if existing.bank_id:
            old_bank = db.query(Bank).filter(Bank.id == existing.bank_id).first()
            if old_bank:
                old_bank.balance += existing.amount  # Add back old amount
        
        # Update existing
        old_amount = existing.amount
        existing.amount = Decimal(str(expense.amount))
        existing.description = expense.description
        existing.bank_id = expense.bank_id
        
        # Deduct from new bank if specified
        if expense.bank_id:
            bank = db.query(Bank).filter(Bank.id == expense.bank_id).first()
            if not bank:
                raise HTTPException(status_code=404, detail="Bank not found")
            if bank.balance < Decimal(str(expense.amount)):
                raise HTTPException(status_code=400, detail="Insufficient bank balance")
            bank.balance -= Decimal(str(expense.amount))
        
        db.commit()
        db.refresh(existing)
        
        # Get bank name
        bank_name = None
        if existing.bank_id:
            bank = db.query(Bank).filter(Bank.id == existing.bank_id).first()
            bank_name = bank.name if bank else None
        
        return {
            "message": "Expense updated",
            "expense": ExpenseResponse(
                id=existing.id,
                year=existing.year,
                month=existing.month,
                date=existing.date,
                category=existing.category,
                amount=float(existing.amount),
                description=existing.description or "",
                bank_id=existing.bank_id,
                bank_name=bank_name
            )
        }
    else:
        # Deduct from bank if specified
        if expense.bank_id:
            bank = db.query(Bank).filter(Bank.id == expense.bank_id).first()
            if not bank:
                raise HTTPException(status_code=404, detail="Bank not found")
            if bank.balance < Decimal(str(expense.amount)):
                raise HTTPException(status_code=400, detail="Insufficient bank balance")
            bank.balance -= Decimal(str(expense.amount))
        
        # Create new
        new_expense = Expense(
            year=expense.year,
            month=expense.month,
            date=expense.date,
            category=expense.category,
            amount=Decimal(str(expense.amount)),
            description=expense.description,
            bank_id=expense.bank_id
        )
        db.add(new_expense)
        db.commit()
        db.refresh(new_expense)
        
        # Get bank name
        bank_name = None
        if new_expense.bank_id:
            bank = db.query(Bank).filter(Bank.id == new_expense.bank_id).first()
            bank_name = bank.name if bank else None
        
        return {
            "message": "Expense added",
            "expense": ExpenseResponse(
                id=new_expense.id,
                year=new_expense.year,
                month=new_expense.month,
                date=new_expense.date,
                category=new_expense.category,
                amount=float(new_expense.amount),
                description=new_expense.description or "",
                bank_id=new_expense.bank_id,
                bank_name=bank_name
            )
        }

@app.put("/expense/update")
def update_expense(expense: ExpenseEntry, db: Session = Depends(get_db)):
    """Update an existing expense (same as add)"""
    return add_expense(expense, db)

@app.post("/income/add")
def add_income(income: IncomeEntry, db: Session = Depends(get_db)):
    """Add monthly income and update bank balance"""
    # Add to bank if specified
    if income.bank_id:
        bank = db.query(Bank).filter(Bank.id == income.bank_id).first()
        if not bank:
            raise HTTPException(status_code=404, detail="Bank not found")
        bank.balance += Decimal(str(income.amount))
    
    # Check if income exists for this month
    existing = db.query(Income).filter(
        Income.year == income.year,
        Income.month == income.month
    ).first()
    
    if existing:
        # Remove from old bank if it was linked
        if existing.bank_id and existing.bank_id != income.bank_id:
            old_bank = db.query(Bank).filter(Bank.id == existing.bank_id).first()
            if old_bank:
                old_bank.balance -= existing.amount
        
        existing.amount += Decimal(str(income.amount))  # Add to existing income
        existing.bank_id = income.bank_id
        db.commit()
        return {"message": "Income added to existing", "amount": float(existing.amount)}
    else:
        new_income = Income(
            year=income.year,
            month=income.month,
            amount=Decimal(str(income.amount)),
            bank_id=income.bank_id
        )
        db.add(new_income)
        db.commit()
        return {"message": "Income added", "amount": float(new_income.amount)}
