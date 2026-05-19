import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const ForgotPasswordPage = () => {
    const [email, setEmail] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [otpCode, setOtpCode] = useState('');
    const [otpToken, setOtpToken] = useState('');
    const [isOtpStep, setIsOtpStep] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState(false);
    const [loading, setLoading] = useState(false);

    const { resetPassword } = useAuth();
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setSuccess(false);

        if (!isOtpStep) {
            if (newPassword !== confirmPassword) {
                setError('Passwords do not match');
                return;
            }

            if (newPassword.length < 8) {
                setError('Password must be at least 8 characters');
                return;
            }
        } else if (!otpCode.trim()) {
            setError('Please enter the OTP sent to your email');
            return;
        }

        setLoading(true);

        const result = await resetPassword(
            email,
            newPassword,
            isOtpStep ? otpToken : undefined,
            isOtpStep ? otpCode.trim() : undefined
        );

        setLoading(false);

        if (result.success) {
            setSuccess(true);
            setTimeout(() => navigate('/login'), 2000);
            return;
        }

        if (result.requiresOtp) {
            setIsOtpStep(true);
            setOtpToken(result.token || '');
            setOtpCode('');
            setError(result.error || 'Enter the OTP sent to your email');
            return;
        }

        setError(result.error || 'Password reset failed');
    };

    const handleResend = async () => {
        if (loading || !email || !newPassword) return;
        setError('');
        setLoading(true);
        const result = await resetPassword(email, newPassword);
        setLoading(false);
        if (result.requiresOtp) {
            setIsOtpStep(true);
            setOtpToken(result.token || '');
            setOtpCode('');
            setError('A new OTP has been sent to your email');
        } else if (result.error) {
            setError(result.error);
        }
    };

    return (
        <div className="min-h-screen bg-linear-to-br from-purple-600 to-indigo-700 flex items-center justify-center p-4">
            <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-2xl">
                <div className="mb-8 text-center">
                    <div className="inline-flex items-center gap-2 rounded-full bg-purple-100 px-4 py-1 text-xs font-semibold uppercase tracking-[0.3em] text-purple-600">
                        Forgot Password
                    </div>
                    <h1 className="mt-4 text-4xl font-bold text-gray-900">Reset your access</h1>
                    <p className="mt-3 text-sm text-gray-500">
                        {isOtpStep
                            ? 'Enter the OTP sent to your email to confirm the reset.'
                            : 'Enter your email and choose a new password to continue using Trackify.'}
                    </p>
                </div>

                <div className="space-y-6">
                    {success ? (
                        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-4 text-center">
                            <p className="text-lg font-semibold text-emerald-700">✅ Password reset successful!</p>
                            <p className="mt-1 text-sm text-emerald-600">Redirecting to login…</p>
                        </div>
                    ) : (
                        <form onSubmit={handleSubmit} className="space-y-5">
                            <div className="space-y-2">
                                <label className="block text-sm font-medium text-gray-700">
                                    <span className="mr-2">📧</span>Email Address
                                </label>
                                <input
                                    type="email"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    placeholder="you@example.com"
                                    required
                                    disabled={isOtpStep}
                                    className="w-full rounded-xl border border-gray-200 px-4 py-3 text-base text-gray-900 shadow-sm transition focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-200 disabled:bg-gray-100"
                                />
                            </div>

                            {!isOtpStep && (
                                <>
                                    <div className="space-y-2">
                                        <label className="block text-sm font-medium text-gray-700">
                                            <span className="mr-2">🔒</span>New Password
                                        </label>
                                        <input
                                            type="password"
                                            value={newPassword}
                                            onChange={(e) => setNewPassword(e.target.value)}
                                            placeholder="At least 8 characters"
                                            required
                                            className="w-full rounded-xl border border-gray-200 px-4 py-3 text-base text-gray-900 shadow-sm transition focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-200"
                                        />
                                    </div>

                                    <div className="space-y-2">
                                        <label className="block text-sm font-medium text-gray-700">
                                            <span className="mr-2">🔒</span>Confirm Password
                                        </label>
                                        <input
                                            type="password"
                                            value={confirmPassword}
                                            onChange={(e) => setConfirmPassword(e.target.value)}
                                            placeholder="Re-enter new password"
                                            required
                                            className="w-full rounded-xl border border-gray-200 px-4 py-3 text-base text-gray-900 shadow-sm transition focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-200"
                                        />
                                    </div>
                                </>
                            )}

                            {isOtpStep && (
                                <div className="space-y-2">
                                    <label className="block text-sm font-medium text-gray-700">
                                        <span className="mr-2">🔐</span>One-Time Password
                                    </label>
                                    <input
                                        type="text"
                                        value={otpCode}
                                        onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                                        placeholder="Enter 6-digit OTP"
                                        required
                                        className="w-full rounded-xl border border-gray-200 px-4 py-3 text-base text-gray-900 shadow-sm transition focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-200 tracking-widest text-center"
                                    />
                                    <button
                                        type="button"
                                        onClick={handleResend}
                                        disabled={loading}
                                        className="text-sm font-semibold text-purple-600 hover:text-purple-700"
                                    >
                                        Resend OTP
                                    </button>
                                </div>
                            )}

                            {error && (
                                <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-600">
                                    {error}
                                </div>
                            )}

                            <button
                                type="submit"
                                className="w-full rounded-xl bg-linear-to-r from-purple-600 to-indigo-600 py-3 text-base font-semibold text-white shadow-lg transition hover:from-purple-700 hover:to-indigo-700 focus:outline-none focus:ring-2 focus:ring-purple-300"
                                disabled={loading}
                            >
                                {loading
                                    ? (isOtpStep ? 'Verifying...' : 'Sending OTP...')
                                    : (isOtpStep ? 'Verify & Reset' : 'Send OTP')}
                            </button>
                        </form>
                    )}

                    <div className="flex items-center justify-between text-sm text-gray-600">
                        <Link to="/login" className="font-semibold text-purple-600 hover:text-purple-700">
                            ← Back to login
                        </Link>
                        <Link to="/signup" className="font-semibold text-gray-700 hover:text-gray-900">
                            Need an account?
                        </Link>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ForgotPasswordPage;
