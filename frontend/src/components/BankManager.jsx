import React, { useState } from 'react';
import { apiRequest } from '../utils/api';
import Snackbar from './Snackbar';
import ConfirmDialog from './ConfirmDialog';
import Loader from './Loader';

const BankManager = ({ banks, onRefresh, token }) => {
    const [showAddModal, setShowAddModal] = useState(false);
    const [bankName, setBankName] = useState('');
    const [initialBalance, setInitialBalance] = useState('');
    const [apiLoading, setApiLoading] = useState(false);
    const [snackbar, setSnackbar] = useState({ open: false, message: '', type: 'info' });
    const [confirmDialog, setConfirmDialog] = useState({ open: false, title: '', message: '', type: 'info', action: null });

    const totalBalance = banks.reduce((sum, bank) => sum + (bank.balance || 0), 0);

    const showSnackbar = (message, type = 'info') => {
        setSnackbar({ open: true, message, type });
    };

    const showConfirm = (title, message, action, type = 'info') => {
        setConfirmDialog({ open: true, title, message, type, action });
    };

    const handleAddBank = async () => {
        if (!bankName || !initialBalance) {
            showSnackbar('Please fill in all fields', 'warning');
            return;
        }

        setApiLoading(true);
        try {
            await apiRequest('/bank/add', {
                method: 'POST',
                token,
                body: {
                    name: bankName,
                    balance: parseFloat(initialBalance) || 0
                }
            });

            showSnackbar('Bank added successfully!', 'success');
            setBankName('');
            setInitialBalance('');
            setShowAddModal(false);
            await onRefresh();
        } catch (error) {
            console.error('Error adding bank:', error);
            showSnackbar(error.payload?.detail || 'Failed to add bank', 'error');
        } finally {
            setApiLoading(false);
        }
    };

    const handleDeleteBank = async (bankId) => {
        showConfirm(
            'Delete Bank?',
            'Are you sure you want to delete this bank account? This action cannot be undone.',
            async () => {
                setApiLoading(true);
                try {
                    await apiRequest(`/bank/${bankId}`, {
                        method: 'DELETE',
                        token
                    });
                    showSnackbar('Bank deleted successfully!', 'success');
                    await onRefresh();
                } catch (error) {
                    console.error('Error deleting bank:', error);
                    showSnackbar('Failed to delete bank', 'error');
                } finally {
                    setApiLoading(false);
                    setConfirmDialog({ ...confirmDialog, open: false });
                }
            },
            'danger'
        );
    };

    return (
        <div className="bg-white rounded-lg shadow-md p-6">
            <div className="flex justify-between items-center mb-6">
                <h3 className="text-xl font-bold text-gray-800">🏦 Bank Accounts</h3>
                <button
                    onClick={() => setShowAddModal(true)}
                    className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-lg font-medium transition-colors"
                >
                    + Add Bank
                </button>
            </div>

            {/* Total Balance Card */}
            <div className="bg-linear-to-r from-purple-500 to-indigo-600 text-white rounded-lg p-6 mb-6">
                <div className="text-sm opacity-90 mb-1">Total Balance Across All Banks</div>
                <div className="text-3xl font-bold">₹{totalBalance.toFixed(2)}</div>
            </div>

            {/* Bank List */}
            {banks.length === 0 ? (
                <div className="text-center py-12 text-gray-500">
                    <p className="text-lg mb-2">No bank accounts added yet.</p>
                    <p className="text-sm">Click "+ Add Bank" to get started!</p>
                </div>
            ) : (
                <div className="space-y-3">
                    {banks.map((bank) => (
                        <div
                            key={bank.id}
                            className="flex justify-between items-center p-4 bg-gray-50 rounded-lg border-l-4 border-blue-500 hover:bg-gray-100 transition-colors"
                        >
                            <div>
                                <div className="font-semibold text-gray-800">{bank.name}</div>
                                <div className="text-xl font-bold text-green-600">₹{bank.balance?.toFixed(2) || '0.00'}</div>
                            </div>
                            <button
                                onClick={() => handleDeleteBank(bank.id)}
                                className="text-red-500 hover:text-red-700 text-2xl transition-colors"
                                title="Delete bank"
                            >
                                🗑️
                            </button>
                        </div>
                    ))}
                </div>
            )}

            {/* Add Bank Modal */}
            {showAddModal && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-xl p-6 w-full max-w-md">
                        <h3 className="text-xl font-bold text-gray-800 mb-4">Add New Bank</h3>

                        <div className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">Bank Name</label>
                                <input
                                    type="text"
                                    value={bankName}
                                    onChange={(e) => setBankName(e.target.value)}
                                    placeholder="e.g., HDFC Bank"
                                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">Initial Balance</label>
                                <input
                                    type="number"
                                    value={initialBalance}
                                    onChange={(e) => setInitialBalance(e.target.value)}
                                    placeholder="0.00"
                                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none"
                                />
                            </div>
                        </div>

                        <div className="flex gap-3 mt-6">
                            <button
                                onClick={handleAddBank}
                                className="flex-1 bg-green-500 hover:bg-green-600 text-white py-2 rounded-lg font-medium transition-colors"
                            >
                                Add Bank
                            </button>
                            <button
                                onClick={() => {
                                    setShowAddModal(false);
                                    setBankName('');
                                    setInitialBalance('');
                                }}
                                className="flex-1 bg-gray-300 hover:bg-gray-400 text-gray-800 py-2 rounded-lg font-medium transition-colors"
                            >
                                Cancel
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Loader */}
            <Loader visible={apiLoading} text="Processing..." />

            {/* Snackbar */}
            <Snackbar 
                open={snackbar.open} 
                message={snackbar.message} 
                type={snackbar.type}
                onClose={() => setSnackbar({ ...snackbar, open: false })}
            />

            {/* Confirmation Dialog */}
            <ConfirmDialog
                open={confirmDialog.open}
                title={confirmDialog.title}
                message={confirmDialog.message}
                type={confirmDialog.type}
                confirmText={confirmDialog.type === 'danger' ? 'Delete' : 'Confirm'}
                onConfirm={() => confirmDialog.action && confirmDialog.action()}
                onCancel={() => setConfirmDialog({ ...confirmDialog, open: false })}
            />
        </div>
    );
};

export default BankManager;
