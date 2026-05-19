# Trackify — Personal Money Tracker

**Trackify** is a full-stack personal finance web app for tracking daily expenses, monthly income, bank balances, cash on hand, and savings (including SIPs). Log spending in a calendar-style grid, manage multiple bank accounts, and review summaries—all in one place, with secure sign-up and login backed by email OTP verification.

---

## Table of contents

- [Screenshots](#screenshots)
- [Features](#features)
- [Tech stack](#tech-stack)
- [Prerequisites](#prerequisites)
- [Getting started](#getting-started)
- [Environment variables](#environment-variables)
- [How to use](#how-to-use)
- [Project structure](#project-structure)
- [API overview](#api-overview)
- [Troubleshooting](#troubleshooting)
- [License](#license)

---

## Screenshots

### Daily expense grid

Track spending by category and day. Daily totals update automatically as you add entries.

![Daily expense grid](docs/screenshots/expense-grid.png)

### Monthly summary

View cash on hand, income, expenses, remaining balance, average daily spend, and export your data.

![Monthly summary](docs/screenshots/monthly-summary.png)

### Bank accounts

Add multiple banks, see per-account balances, and view your total balance across all accounts.

![Bank accounts](docs/screenshots/bank-accounts.png)

---

## Features

### Expense tracking
- **Calendar-style grid** — categories as rows, days as columns
- **9 default categories** — Food, Travel, Rent, Shopping, Entertainment, Health, Bills, Investment, Other
- **Quick add** — floating action button (+) for fast expense entry
- **Per-cell details** — description and payment source (bank or cash) for each expense
- **Automatic totals** — daily and monthly rollups

### Income & cash
- **Monthly income** — record salary, gifts, and other inflows with bank assignment
- **Income history** — review past income entries for the selected month
- **Cash on hand** — track physical cash balance
- **Withdrawals** — move money from bank to cash with history

### Banks & payments
- **Multiple bank accounts** — add, update, and remove banks (e.g. ICICI, SBI)
- **Aggregated balance** — total across all linked accounts
- **Payment source** — expenses debited from a specific bank or cash

### Savings & investments
- **Savings manager** — SIPs, stocks, fixed deposits, crypto, and more
- **SIP payments** — record recurring contributions and link to banks
- **Portfolio overview** — track amounts and monthly contributions

### Reports & export
- **Monthly summary** — total income, total expense, remaining balance, average daily spend
- **CSV export** — download a month’s income and expenses (opens easily in Excel)

### Authentication & security
- **Sign up / log in** — per-user accounts with JWT sessions
- **Email OTP** — verification for sign-up, login, and password reset
- **Forgot password** — secure reset flow via email
- **Environment-based secrets** — database and SMTP credentials in `.env`, not in source code

---

## Tech stack

| Layer      | Technology                                      |
|-----------|--------------------------------------------------|
| Frontend  | React 18, Vite, React Router, Tailwind CSS v4   |
| Backend   | Python, FastAPI, SQLAlchemy, Uvicorn              |
| Database  | MySQL (`Money_Track`)                             |
| Auth      | Argon2 password hashing, JWT, email OTP (SMTP)    |
| Export    | CSV (UTF-8 with BOM for Excel compatibility)    |

---

## Prerequisites

Before you run the app locally, install:

- **Python** 3.10+ (3.8+ may work)
- **Node.js** 18+ and npm
- **MySQL** Server 8.x (or compatible)
- A **Gmail account** with an [App Password](https://myaccount.google.com/apppasswords) (for OTP emails during development)

---

## Getting started

### 1. Clone and open the project

```bash
cd "MONEY TRACKER"
```

### 2. Create the MySQL database

Start MySQL, then run:

```sql
CREATE DATABASE Money_Track;
```

Tables are created automatically when the backend starts (`init_db()` on startup).

### 3. Configure environment variables

```bash
cd backend
copy .env.example .env
```

Edit `backend/.env` with your database URL and SMTP settings. See [Environment variables](#environment-variables).

### 4. Start the backend

```bash
cd backend
pip install -r requirements.txt
python main.py
```

API: **http://localhost:8000**  
Health check: **http://localhost:8000/** → `{"status": "running", ...}`

### 5. Start the frontend

In a new terminal:

```bash
cd frontend
npm install
npm run dev
```

App: **http://localhost:5173**

The Vite dev server proxies `/api` requests to `http://localhost:8000` (see `frontend/vite.config.js`).

### 6. Create your account

1. Open **http://localhost:5173/signup**
2. Enter username, email, and password
3. Check your email for the OTP and complete verification
4. Log in and start tracking

---

## Environment variables

All sensitive configuration lives in **`backend/.env`**. Never commit this file (it is listed in `.gitignore`).

| Variable         | Required | Description |
|------------------|----------|-------------|
| `DATABASE_URL`   | Yes      | SQLAlchemy URL, e.g. `mysql+pymysql://root:password@localhost:3306/Money_Track` |
| `SMTP_USERNAME`  | Yes      | Gmail address used to send OTP emails |
| `SMTP_PASSWORD`  | Yes      | Gmail App Password (not your regular login password) |
| `SMTP_HOST`      | No       | Default: `smtp.gmail.com` |
| `SMTP_PORT`      | No       | Default: `587` |
| `FROM_EMAIL`     | No       | Defaults to `SMTP_USERNAME` |

Example `backend/.env`:

```env
DATABASE_URL=mysql+pymysql://root:your_password@localhost:3306/Money_Track

SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USERNAME=you@gmail.com
SMTP_PASSWORD=your-gmail-app-password
FROM_EMAIL=you@gmail.com
```

Optional frontend overrides (create `frontend/.env` if needed):

| Variable            | Default                 | Description        |
|---------------------|-------------------------|--------------------|
| `VITE_BACKEND_URL`  | `http://localhost:8000` | API proxy target   |
| `VITE_API_BASE_URL` | `/api`                  | API path prefix    |

---

## How to use

1. **Pick month and year** — use the selectors at the bottom of the dashboard.
2. **Add banks** — open **Bank Accounts**, click **+ Add Bank**, and enter your starting balance.
3. **Log expenses** — click a cell in the grid or use the **+** button; choose category, amount, description, and payment source.
4. **Add income** — in **Monthly Summary**, use **+ Add Income** and assign the receiving bank.
5. **Withdraw cash** — use **Withdraw Cash** when moving money from a bank to cash on hand.
6. **Manage savings** — add SIPs or other investments in the savings section and record SIP payments.
7. **Review summary** — check totals, remaining balance, and average daily spend.
8. **Export** — click **Export to Excel** to download a CSV of the current month’s transactions.

---

## Project structure

```
MONEY TRACKER/
├── README.md
├── .gitignore
├── docs/
│   └── screenshots/          # App screenshots for documentation
├── backend/
│   ├── main.py               # FastAPI routes and app entry
│   ├── database.py           # SQLAlchemy models and session
│   ├── models.py             # Pydantic request/response schemas
│   ├── auth.py               # JWT and password hashing
│   ├── otp_service.py        # Email OTP create/verify
│   ├── config.py             # Loads settings from .env
│   ├── .env.example          # Template for environment variables
│   ├── requirements.txt
│   └── migrate_savings.py    # Optional DB migration helper
└── frontend/
    ├── src/
    │   ├── App.jsx           # Routes and auth guards
    │   ├── components/       # Dashboard, grids, modals, managers
    │   ├── pages/            # Login, signup, forgot password
    │   ├── context/          # AuthContext (JWT + OTP flows)
    │   └── utils/api.js      # API client
    ├── vite.config.js
    └── package.json
```

---

## API overview

Base URL: `http://localhost:8000`  
Protected routes require header: `Authorization: Bearer <token>`

| Area        | Method | Endpoint | Description |
|-------------|--------|----------|-------------|
| Health      | GET    | `/` | API status |
| Auth        | POST   | `/auth/signup/start` | Start sign-up (sends OTP) |
| Auth        | POST   | `/auth/signup/verify` | Complete sign-up with OTP |
| Auth        | POST   | `/auth/login/start` | Start login with OTP |
| Auth        | POST   | `/auth/login/verify` | Complete login with OTP |
| Auth        | GET    | `/auth/me` | Current user profile |
| Auth        | POST   | `/auth/forgot-password` | Request password reset OTP |
| Auth        | POST   | `/auth/reset-password` | Reset password with OTP |
| Expenses    | POST   | `/expense/add` | Add expense |
| Expenses    | GET    | `/month/{year}/{month}` | Month grid data |
| Income      | POST   | `/income/add` | Add income entry |
| Banks       | GET/POST | `/banks`, `/bank/add` | List and add banks |
| Cash        | GET    | `/cash/balance` | Cash on hand |
| Withdrawals | POST   | `/withdrawal/add` | Bank → cash withdrawal |
| Summary     | GET    | `/summary/{year}/{month}` | Monthly totals |
| Export      | GET    | `/export/{year}/{month}` | Download CSV |
| Savings     | GET/POST | `/savings`, `/savings/add` | Savings portfolio |

Interactive docs (when backend is running): **http://localhost:8000/docs**

---

## Troubleshooting

### `Missing required environment variable`

- Ensure `backend/.env` exists (copy from `.env.example`).
- Restart the backend after editing `.env`.

### Backend cannot connect to MySQL

- Confirm MySQL is running and `Money_Track` exists.
- Check username, password, host, and port in `DATABASE_URL`.

### OTP emails not arriving

- Use a Gmail **App Password**, not your normal password.
- Check spam folder.
- Confirm `SMTP_USERNAME` and `SMTP_PASSWORD` in `.env`.

### Frontend shows network errors

- Start the backend first (`python main.py` on port 8000).
- Keep the frontend on the default Vite port (5173) so the `/api` proxy works.

### Port already in use

- Backend: change port in `main.py` (`uvicorn.run(..., port=8000)`) and update `VITE_BACKEND_URL` in `frontend/.env`.
- Frontend: run `npm run dev -- --port 3000` (or another free port).

---

## License

This project is open source and intended for personal and educational use.
