import React from 'react';
import { useAuth } from '../context/AuthContext';
import MonthSelector from './MonthSelector';
import ExpenseGrid from './ExpenseGrid';
import SummaryPanel from './SummaryPanel';
import BankManager from './BankManager';
import SavingsManager from './SavingsManager';
import QuickExpenseFAB from './QuickExpenseFAB';
import { apiRequest } from '../utils/api';
import TransactionHistoryModal from './TransactionHistoryModal';

const Dashboard = () => {
    const { user, token, logout } = useAuth();
    const [currentYear, setCurrentYear] = React.useState(new Date().getFullYear());
    const [currentMonth, setCurrentMonth] = React.useState(new Date().getMonth() + 1);
    const [monthData, setMonthData] = React.useState(null);
    const [banks, setBanks] = React.useState([]);
    const [cashBalance, setCashBalance] = React.useState(0);
    const [loading, setLoading] = React.useState(true);
    const [historyModal, setHistoryModal] = React.useState({ open: false, type: null });
    const [showQuickExpense, setShowQuickExpense] = React.useState(false);
    const [touchStart, setTouchStart] = React.useState(null);
    const [touchEnd, setTouchEnd] = React.useState(null);

    const categories = [
        "Food", "Travel", "Rent", "Shopping",
        "Entertainment", "Health", "Bills", "Investment", "Other"
    ];

    React.useEffect(() => {
        fetchAllData();
    }, [currentYear, currentMonth, token]);

    const fetchAllData = async () => {
        if (!token) {
            return;
        }
        setLoading(true);
        try {
            // Parallel fetch with optimized error handling
            const results = await Promise.allSettled([
                fetchMonthData(),
                fetchBanks(),
                fetchCashBalance()
            ]);
            // Log errors but don't break on single failure
            results.forEach((result, index) => {
                if (result.status === 'rejected') {
                    console.error(`Fetch ${index} failed:`, result.reason);
                }
            });
        } finally {
            setLoading(false);
        }
    };

    const fetchMonthData = async () => {
        try {
            const data = await apiRequest(
                `/month/${currentYear}/${currentMonth}`,
                { token }
            );
            setMonthData(data);
        } catch (error) {
            console.error('Error fetching month data:', error);
        }
    };

    const fetchBanks = async () => {
        try {
            const data = await apiRequest('/banks', { token });
            setBanks(data.banks || []);
        } catch (error) {
            console.error('Error fetching banks:', error);
        }
    };

    const fetchCashBalance = async () => {
        try {
            const data = await apiRequest('/cash/balance', { token });
            setCashBalance(data.balance || 0);
        } catch (error) {
            console.error('Error fetching cash balance:', error);
        }
    };

    const handleAddIncome = async (amount, description, bankId) => {
        try {
            await apiRequest('/income/add', {
                method: 'POST',
                token,
                body: {
                    year: currentYear,
                    month: currentMonth,
                    amount,
                    description,
                    bank_id: bankId
                }
            });
            await fetchAllData();
        } catch (error) {
            console.error('Error adding income:', error);
        }
    };

    const handleWithdraw = async (amount, bankId, description) => {
        try {
            await apiRequest('/withdrawal/add', {
                method: 'POST',
                token,
                body: {
                    year: currentYear,
                    month: currentMonth,
                    date: new Date().getDate(),
                    amount,
                    bank_id: bankId,
                    description
                }
            });
            await fetchAllData();
        } catch (error) {
            console.error('Error withdrawing cash:', error);
        }
    };

    const handleAddExpense = async (category, date, amount, description, paymentSource) => {
        try {
            await apiRequest('/expense/add', {
                method: 'POST',
                token,
                body: {
                    year: currentYear,
                    month: currentMonth,
                    date,
                    category,
                    amount,
                    description,
                    payment_source: paymentSource
                }
            });
        } catch (error) {
            console.error('Error adding expense:', error);
            throw error;
        }
    };

    const handleDeleteExpense = async (expenseId) => {
        try {
            await apiRequest(`/expense/${expenseId}`, {
                method: 'DELETE',
                token
            });
        } catch (error) {
            console.error('Error deleting expense:', error);
            throw error;
        }
    };

    const handleUpdateExpense = async (existingExpense, amount, description, paymentSource) => {
        try {
            await apiRequest(`/expense/${existingExpense.id}/update`, {
                method: 'PUT',
                token,
                body: {
                    year: existingExpense.year,
                    month: existingExpense.month,
                    date: existingExpense.date,
                    category: existingExpense.category,
                    amount,
                    description,
                    payment_source: paymentSource
                }
            });
        } catch (error) {
            console.error('Error updating expense:', error);
            throw error;
        }
    };

    const handleExport = async () => {
        try {
            const response = await fetch(
                `/api/export/${currentYear}/${currentMonth}`,
                { headers: { 'Authorization': `Bearer ${token}` } }
            );
            const blob = await response.blob();
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            const disposition = response.headers.get('content-disposition');
            let filename = `expenses_${currentYear}_${currentMonth}.csv`;
            if (disposition) {
                const match = disposition.match(/filename="?([^";]+)"?/i);
                if (match?.[1]) {
                    filename = decodeURIComponent(match[1]);
                }
            }
            a.download = filename;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            window.URL.revokeObjectURL(url);
        } catch (error) {
            console.error('Error exporting:', error);
        }
    };

    const handleSwipe = () => {
        if (!touchStart || !touchEnd) return;
        const distance = touchStart - touchEnd;
        const minSwipe = 50;

        if (distance > minSwipe) {
            // Swiped left - go to next month
            if (currentMonth === 12) {
                setCurrentYear(currentYear + 1);
                setCurrentMonth(1);
            } else {
                setCurrentMonth(currentMonth + 1);
            }
        } else if (distance < -minSwipe) {
            // Swiped right - go to previous month
            if (currentMonth === 1) {
                setCurrentYear(currentYear - 1);
                setCurrentMonth(12);
            } else {
                setCurrentMonth(currentMonth - 1);
            }
        }
    };

    const onTouchStart = (e) => {
        setTouchEnd(null);
        setTouchStart(e.targetTouches[0].clientX);
    };

    const onTouchMove = (e) => {
        setTouchEnd(e.targetTouches[0].clientX);
    };

    const onTouchEnd = () => {
        handleSwipe();
    };

    if (loading) {
        return (
            <div className="min-h-screen bg-gray-50 flex items-center justify-center">
                <div className="text-xl text-gray-600">Loading...</div>
            </div>
        );
    }

    return (
        <div 
            className="min-h-screen bg-gray-50 flex flex-col"
            onTouchStart={onTouchStart}
            onTouchMove={onTouchMove}
            onTouchEnd={onTouchEnd}
        >
            {/* Header */}
            <header className="bg-linear-to-r from-purple-600 to-indigo-600 text-white shadow-lg sticky top-0 z-40">
                <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-4">
                    <div className="flex justify-between items-center gap-2 sm:gap-4">
                        <h1 className="text-lg sm:text-2xl font-bold">💰 Trackify</h1>
                        <div className="flex items-center gap-2 sm:gap-4 flex-wrap justify-end">
                            <span className="text-xs sm:text-base hidden sm:inline">Welcome, {user?.username}!</span>
                            <button
                                onClick={logout}
                                className="bg-white/20 hover:bg-white/30 px-3 sm:px-4 py-2 rounded-lg transition-colors text-sm sm:text-base"
                            >
                                Logout
                            </button>
                        </div>
                    </div>
                </div>
            </header>

            {/* Main Content */}
            <div className="flex-1 w-full max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-6 space-y-4 sm:space-y-6 pb-20 sm:pb-6">
                <BankManager
                    banks={banks}
                    onRefresh={fetchBanks}
                    token={token}
                />

                <MonthSelector
                    currentYear={currentYear}
                    currentMonth={currentMonth}
                    onMonthChange={(year, month) => {
                        setCurrentYear(year);
                        setCurrentMonth(month);
                    }}
                />

                <SavingsManager
                    year={currentYear}
                    month={currentMonth}
                    token={token}
                    onRefresh={fetchAllData}
                    banks={banks}
                />

                <ExpenseGrid
                    year={currentYear}
                    month={currentMonth}
                    categories={categories}
                    aggregatedExpenses={monthData?.aggregated_expenses || []}
                    banks={banks}
                    cashBalance={cashBalance}
                    token={token}
                    onRefresh={fetchAllData}
                    onAddExpense={handleAddExpense}
                    onDeleteExpense={handleDeleteExpense}
                    onUpdateExpense={handleUpdateExpense}
                />

                <SummaryPanel
                    year={currentYear}
                    month={currentMonth}
                    income={monthData?.income || 0}
                    expenses={monthData?.aggregated_expenses || []}
                    banks={banks}
                    cashBalance={cashBalance}
                    onAddIncome={handleAddIncome}
                    onWithdraw={handleWithdraw}
                    onExport={handleExport}
                    onShowIncomeHistory={() => setHistoryModal({ open: true, type: 'income' })}
                    onShowWithdrawalHistory={() => setHistoryModal({ open: true, type: 'withdrawal' })}
                />
            </div>

            {/* Floating Action Button */}
            <button
                onClick={() => setShowQuickExpense(true)}
                className="fixed bottom-6 right-6 sm:bottom-8 sm:right-8 w-14 h-14 sm:w-16 sm:h-16 bg-gradient-to-br from-purple-500 to-indigo-600 text-white rounded-full shadow-lg hover:shadow-xl hover:scale-110 transition-all flex items-center justify-center text-2xl sm:text-3xl active:scale-95 z-30"
                title="Quick add expense"
            >
                ➕
            </button>

            {/* Quick Expense Modal */}
            {showQuickExpense && (
                <QuickExpenseFAB
                    categories={categories}
                    banks={banks}
                    cashBalance={cashBalance}
                    onAddExpense={handleAddExpense}
                    onClose={() => setShowQuickExpense(false)}
                />
            )}

            {historyModal.open && (
                <TransactionHistoryModal
                    year={currentYear}
                    month={currentMonth}
                    type={historyModal.type}
                    token={token}
                    onClose={() => setHistoryModal({ open: false, type: null })}
                />
            )}
        </div>
    );
};

export default Dashboard;
