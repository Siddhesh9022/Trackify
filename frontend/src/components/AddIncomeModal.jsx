import React, { useState } from 'react';

const AddIncomeModal = ({ year, month, banks, onAddIncome, onClose }) => {
    const [amount, setAmount] = useState('');
    const [description, setDescription] = useState('');
    const [selectedBank, setSelectedBank] = useState('');
    const [error, setError] = useState('');

    const handleSubmit = () => {
        setError('');

        if (!amount || parseFloat(amount) <= 0) {
            setError('Please enter a valid amount');
            return;
        }

        if (!description.trim()) {
            setError('Please enter a description (e.g., Salary, Gift)');
            return;
        }

        if (!selectedBank) {
            setError('Please select a bank');
            return;
        }

        onAddIncome(parseFloat(amount), description, parseInt(selectedBank));
        onClose();
    };

    const monthName = new Date(year, month - 1).toLocaleString('default', { month: 'long' });

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4"
            onClick={onClose}
        >
            <div
                className="relative w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-2xl"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="border-b border-slate-100 bg-linear-to-r from-emerald-50 via-white to-white px-6 py-5">
                    <div className="flex items-start justify-between gap-4">
                        <div>
                            <p className="text-sm font-medium text-emerald-600">💰 Add Income</p>
                            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                                {monthName} {year}
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={onClose}
                            className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-white text-slate-400 shadow-sm transition hover:scale-105 hover:text-slate-600"
                            aria-label="Close add income modal"
                        >
                            ×
                        </button>
                    </div>
                </div>

                <div className="space-y-5 px-6 py-6">
                    <div className="space-y-2">
                        <label className="flex items-center gap-2 text-sm font-semibold text-slate-700">
                            <span className="text-lg">💵</span>
                            Amount <span className="text-emerald-600">*</span>
                        </label>
                        <input
                            type="number"
                            step="0.01"
                            min="0"
                            value={amount}
                            onChange={(e) => setAmount(e.target.value)}
                            placeholder="Enter amount (e.g., 50000)"
                            className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-base font-medium text-slate-800 shadow-sm transition focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-200"
                            autoFocus
                        />
                    </div>

                    <div className="space-y-2">
                        <label className="flex items-center gap-2 text-sm font-semibold text-slate-700">
                            <span className="text-lg">📝</span>
                            Description <span className="text-emerald-600">*</span>
                        </label>
                        <input
                            type="text"
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            placeholder="e.g., Monthly Salary, Gift from friend, Freelance work"
                            className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-base font-medium text-slate-800 shadow-sm transition focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-200"
                        />
                    </div>

                    <div className="space-y-2">
                        <label className="flex items-center gap-2 text-sm font-semibold text-slate-700">
                            <span className="text-lg">🏦</span>
                            Deposit to Bank <span className="text-emerald-600">*</span>
                        </label>
                        <div className="relative">
                            <select
                                value={selectedBank}
                                onChange={(e) => setSelectedBank(e.target.value)}
                                className="w-full appearance-none rounded-xl border border-slate-200 bg-white px-4 py-3 text-base font-medium text-slate-800 shadow-sm transition focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-200"
                            >
                                <option value="">-- Select Bank --</option>
                                {banks.map(bank => (
                                    <option key={bank.id} value={bank.id}>
                                        {bank.name} (₹{bank.balance.toFixed(2)})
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
                </div>

                <div className="flex flex-col gap-3 border-t border-slate-100 bg-slate-50/70 px-6 py-4 sm:flex-row sm:justify-end">
                    <button
                        type="button"
                        onClick={onClose}
                        className="inline-flex w-full items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:border-slate-300 hover:text-slate-800 sm:w-auto"
                    >
                        Cancel
                    </button>
                    <button
                        type="button"
                        onClick={handleSubmit}
                        className="inline-flex w-full items-center justify-center rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-emerald-500/30 transition hover:bg-emerald-600 sm:w-auto"
                    >
                        Add Income
                    </button>
                </div>
            </div>
        </div>
    );
};

export default AddIncomeModal;
