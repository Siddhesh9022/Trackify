import React, { useState } from 'react';

const SummaryPanel = ({
    year,
    month,
    income,
    expenses,
    banks,
    cashBalance,
    onAddIncome,
    onWithdraw,
    onExport,
    onShowIncomeHistory,
    onShowWithdrawalHistory
}) => {
    const [showIncomeModal, setShowIncomeModal] = useState(false);
    const [showWithdrawModal, setShowWithdrawModal] = useState(false);
    const [incomeAmount, setIncomeAmount] = useState('');
    const [incomeDesc, setIncomeDesc] = useState('');
    const [incomeBank, setIncomeBank] = useState('');
    const [withdrawAmount, setWithdrawAmount] = useState('');
    const [withdrawBank, setWithdrawBank] = useState('');
    const [withdrawDesc, setWithdrawDesc] = useState('');

    const totalExpense = expenses.reduce((sum, exp) => sum + (exp.total || 0), 0);
    const remainingBalance = income - totalExpense;
    const avgDailySpend = totalExpense / 30;

    const handleAddIncome = () => {
        if (incomeAmount && incomeBank) {
            onAddIncome(parseFloat(incomeAmount), incomeDesc, parseInt(incomeBank));
            setIncomeAmount('');
            setIncomeDesc('');
            setIncomeBank('');
            setShowIncomeModal(false);
        }
    };

    const handleWithdraw = () => {
        if (withdrawAmount && withdrawBank) {
            onWithdraw(parseFloat(withdrawAmount), parseInt(withdrawBank), withdrawDesc);
            setWithdrawAmount('');
            setWithdrawBank('');
            setWithdrawDesc('');
            setShowWithdrawModal(false);
        }
    };

    return (
        <div className="bg-white rounded-lg shadow-md p-6">
            <h2 className="text-2xl font-bold text-gray-800 mb-6">Monthly Summary</h2>

            {/* Cash on Hand */}
            <div className="bg-linear-to-r from-green-500 to-emerald-600 text-white rounded-lg p-6 mb-6">
                <div className="text-sm opacity-90 mb-1">💵 Cash on Hand</div>
                <div className="text-3xl font-bold mb-4">₹{cashBalance.toFixed(2)}</div>
                <div className="flex gap-2">
                    <button
                        onClick={() => setShowWithdrawModal(true)}
                        className="flex-1 bg-white/20 hover:bg-white/30 px-3 py-2 rounded-lg text-sm font-medium transition-colors"
                    >
                        💸 Withdraw Cash
                    </button>
                    <button
                        onClick={onShowWithdrawalHistory}
                        className="flex-1 bg-white/20 hover:bg-white/30 px-3 py-2 rounded-lg text-sm font-medium transition-colors"
                    >
                        📜 History
                    </button>
                </div>
            </div>

            {/* Monthly Income */}
            <div className="bg-green-50 rounded-lg p-4 mb-6">
                <div className="flex justify-between items-center mb-2">
                    <span className="text-sm font-medium text-gray-700">Monthly Income:</span>
                    <div className="flex items-center gap-2">
                        <button
                            onClick={onShowIncomeHistory}
                            className="bg-green-100 hover:bg-green-200 text-green-700 px-3 py-1 rounded-lg text-sm font-medium transition-colors"
                        >
                            📜 History
                        </button>
                        <button
                            onClick={() => setShowIncomeModal(true)}
                            className="bg-green-500 hover:bg-green-600 text-white px-4 py-1 rounded-lg text-sm font-medium transition-colors"
                        >
                            + Add Income
                        </button>
                    </div>
                </div>
                <div className="text-2xl font-bold text-green-600">₹{income.toFixed(2)}</div>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-2 gap-4 mb-6">
                <div className="bg-green-50 border-l-4 border-green-500 rounded-lg p-4">
                    <div className="text-xs text-gray-600 mb-1">Total Income</div>
                    <div className="text-lg font-bold text-green-600">₹{income.toFixed(2)}</div>
                </div>

                <div className="bg-red-50 border-l-4 border-red-500 rounded-lg p-4">
                    <div className="text-xs text-gray-600 mb-1">Total Expense</div>
                    <div className="text-lg font-bold text-red-600">₹{totalExpense.toFixed(2)}</div>
                </div>

                <div className="bg-blue-50 border-l-4 border-blue-500 rounded-lg p-4">
                    <div className="text-xs text-gray-600 mb-1">Remaining Balance</div>
                    <div className="text-lg font-bold text-blue-600">₹{remainingBalance.toFixed(2)}</div>
                </div>

                <div className="bg-orange-50 border-l-4 border-orange-500 rounded-lg p-4">
                    <div className="text-xs text-gray-600 mb-1">Avg Daily Spend</div>
                    <div className="text-lg font-bold text-orange-600">₹{avgDailySpend.toFixed(2)}</div>
                </div>
            </div>

            {/* Export Button */}
            <button
                onClick={onExport}
                className="w-full bg-green-500 hover:bg-green-600 text-white py-3 rounded-lg font-semibold transition-colors"
            >
                📊 Export to Excel
            </button>

            {/* Add Income Modal */}
            {showIncomeModal && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-xl p-6 w-full max-w-md">
                        <h3 className="text-xl font-bold text-gray-800 mb-4">💰 Add Income</h3>

                        <div className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">Amount</label>
                                <input
                                    type="number"
                                    value={incomeAmount}
                                    onChange={(e) => setIncomeAmount(e.target.value)}
                                    placeholder="Enter amount"
                                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 outline-none"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">Description</label>
                                <input
                                    type="text"
                                    value={incomeDesc}
                                    onChange={(e) => setIncomeDesc(e.target.value)}
                                    placeholder="e.g., Monthly Salary"
                                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 outline-none"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">Deposit to Bank</label>
                                <select
                                    value={incomeBank}
                                    onChange={(e) => setIncomeBank(e.target.value)}
                                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 outline-none bg-white"
                                >
                                    <option value="">Select Bank</option>
                                    {banks.map((bank) => (
                                        <option key={bank.id} value={bank.id}>{bank.name}</option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        <div className="flex gap-3 mt-6">
                            <button
                                onClick={handleAddIncome}
                                className="flex-1 bg-green-500 hover:bg-green-600 text-white py-2 rounded-lg font-medium"
                            >
                                Add Income
                            </button>
                            <button
                                onClick={() => setShowIncomeModal(false)}
                                className="flex-1 bg-gray-300 hover:bg-gray-400 text-gray-800 py-2 rounded-lg font-medium"
                            >
                                Cancel
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Withdraw Modal */}
            {showWithdrawModal && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-xl p-6 w-full max-w-md">
                        <h3 className="text-xl font-bold text-gray-800 mb-4">💸 Withdraw Cash</h3>

                        <div className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">Amount</label>
                                <input
                                    type="number"
                                    value={withdrawAmount}
                                    onChange={(e) => setWithdrawAmount(e.target.value)}
                                    placeholder="Enter amount"
                                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 outline-none"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">From Bank</label>
                                <select
                                    value={withdrawBank}
                                    onChange={(e) => setWithdrawBank(e.target.value)}
                                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 outline-none bg-white"
                                >
                                    <option value="">Select Bank</option>
                                    {banks.map((bank) => (
                                        <option key={bank.id} value={bank.id}>{bank.name}</option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">Description (Optional)</label>
                                <input
                                    type="text"
                                    value={withdrawDesc}
                                    onChange={(e) => setWithdrawDesc(e.target.value)}
                                    placeholder="e.g., ATM Withdrawal"
                                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 outline-none"
                                />
                            </div>
                        </div>

                        <div className="flex gap-3 mt-6">
                            <button
                                onClick={handleWithdraw}
                                className="flex-1 bg-green-500 hover:bg-green-600 text-white py-2 rounded-lg font-medium"
                            >
                                Withdraw
                            </button>
                            <button
                                onClick={() => setShowWithdrawModal(false)}
                                className="flex-1 bg-gray-300 hover:bg-gray-400 text-gray-800 py-2 rounded-lg font-medium"
                            >
                                Cancel
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default SummaryPanel;
