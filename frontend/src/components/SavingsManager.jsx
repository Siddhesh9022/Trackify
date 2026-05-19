import React, { useState, useEffect } from 'react';
import { apiRequest } from '../utils/api';
import Snackbar from './Snackbar';
import ConfirmDialog from './ConfirmDialog';
import Loader from './Loader';

const SavingsManager = ({ year, month, token, onRefresh, banks = [] }) => {
    const [savings, setSavings] = useState([]);
    const [loading, setLoading] = useState(false);
    const [apiLoading, setApiLoading] = useState(false);
    const [showModal, setShowModal] = useState(false);
    const [showPaymentModal, setShowPaymentModal] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [selectedSavingForPayment, setSelectedSavingForPayment] = useState(null);
    const [snackbar, setSnackbar] = useState({ open: false, message: '', type: 'info' });
    const [confirmDialog, setConfirmDialog] = useState({ open: false, title: '', message: '', type: 'info', action: null });
    const [formData, setFormData] = useState({
        saving_type: 'SIP',
        name: '',
        amount: '',
        monthly_contribution: '',
        bank_id: '',
        sip_day: '',
        description: ''
    });
    const [paymentData, setPaymentData] = useState({
        amount: '',
        description: ''
    });

    const savingTypes = ['SIP', 'Stock', 'Fixed Deposit', 'Crypto', 'Gold', 'Other'];

    const showSnackbar = (message, type = 'info') => {
        setSnackbar({ open: true, message, type });
    };

    const showConfirm = (title, message, action, type = 'info') => {
        setConfirmDialog({ open: true, title, message, type, action });
    };

    useEffect(() => {
        fetchSavings();
    }, [token]);

    const fetchSavings = async () => {
        if (!token) return;
        setLoading(true);
        try {
            const data = await apiRequest('/savings', { token });
            setSavings(data.savings_list || []);
        } catch (error) {
            console.error('Error fetching savings:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleAddOrUpdate = async () => {
        if (!formData.name || !formData.amount) {
            showSnackbar('Please fill in required fields', 'warning');
            return;
        }

        setApiLoading(true);
        try {
            const body = {
                saving_type: formData.saving_type,
                name: formData.name,
                amount: parseFloat(formData.amount),
                monthly_contribution: formData.monthly_contribution ? parseFloat(formData.monthly_contribution) : null,
                bank_id: formData.bank_id ? parseInt(formData.bank_id) : null,
                sip_day: formData.sip_day ? parseInt(formData.sip_day) : null,
                description: formData.description
            };

            if (editingId) {
                await apiRequest(`/savings/${editingId}`, {
                    method: 'PUT',
                    token,
                    body
                });
                showSnackbar('Saving updated successfully!', 'success');
            } else {
                await apiRequest('/savings/add', {
                    method: 'POST',
                    token,
                    body
                });
                showSnackbar('Saving added successfully!', 'success');
            }

            resetForm();
            await fetchSavings();
        } catch (error) {
            console.error('Error saving:', error);
            showSnackbar(error.payload?.detail || 'Failed to save. Please try again.', 'error');
        } finally {
            setApiLoading(false);
        }
    };

    const handleRecordSIPPayment = async () => {
        if (!paymentData.amount) {
            showSnackbar('Please enter payment amount', 'warning');
            return;
        }

        setApiLoading(true);
        try {
            const body = {
                saving_id: selectedSavingForPayment.id,
                bank_id: selectedSavingForPayment.bank_id,
                amount: parseFloat(paymentData.amount),
                description: paymentData.description
            };

            await apiRequest('/sip-payment/record', {
                method: 'POST',
                token,
                body
            });

            showSnackbar('SIP payment recorded successfully!', 'success');
            setShowPaymentModal(false);
            setPaymentData({ amount: '', description: '' });
            setSelectedSavingForPayment(null);
            
            // Refresh all data (savings, banks, cash balance)
            await fetchSavings();
            if (onRefresh) {
                await onRefresh();
            }
        } catch (error) {
            console.error('Error recording payment:', error);
            showSnackbar(error.payload?.detail || 'Failed to record payment. Please try again.', 'error');
        } finally {
            setApiLoading(false);
        }
    };

    const handleDelete = async (id) => {
        showConfirm(
            'Delete Saving?',
            'Are you sure you want to delete this saving? This action cannot be undone.',
            async () => {
                setApiLoading(true);
                try {
                    await apiRequest(`/savings/${id}`, {
                        method: 'DELETE',
                        token
                    });
                    showSnackbar('Saving deleted successfully!', 'success');
                    await fetchSavings();
                } catch (error) {
                    console.error('Error deleting:', error);
                    showSnackbar('Failed to delete. Please try again.', 'error');
                } finally {
                    setApiLoading(false);
                    setConfirmDialog({ ...confirmDialog, open: false });
                }
            },
            'danger'
        );
    };

    const handleEdit = (saving) => {
        setFormData({
            saving_type: saving.saving_type,
            name: saving.name,
            amount: saving.amount.toString(),
            monthly_contribution: saving.monthly_contribution?.toString() || '',
            bank_id: saving.bank_id?.toString() || '',
            sip_day: saving.sip_day?.toString() || '',
            description: saving.description || ''
        });
        setEditingId(saving.id);
        setShowModal(true);
    };

    const handleOpenPaymentModal = (saving) => {
        if (!saving.bank_id) {
            showSnackbar('This saving is not linked to a bank. Please edit it to add a bank account.', 'warning');
            return;
        }
        setSelectedSavingForPayment(saving);
        setPaymentData({ amount: saving.monthly_contribution?.toString() || '', description: '' });
        setShowPaymentModal(true);
    };

    const resetForm = () => {
        setFormData({
            saving_type: 'SIP',
            name: '',
            amount: '',
            monthly_contribution: '',
            bank_id: '',
            sip_day: '',
            description: ''
        });
        setEditingId(null);
        setShowModal(false);
    };

    const totalSavings = savings.reduce((sum, s) => sum + (s.amount || 0), 0);
    const totalMonthly = savings.reduce((sum, s) => sum + (s.monthly_contribution || 0), 0);

    const savingsByType = {};
    savings.forEach(s => {
        savingsByType[s.saving_type] = (savingsByType[s.saving_type] || 0) + (s.amount || 0);
    });

    const getBankName = (bankId) => {
        const bank = banks.find(b => b.id === bankId);
        return bank ? bank.name : 'Unknown Bank';
    };

    return (
        <div className="bg-white rounded-lg shadow-md p-6">
            <h2 className="text-2xl font-bold text-gray-800 mb-6">💼 Savings & Investments</h2>

            {/* Summary Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
                <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-lg p-4 border-l-4 border-purple-500">
                    <div className="text-xs text-gray-600 mb-1">Total Savings</div>
                    <div className="text-2xl font-bold text-purple-600">₹{totalSavings.toFixed(2)}</div>
                    <div className="text-xs text-gray-500 mt-2">{savings.length} items</div>
                </div>

                <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg p-4 border-l-4 border-blue-500">
                    <div className="text-xs text-gray-600 mb-1">Monthly Contribution</div>
                    <div className="text-2xl font-bold text-blue-600">₹{totalMonthly.toFixed(2)}</div>
                    <div className="text-xs text-gray-500 mt-2">Recurring SIPs</div>
                </div>

                <div className="bg-gradient-to-br from-indigo-50 to-indigo-100 rounded-lg p-4 border-l-4 border-indigo-500">
                    <div className="text-xs text-gray-600 mb-1">Annual Savings Potential</div>
                    <div className="text-2xl font-bold text-indigo-600">₹{(totalMonthly * 12).toFixed(2)}</div>
                    <div className="text-xs text-gray-500 mt-2">Yearly target</div>
                </div>
            </div>

            {/* Savings by Type */}
            {Object.keys(savingsByType).length > 0 && (
                <div className="mb-6">
                    <h3 className="text-sm font-semibold text-gray-700 mb-3">Distribution by Type</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                        {Object.entries(savingsByType).map(([type, amount]) => (
                            <div key={type} className="bg-gray-50 rounded-lg p-3">
                                <div className="text-xs text-gray-600">{type}</div>
                                <div className="text-lg font-semibold text-gray-800">₹{amount.toFixed(2)}</div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Add Button */}
            <button
                onClick={() => setShowModal(true)}
                className="w-full mb-6 bg-purple-500 hover:bg-purple-600 text-white py-3 rounded-lg font-semibold transition-colors"
            >
                + Add Savings
            </button>

            {/* Savings List */}
            {loading ? (
                <div className="text-center py-8 text-gray-500">Loading...</div>
            ) : savings.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                    <p className="mb-2">No savings yet</p>
                    <p className="text-sm">Start tracking your investments and SIPs</p>
                </div>
            ) : (
                <div className="space-y-3">
                    {savings.map((saving) => (
                        <div key={saving.id} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
                            <div className="flex justify-between items-start mb-2">
                                <div className="flex-1">
                                    <div className="flex items-center gap-2 mb-1">
                                        <span className="text-xs font-semibold text-purple-600 bg-purple-100 px-2 py-1 rounded">
                                            {saving.saving_type}
                                        </span>
                                        <h4 className="text-lg font-semibold text-gray-800">{saving.name}</h4>
                                    </div>
                                    {saving.bank_id && (
                                        <div className="text-xs text-blue-600 font-medium mb-1">
                                            🏦 Linked to {getBankName(saving.bank_id)}
                                            {saving.sip_day && ` • Paid on day ${saving.sip_day}`}
                                        </div>
                                    )}
                                    {saving.description && (
                                        <p className="text-sm text-gray-600">{saving.description}</p>
                                    )}
                                </div>
                                <div className="text-right">
                                    <div className="text-2xl font-bold text-purple-600">₹{saving.amount.toFixed(2)}</div>
                                    {saving.monthly_contribution > 0 && (
                                        <div className="text-xs text-gray-500 mt-1">
                                            +₹{saving.monthly_contribution.toFixed(2)}/mo
                                        </div>
                                    )}
                                </div>
                            </div>

                            <div className="flex flex-wrap gap-2">
                                {saving.saving_type === 'SIP' && saving.bank_id && (
                                    <button
                                        onClick={() => handleOpenPaymentModal(saving)}
                                        className="flex-1 bg-green-50 hover:bg-green-100 text-green-600 py-2 rounded text-sm font-medium transition-colors"
                                    >
                                        💳 Record Payment
                                    </button>
                                )}
                                <button
                                    onClick={() => handleEdit(saving)}
                                    className="flex-1 bg-blue-50 hover:bg-blue-100 text-blue-600 py-2 rounded text-sm font-medium transition-colors"
                                >
                                    Edit
                                </button>
                                <button
                                    onClick={() => handleDelete(saving.id)}
                                    className="flex-1 bg-red-50 hover:bg-red-100 text-red-600 py-2 rounded text-sm font-medium transition-colors"
                                >
                                    Delete
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Add/Edit Modal */}
            {showModal && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-xl p-6 w-full max-w-md max-h-[90vh] overflow-y-auto">
                        <h3 className="text-xl font-bold text-gray-800 mb-4">
                            {editingId ? '✏️ Edit Saving' : '💼 Add New Saving'}
                        </h3>

                        <div className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">Savings Type</label>
                                <select
                                    value={formData.saving_type}
                                    onChange={(e) => setFormData({ ...formData, saving_type: e.target.value })}
                                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 outline-none bg-white"
                                >
                                    {savingTypes.map(type => (
                                        <option key={type} value={type}>{type}</option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">Name *</label>
                                <input
                                    type="text"
                                    value={formData.name}
                                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                    placeholder="e.g., ICICI Growth SIP, Apple Stock"
                                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 outline-none"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">Current Amount *</label>
                                <input
                                    type="number"
                                    value={formData.amount}
                                    onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                                    placeholder="0.00"
                                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 outline-none"
                                    step="0.01"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">Monthly Contribution (SIPs)</label>
                                <input
                                    type="number"
                                    value={formData.monthly_contribution}
                                    onChange={(e) => setFormData({ ...formData, monthly_contribution: e.target.value })}
                                    placeholder="0.00"
                                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 outline-none"
                                    step="0.01"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">Linked Bank (For SIPs)</label>
                                <select
                                    value={formData.bank_id}
                                    onChange={(e) => setFormData({ ...formData, bank_id: e.target.value })}
                                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 outline-none bg-white"
                                >
                                    <option value="">Select Bank (Optional)</option>
                                    {banks.map(bank => (
                                        <option key={bank.id} value={bank.id}>{bank.name}</option>
                                    ))}
                                </select>
                            </div>

                            {formData.bank_id && (
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">SIP Payment Day (1-28)</label>
                                    <input
                                        type="number"
                                        value={formData.sip_day}
                                        onChange={(e) => setFormData({ ...formData, sip_day: e.target.value })}
                                        placeholder="e.g., 5, 10, 15, 20"
                                        min="1"
                                        max="28"
                                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 outline-none"
                                    />
                                </div>
                            )}

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">Description</label>
                                <textarea
                                    value={formData.description}
                                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                                    placeholder="Add any notes..."
                                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 outline-none"
                                    rows="3"
                                />
                            </div>
                        </div>

                        <div className="flex gap-3 mt-6">
                            <button
                                onClick={handleAddOrUpdate}
                                className="flex-1 bg-purple-500 hover:bg-purple-600 text-white py-2 rounded-lg font-medium transition-colors"
                            >
                                {editingId ? 'Update' : 'Add'}
                            </button>
                            <button
                                onClick={resetForm}
                                className="flex-1 bg-gray-300 hover:bg-gray-400 text-gray-800 py-2 rounded-lg font-medium transition-colors"
                            >
                                Cancel
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* SIP Payment Modal */}
            {showPaymentModal && selectedSavingForPayment && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-xl p-6 w-full max-w-md">
                        <h3 className="text-xl font-bold text-gray-800 mb-4">💳 Record SIP Payment</h3>
                        
                        <div className="bg-blue-50 rounded-lg p-4 mb-4">
                            <p className="text-sm text-gray-700">
                                <strong>{selectedSavingForPayment.name}</strong>
                            </p>
                            <p className="text-xs text-gray-600 mt-1">
                                From: {getBankName(selectedSavingForPayment.bank_id)}
                            </p>
                        </div>

                        <div className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">Payment Amount</label>
                                <input
                                    type="number"
                                    value={paymentData.amount}
                                    onChange={(e) => setPaymentData({ ...paymentData, amount: e.target.value })}
                                    placeholder="0.00"
                                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 outline-none"
                                    step="0.01"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">Notes (Optional)</label>
                                <input
                                    type="text"
                                    value={paymentData.description}
                                    onChange={(e) => setPaymentData({ ...paymentData, description: e.target.value })}
                                    placeholder="Add notes..."
                                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 outline-none"
                                />
                            </div>
                        </div>

                        <div className="flex gap-3 mt-6">
                            <button
                                onClick={handleRecordSIPPayment}
                                className="flex-1 bg-green-500 hover:bg-green-600 text-white py-2 rounded-lg font-medium transition-colors"
                            >
                                Record Payment
                            </button>
                            <button
                                onClick={() => setShowPaymentModal(false)}
                                className="flex-1 bg-gray-300 hover:bg-gray-400 text-gray-800 py-2 rounded-lg font-medium transition-colors"
                            >
                                Cancel
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Loader */}
            <Loader visible={apiLoading} text={editingId ? 'Updating saving...' : 'Adding saving...'} />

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

export default SavingsManager;
