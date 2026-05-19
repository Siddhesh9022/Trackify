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
