# Quick Reference: Adding Authentication to All Endpoints

## Pattern 1: Add user_id dependency to function signature

### Before:
```python
@app.post("/expense/add")
def add_expense(expense: ExpenseEntry, db: Session = Depends(get_db)):
```

### After:
```python
@app.post("/expense/add")
def add_expense(
    expense: ExpenseEntry,
    user_id: int = Depends(get_current_user_id),  # ADD THIS LINE
    db: Session = Depends(get_db)
):
```

## Pattern 2: Add user_id when creating records

### Before:
```python
new_expense = Expense(
    year=expense.year,
    month=expense.month,
    # ...
)
```

### After:
```python
new_expense = Expense(
    user_id=user_id,  # ADD THIS LINE
    year=expense.year,
    month=expense.month,
    # ...
)
```

## Pattern 3: Filter queries by user_id

### Before:
```python
banks = db.query(Bank).all()
```

### After:
```python
banks = db.query(Bank).filter(Bank.user_id == user_id).all()
```

## Pattern 4: Verify ownership before update/delete

### Before:
```python
expense = db.query(Expense).filter(Expense.id == expense_id).first()
```

### After:
```python
expense = db.query(Expense).filter(
    Expense.id == expense_id,
    Expense.user_id == user_id  # ADD THIS LINE
).first()
```

## All Endpoints That Need Updates:

1. ✅ `/expense/add` - DONE
2. `/expense/{expense_id}` DELETE - Add user_id filter
3. `/expense/{expense_id}/update` PUT - Add user_id filter  
4. `/expenses/{year}/{month}/{date}/{category}` GET - Add user_id filter
5. `/month/{year}/{month}` GET - Add user_id filter
6. `/income/add` POST - Add user_id
7. `/income/history/{year}/{month}` GET - Add user_id filter
8. `/withdrawal/add` POST - Add user_id
9. `/withdrawals/{year}/{month}` GET - Add user_id filter
10. `/cash/balance` GET - Add user_id filter
11. `/banks` GET - Add user_id filter
12. `/bank/add` POST - Add user_id
13. `/bank/{bank_id}/update` PUT - Add user_id filter
14. `/bank/{bank_id}` DELETE - Add user_id filter
15. `/summary/{year}/{month}` GET - Add user_id filter

## Testing Auth:
```bash
# 1. Signup
curl -X POST http://localhost:8000/auth/signup \
  -H "Content-Type: application/json" \
  -d '{"username":"test","email":"test@test.com","password":"password123"}'

# 2. Login (get token)
curl -X POST http://localhost:8000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@test.com","password":"password123"}'

# 3. Use token in requests
curl -X GET http://localhost:8000/auth/me \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"
```
