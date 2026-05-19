import React, { useState, useEffect } from 'react';
import { apiRequest } from '../utils/api';

const ExpenseBreakdownModal = ({
    year,
    month,
    date,
    category,
    banks,
    cashBalance,
    token,
    onClose,
    onAddExpense,
    onDeleteExpense,
    onUpdateExpense,
    onRefresh
}) => {
    const [expenses, setExpenses] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showAddForm, setShowAddForm] = useState(false);
    const [editingExpense, setEditingExpense] = useState(null);

    // Add/Edit expense form state
    const [amount, setAmount] = useState('');
    const [description, setDescription] = useState('');
    const [paymentSource, setPaymentSource] = useState('');
    const [error, setError] = useState('');

    const monthName = new Date(year, month - 1).toLocaleString('default', { month: 'short' });

    useEffect(() => {
        if (!token) {
            return;
        }
        fetchExpenses();
    }, [year, month, date, category, token]);

    const fetchExpenses = async () => {
        try {
            setLoading(true);
            const data = await apiRequest(
                `/expenses/${year}/${month}/${date}/${category}`,
                { token }
            );
            setExpenses(data.expenses || []);
        } catch (err) {
            console.error('Error fetching expenses:', err);
        } finally {
            setLoading(false);
        }
    };

    const handleEdit = (expense) => {
        setEditingExpense(expense);
        setAmount(expense.amount.toString());
        setDescription(expense.description);
        setPaymentSource(expense.payment_source);
        setShowAddForm(false);
    };

    const handleSaveEdit = async () => {
        setError('');

        if (!amount || parseFloat(amount) <= 0) {
            setError('Please enter a valid amount');
            return;
        }

        if (!description.trim()) {
            setError('Please describe what you bought');
            return;
        }

        if (!paymentSource) {
            setError('Please select payment method');
            return;
        }

        try {
            await onUpdateExpense(
                editingExpense,
                parseFloat(amount),
                description,
                paymentSource
            );

            setEditingExpense(null);
            setAmount('');
            setDescription('');
            setPaymentSource('');
            setError('');

            await fetchExpenses();
            onRefresh();
        } catch (err) {
            console.error('Error updating expense:', err);
            setError(err.payload?.detail || 'Failed to update expense');
        }
    };

    const handleAddExpense = async () => {
        setError('');

        if (!amount || parseFloat(amount) <= 0) {
            setError('Please enter a valid amount');
            return;
        }

        if (!description.trim()) {
            setError('Please describe what you bought');
            return;
        }

        if (!paymentSource) {
            setError('Please select payment method');
            return;
        }

        try {
            await onAddExpense(
                category,
                date,
                parseFloat(amount),
                description,
                paymentSource
            );

            setAmount('');
            setDescription('');
            setPaymentSource('');
            setShowAddForm(false);
            setError('');

            await fetchExpenses();
            onRefresh();
        } catch (err) {
            console.error('Error adding expense:', err);
            setError(err.payload?.detail || 'Failed to add expense');
        }
    };

    const handleDelete = async (expenseId) => {
        if (confirm('Delete this expense?')) {
            try {
                await onDeleteExpense(expenseId);
                setError('');
                await fetchExpenses();
                onRefresh();
            } catch (err) {
                console.error('Error deleting expense:', err);
                setError(err.payload?.detail || 'Failed to delete expense');
            }
        }
    };

    const getPaymentLabel = (source) => {
        if (source === 'cash') return '💵 Cash';
        const bankId = source.split('_')[1];
        const bank = banks.find(b => b.id === parseInt(bankId));
        return bank ? `🏦 ${bank.name}` : source;
    };

    const total = expenses.reduce((sum, exp) => sum + exp.amount, 0);

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4"
            onClick={onClose}
        >
            <div
                className="relative w-full max-w-3xl overflow-hidden rounded-3xl bg-white shadow-2xl"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="border-b border-slate-100 bg-linear-to-r from-sky-50 via-white to-white px-6 py-5">
                    <div className="flex items-start justify-between gap-4">
                        <div>
                            <p className="text-sm font-medium uppercase tracking-wide text-sky-600">Expense Breakdown</p>
                            <h2 className="text-2xl font-bold text-slate-900">{category}</h2>
                            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 mt-1">
                                {date} {monthName} {year}
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={onClose}
                            className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-white text-slate-400 shadow-sm transition hover:scale-105 hover:text-slate-600"
                            aria-label="Close expense breakdown"
                        >
                            ×
                        </button>
                    </div>
                </div>

                <div className="max-h-[70vh] overflow-y-auto px-6 py-6">
                    {loading ? (
                        <div className="flex min-h-[200px] items-center justify-center text-sm font-medium text-slate-500">
                            Loading...
                        </div>
                    ) : (
                        <div className="space-y-6">
                            {expenses.length > 0 ? (
                                <div className="space-y-3">
                                    {expenses.map((expense) => (
                                        <div
                                            key={expense.id}
                                            className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-slate-50/80 px-4 py-4 transition hover:border-sky-200 hover:bg-sky-50/60 sm:flex-row sm:items-center sm:justify-between"
                                        >
                                            <div className="flex-1">
                                                <div className="text-base font-semibold text-slate-900">
                                                    {expense.description}
                                                </div>
                                                <div className="text-sm font-medium text-slate-500">
                                                    {getPaymentLabel(expense.payment_source)}
                                                </div>
                                            </div>
                                            <div className="flex items-center justify-between gap-4 sm:w-auto">
                                                <div className="text-lg font-semibold text-emerald-600">
                                                    ₹{expense.amount.toFixed(2)}
                                                </div>
                                                <div className="flex items-center gap-2">
                                                    <button
                                                        type="button"
                                                        onClick={() => handleEdit(expense)}
                                                        className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 transition hover:border-sky-200 hover:text-sky-600"
                                                        title="Edit expense"
                                                    >
                                                        ✏️
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => handleDelete(expense.id)}
                                                        className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 transition hover:border-red-200 hover:text-red-500"
                                                        title="Delete expense"
                                                    >
                                                        🗑️
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    ))}

                                    <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-5 py-4 text-base font-semibold text-slate-800">
                                        <span>Total</span>
                                        <span>₹{total.toFixed(2)}</span>
                                    </div>
                                </div>
                            ) : (
                                <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-6 py-16 text-center text-sm font-medium text-slate-500">
                                    No expenses yet for this category
                                </div>
                            )}

                            {editingExpense && (
                                <div className="rounded-2xl border border-amber-200 bg-amber-50 px-6 py-5">
                                    <h3 className="text-lg font-semibold text-amber-800">✏️ Edit Expense</h3>
                                    <div className="mt-4 space-y-4">
                                        <div className="space-y-2">
                                            <label className="flex items-center gap-2 text-sm font-semibold text-slate-700">
                                                <span className="text-lg">💵</span>
                                                Amount <span className="text-amber-600">*</span>
                                            </label>
                                            <input
                                                type="number"
                                                step="0.01"
                                                min="0"
                                                value={amount}
                                                onChange={(e) => setAmount(e.target.value)}
                                                placeholder="Enter amount"
                                                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-base font-medium text-slate-800 shadow-sm transition focus:border-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-200"
                                                autoFocus
                                            />
                                        </div>

                                        <div className="space-y-2">
                                            <label className="flex items-center gap-2 text-sm font-semibold text-slate-700">
                                                <span className="text-lg">📝</span>
                                                What did you buy? <span className="text-amber-600">*</span>
                                            </label>
                                            <input
                                                type="text"
                                                value={description}
                                                onChange={(e) => setDescription(e.target.value)}
                                                placeholder="e.g., Roll, Chinese food, Pizza"
                                                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-base font-medium text-slate-800 shadow-sm transition focus:border-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-200"
                                            />
                                        </div>

                                        <div className="space-y-2">
                                            <label className="flex items-center gap-2 text-sm font-semibold text-slate-700">
                                                <span className="text-lg">💳</span>
                                                Payment Method <span className="text-amber-600">*</span>
                                            </label>
                                            <div className="relative">
                                                <select
                                                    value={paymentSource}
                                                    onChange={(e) => setPaymentSource(e.target.value)}
                                                    className="w-full appearance-none rounded-xl border border-slate-200 bg-white px-4 py-3 text-base font-medium text-slate-800 shadow-sm transition focus:border-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-200"
                                                >
                                                    <option value="">-- Select Payment Method --</option>
                                                    <option value="cash">💵 Cash (₹{cashBalance.toFixed(2)})</option>
                                                    {banks.map(bank => (
                                                        <option key={bank.id} value={`bank_${bank.id}`}>
                                                            🏦 {bank.name} (₹{bank.balance.toFixed(2)})
                                                        </option>
                                                    ))}
                                                </select>
                                                <div className="pointer-events-none absolute inset-y-0 right-4 flex items-center text-slate-400">
                                                    ▼
                                                </div>
                                            </div>
                                        </div>

                                        {error && (
                                            <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-600">
                                                {error}
                                            </div>
                                        )}

                                        <div className="flex flex-col gap-3 pt-3 sm:flex-row sm:justify-end">
                                            <button
                                                type="button"
                                                onClick={() => setEditingExpense(null)}
                                                className="inline-flex w-full items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:border-slate-300 hover:text-slate-800 sm:w-auto"
                                            >
                                                Cancel
                                            </button>
                                            <button
                                                type="button"
                                                onClick={handleSaveEdit}
                                                className="inline-flex w-full items-center justify-center rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-amber-500/30 transition hover:bg-amber-600 sm:w-auto"
                                            >
                                                Save Changes
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {showAddForm ? (
                                <div className="rounded-2xl border border-slate-200 bg-white px-6 py-5">
                                    <h3 className="text-lg font-semibold text-slate-900">Add Another Expense</h3>
                                    <div className="mt-4 space-y-4">
                                        <div className="space-y-2">
                                            <label className="flex items-center gap-2 text-sm font-semibold text-slate-700">
                                                <span className="text-lg">💵</span>
                                                Amount <span className="text-sky-600">*</span>
                                            </label>
                                            <input
                                                type="number"
                                                step="0.01"
                                                min="0"
                                                value={amount}
                                                onChange={(e) => setAmount(e.target.value)}
                                                placeholder="Enter amount"
                                                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-base font-medium text-slate-800 shadow-sm transition focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-200"
                                                autoFocus
                                            />
                                        </div>

                                        <div className="space-y-2">
                                            <label className="flex items-center gap-2 text-sm font-semibold text-slate-700">
                                                <span className="text-lg">📝</span>
                                                What did you buy? <span className="text-sky-600">*</span>
                                            </label>
                                            <input
                                                type="text"
                                                value={description}
                                                onChange={(e) => setDescription(e.target.value)}
                                                placeholder="e.g., Roll, Chinese food, Pizza"
                                                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-base font-medium text-slate-800 shadow-sm transition focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-200"
                                            />
                                        </div>

                                        <div className="space-y-2">
                                            <label className="flex items-center gap-2 text-sm font-semibold text-slate-700">
                                                <span className="text-lg">💳</span>
                                                Payment Method <span className="text-sky-600">*</span>
                                            </label>
                                            <div className="relative">
                                                <select
                                                    value={paymentSource}
                                                    onChange={(e) => setPaymentSource(e.target.value)}
                                                    className="w-full appearance-none rounded-xl border border-slate-200 bg-white px-4 py-3 text-base font-medium text-slate-800 shadow-sm transition focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-200"
                                                >
                                                    <option value="">-- Select Payment Method --</option>
                                                    <option value="cash">💵 Cash (₹{cashBalance.toFixed(2)})</option>
                                                    {banks.map(bank => (
                                                        <option key={bank.id} value={`bank_${bank.id}`}>
                                                            🏦 {bank.name} (₹{bank.balance.toFixed(2)})
                                                        </option>
                                                    ))}
                                                </select>
                                                <div className="pointer-events-none absolute inset-y-0 right-4 flex items-center text-slate-400">
                                                    ▼
                                                </div>
                                            </div>
                                        </div>

                                        {error && (
                                            <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-600">
                                                {error}
                                            </div>
                                        )}

                                        <div className="flex flex-col gap-3 pt-3 sm:flex-row sm:justify-end">
                                            <button
                                                type="button"
                                                onClick={() => setShowAddForm(false)}
                                                className="inline-flex w-full items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:border-slate-300 hover:text-slate-800 sm:w-auto"
                                            >
                                                Cancel
                                            </button>
                                            <button
                                                type="button"
                                                onClick={handleAddExpense}
                                                className="inline-flex w-full items-center justify-center rounded-xl bg-sky-500 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-sky-500/30 transition hover:bg-sky-600 sm:w-auto"
                                            >
                                                Add Expense
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            ) : (
                                !editingExpense && (
                                    <button
                                        type="button"
                                        onClick={() => setShowAddForm(true)}
                                        className="inline-flex w-full items-center justify-center rounded-2xl border border-dashed border-sky-300 bg-sky-50/70 px-4 py-3 text-sm font-semibold text-sky-600 transition hover:bg-sky-100"
                                    >
                                        + Add Another Expense
                                    </button>
                                )
                            )}
                        </div>
                    )}
                </div>

                <div className="flex justify-end border-t border-slate-100 bg-slate-50/70 px-6 py-4">
                    <button
                        type="button"
                        onClick={onClose}
                        className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:border-slate-300 hover:text-slate-800"
                    >
                        Close
                    </button>
                </div>
            </div>
        </div>
    );
};

export default ExpenseBreakdownModal;
