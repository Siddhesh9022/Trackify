import React, { useState, useEffect } from 'react';
import { apiRequest } from '../utils/api';

const TransactionHistoryModal = ({ year, month, type, token, onClose }) => {
    const [transactions, setTransactions] = useState([]);
    const [loading, setLoading] = useState(true);

    const monthName = new Date(year, month - 1).toLocaleString('default', { month: 'long' });

    useEffect(() => {
        if (!token) {
            return;
        }
        fetchHistory();
    }, [year, month, type, token]);

    const fetchHistory = async () => {
        try {
            setLoading(true);
            const endpoint = type === 'income'
                ? `/income/history/${year}/${month}`
                : `/withdrawals/${year}/${month}`;
            const data = await apiRequest(endpoint, { token });

            if (type === 'income') {
                setTransactions(data.incomes || []);
            } else {
                setTransactions(data.withdrawals || []);
            }
        } catch (err) {
            console.error('Error fetching history:', err);
            setTransactions([]);
        } finally {
            setLoading(false);
        }
    };

    const formatCurrency = (amount) => {
        return new Intl.NumberFormat('en-IN', {
            style: 'currency',
            currency: 'INR',
            minimumFractionDigits: 2
        }).format(amount);
    };

    const total = transactions.reduce((sum, t) => sum + t.amount, 0);
    const isIncome = type === 'income';
    const gradientClasses = isIncome
        ? 'bg-linear-to-r from-emerald-50 via-white to-white'
        : 'bg-linear-to-r from-rose-50 via-white to-white';
    const accentTextClass = isIncome ? 'text-emerald-600' : 'text-rose-600';

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4"
            onClick={onClose}
        >
            <div
                className="relative w-full max-w-2xl overflow-hidden rounded-3xl bg-white shadow-2xl"
                onClick={(e) => e.stopPropagation()}
            >
                <div className={`border-b border-slate-100 ${gradientClasses} px-6 py-5`}>
                    <div className="flex items-start justify-between gap-4">
                        <div>
                            <p className={`text-sm font-medium uppercase tracking-wide ${accentTextClass}`}>
                                {isIncome ? 'Income History' : 'Withdrawal History'}
                            </p>
                            <h2 className="text-2xl font-bold text-slate-900">
                                {isIncome ? '💰 Income History' : '💸 Withdrawal History'}
                            </h2>
                            <p className="mt-1 text-xs font-semibold uppercase tracking-wide text-slate-500">
                                {monthName} {year}
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={onClose}
                            className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-white text-slate-400 shadow-sm transition hover:scale-105 hover:text-slate-600"
                            aria-label={`Close ${type} history modal`}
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
                    ) : transactions.length > 0 ? (
                        <div className="space-y-3">
                            {transactions.map((transaction, index) => (
                                <div
                                    key={transaction.id || index}
                                    className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-slate-50/80 px-4 py-4 transition hover:border-slate-300 hover:bg-white sm:flex-row sm:items-center sm:justify-between"
                                >
                                    <div className="flex-1">
                                        <div className="text-base font-semibold text-slate-900">
                                            {transaction.description || 'No description'}
                                        </div>
                                        <div className="text-sm font-medium text-slate-500">
                                            {isIncome ? '→' : '←'} {transaction.bank_name}
                                            {!isIncome && transaction.date && ` (Day ${transaction.date})`}
                                        </div>
                                    </div>
                                    <div className={`text-lg font-semibold ${accentTextClass}`}>
                                        {isIncome ? '+' : '-'}{formatCurrency(transaction.amount)}
                                    </div>
                                </div>
                            ))}

                            <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-5 py-4 text-base font-semibold text-slate-800">
                                <span>Total {isIncome ? 'Income' : 'Withdrawn'}</span>
                                <span className={accentTextClass}>
                                    {formatCurrency(total)}
                                </span>
                            </div>
                        </div>
                    ) : (
                        <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-6 py-16 text-center text-sm font-medium text-slate-500">
                            No {isIncome ? 'income' : 'withdrawals'} recorded for this month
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

export default TransactionHistoryModal;
