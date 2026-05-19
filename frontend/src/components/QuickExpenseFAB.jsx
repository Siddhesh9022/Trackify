import React, { useState } from 'react';
import Snackbar from './Snackbar';
import Loader from './Loader';

const QuickExpenseFAB = ({ categories, banks, cashBalance, onAddExpense, onClose }) => {
    const [step, setStep] = useState(1); // 1: amount, 2: category, 3: payment, 4: description
    const [amount, setAmount] = useState('');
    const [category, setCategory] = useState(categories[0] || 'Food');
    const [paymentSource, setPaymentSource] = useState('cash');
    const [description, setDescription] = useState('');
    const [selectedBankId, setSelectedBankId] = useState(banks.length > 0 ? banks[0].id : null);
    const [apiLoading, setApiLoading] = useState(false);
    const [snackbar, setSnackbar] = useState({ open: false, message: '', type: 'info' });

    const showSnackbar = (message, type = 'info') => {
        setSnackbar({ open: true, message, type });
    };

    const handleSubmit = async () => {
        if (!amount) {
            showSnackbar('Please enter amount', 'warning');
            return;
        }

        setApiLoading(true);
        try {
            await onAddExpense(category, new Date().getDate(), parseFloat(amount), description, paymentSource === 'cash' ? 'cash' : `bank_${selectedBankId}`);
            showSnackbar('Expense added successfully!', 'success');
            resetForm();
            onClose();
        } catch (error) {
            console.error('Error adding expense:', error);
            showSnackbar(error.payload?.detail || 'Error adding expense', 'error');
        } finally {
            setApiLoading(false);
        }
    };

    const resetForm = () => {
        setStep(1);
        setAmount('');
        setCategory(categories[0] || 'Food');
        setPaymentSource('cash');
        setDescription('');
    };

    const handleClose = () => {
        resetForm();
        onClose();
    };

    const nextStep = () => {
        if (step === 1 && !amount) {
            alert('Please enter amount');
            return;
        }
        if (step < 4) setStep(step + 1);
    };

    const prevStep = () => {
        if (step > 1) setStep(step - 1);
    };

    return (
        <div className="fixed inset-0 bg-black/50 flex items-end sm:items-center justify-center z-50 animate-fadeIn">
            <div className="bg-white rounded-t-2xl sm:rounded-xl w-full sm:w-full sm:max-w-md shadow-2xl animate-slideUp sm:animate-slideIn">
                {/* Header */}
                <div className="flex justify-between items-center p-4 border-b border-gray-200">
                    <h2 className="text-xl font-bold text-gray-800">Quick Expense</h2>
                    <button
                        onClick={handleClose}
                        className="text-gray-500 hover:text-gray-700 text-2xl"
                    >
                        ✕
                    </button>
                </div>

                {/* Progress Indicator */}
                <div className="flex gap-2 px-4 pt-4">
                    {[1, 2, 3, 4].map(s => (
                        <div
                            key={s}
                            className={`h-1 flex-1 rounded-full transition-colors ${
                                s <= step ? 'bg-purple-500' : 'bg-gray-300'
                            }`}
                        />
                    ))}
                </div>

                {/* Content */}
                <div className="p-6 min-h-64">
                    {step === 1 && (
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-3">Amount</label>
                            <div className="relative">
                                <span className="absolute left-4 top-1/2 transform -translate-y-1/2 text-2xl text-gray-600">₹</span>
                                <input
                                    type="number"
                                    autoFocus
                                    value={amount}
                                    onChange={(e) => setAmount(e.target.value)}
                                    placeholder="0"
                                    className="w-full pl-8 pr-4 py-4 text-3xl font-bold border-2 border-purple-300 rounded-lg focus:border-purple-500 outline-none"
                                    step="0.01"
                                />
                            </div>
                        </div>
                    )}

                    {step === 2 && (
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-3">Category</label>
                            <div className="grid grid-cols-3 gap-2">
                                {categories.map(cat => (
                                    <button
                                        key={cat}
                                        onClick={() => setCategory(cat)}
                                        className={`py-3 rounded-lg font-medium transition-colors ${
                                            category === cat
                                                ? 'bg-purple-500 text-white'
                                                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                                        }`}
                                    >
                                        {cat}
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}

                    {step === 3 && (
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-3">Payment Source</label>
                            <div className="space-y-2">
                                <label className="flex items-center p-3 border border-gray-300 rounded-lg cursor-pointer hover:bg-gray-50">
                                    <input
                                        type="radio"
                                        checked={paymentSource === 'cash'}
                                        onChange={() => setPaymentSource('cash')}
                                        className="mr-3"
                                    />
                                    <span className="font-medium text-gray-700">💵 Cash (₹{cashBalance.toFixed(2)})</span>
                                </label>
                                {banks.map(bank => (
                                    <label key={bank.id} className="flex items-center p-3 border border-gray-300 rounded-lg cursor-pointer hover:bg-gray-50">
                                        <input
                                            type="radio"
                                            checked={paymentSource === `bank_${bank.id}`}
                                            onChange={() => {
                                                setPaymentSource(`bank_${bank.id}`);
                                                setSelectedBankId(bank.id);
                                            }}
                                            className="mr-3"
                                        />
                                        <div>
                                            <span className="font-medium text-gray-700">🏦 {bank.name}</span>
                                            <span className="text-xs text-gray-500 ml-2">(₹{bank.balance.toFixed(2)})</span>
                                        </div>
                                    </label>
                                ))}
                            </div>
                        </div>
                    )}

                    {step === 4 && (
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-3">Description (Optional)</label>
                            <input
                                type="text"
                                value={description}
                                onChange={(e) => setDescription(e.target.value)}
                                placeholder="What did you buy?"
                                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 outline-none"
                                autoFocus
                            />
                        </div>
                    )}
                </div>

                {/* Action Buttons */}
                <div className="flex gap-3 p-6 border-t border-gray-200">
                    {step > 1 && (
                        <button
                            onClick={prevStep}
                            className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-800 py-3 rounded-lg font-medium transition-colors"
                        >
                            Back
                        </button>
                    )}
                    {step < 4 ? (
                        <button
                            onClick={nextStep}
                            className="flex-1 bg-purple-500 hover:bg-purple-600 text-white py-3 rounded-lg font-medium transition-colors"
                        >
                            Next
                        </button>
                    ) : (
                        <button
                            onClick={handleSubmit}
                            className="flex-1 bg-green-500 hover:bg-green-600 text-white py-3 rounded-lg font-medium transition-colors"
                        >
                            Add Expense
                        </button>
                    )}
                </div>
            </div>

            {/* Loader */}
            <Loader visible={apiLoading} text="Adding expense..." />

            {/* Snackbar */}
            <Snackbar 
                open={snackbar.open} 
                message={snackbar.message} 
                type={snackbar.type}
                onClose={() => setSnackbar({ ...snackbar, open: false })}
            />
        </div>
    );
};

export default QuickExpenseFAB;
