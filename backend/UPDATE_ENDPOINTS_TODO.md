# IMPORTANT: Update All Existing Endpoints

## Critical Changes Needed

All existing endpoints MUST be updated to:
1. Require authentication (add `user_id: int = Depends(get_current_user_id)`)
2. Filter data by user_id

## Endpoints to Update:

### Expense Endpoints
- `POST /expense/add` - Add user_id to new expense
- `PUT /expense/{expense_id}/update` - Verify expense belongs to user
- `DELETE /expense/{expense_id}` - Verify expense belongs to user
- `GET /expenses/{year}/{month}/{date}/{category}` - Filter by user_id
- `GET /month/{year}/{month}` - Filter by user_id

### Income Endpoints
- `POST /income/add` - Add user_id to new income
- `GET /income/history/{year}/{month}` - Filter by user_id

### Bank Endpoints
- `GET /banks` - Filter by user_id
- `POST /bank/add` - Add user_id to new bank
- `PUT /bank/{bank_id}/update` - Verify bank belongs to user
- `DELETE /bank/{bank_id}` - Verify bank belongs to user

### Withdrawal Endpoints
- `POST /withdrawal/add` - Add user_id to new withdrawal
- `GET /withdrawals/{year}/{month}` - Filter by user_id
- `GET /cash/balance` - Filter by user_id

### Summary Endpoint
- `GET /summary/{year}/{month}` - Filter by user_id

## Example Pattern:

```python
@app.post("/expense/add")
def add_expense(
    expense: ExpenseEntry, 
    user_id: int = Depends(get_current_user_id),  # ADD THIS
    db: Session = Depends(get_db)
):
    # Add user_id when creating
    new_expense = Expense(
        user_id=user_id,  # ADD THIS
        year=expense.year,
        # ... rest of fields
    )
```

## For GET endpoints:

```python
@app.get("/banks")
def get_banks(
    user_id: int = Depends(get_current_user_id),  # ADD THIS
    db: Session = Depends(get_db)
):
    # Filter by user_id
    banks = db.query(Bank).filter(Bank.user_id == user_id).all()  # ADD FILTER
```

**NOTE**: This file is a reference. The actual implementation needs to be done in main.py
