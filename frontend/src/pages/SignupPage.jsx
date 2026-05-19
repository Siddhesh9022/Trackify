import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const SignupPage = () => {
    const [username, setUsername] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [error, setError] = useState('');
    const [info, setInfo] = useState('');
    const [loading, setLoading] = useState(false);
    const [isOtpStep, setIsOtpStep] = useState(false);
    const [otpToken, setOtpToken] = useState('');
    const [otpCode, setOtpCode] = useState('');
    const [success, setSuccess] = useState(false);

    const { signup } = useAuth();
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setInfo('');

        if (!isOtpStep) {
            if (password !== confirmPassword) {
                setError('Passwords do not match');
                return;
            }

            if (password.length < 8) {
                setError('Password must be at least 8 characters');
                return;
            }
        } else if (!otpCode.trim()) {
            setError('Please enter the OTP sent to your email');
            return;
        }

        setLoading(true);

        const result = await signup(
            username,
            email,
            password,
            isOtpStep ? otpToken : undefined,
            isOtpStep ? otpCode.trim() : undefined
        );

        setLoading(false);

        if (result.success) {
            setSuccess(true);
            setInfo('Account created! Redirecting to login…');
            setTimeout(() => navigate('/login'), 2000);
            return;
        }

        if (result.requiresOtp) {
            setIsOtpStep(true);
            setOtpToken(result.token || '');
            setOtpCode('');
            setInfo(result.message || 'Enter the OTP sent to your email');
            return;
        }

        setError(result.error || 'Signup failed');
    };

    const handleResendOTP = async () => {
        if (loading) return;
        setError('');
        setInfo('');
        setLoading(true);
        const result = await signup(username, email, password);
        setLoading(false);
        if (result.requiresOtp) {
            setIsOtpStep(true);
            setOtpToken(result.token || '');
            setOtpCode('');
            setInfo(result.message || 'A new OTP has been sent to your email');
        } else if (result.error) {
            setError(result.error);
        }
    };

    return (
        <div className="min-h-screen bg-linear-to-br from-purple-600 to-indigo-700 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl shadow-2xl p-8 w-full max-w-md">
                <div className="text-center mb-8">
                    <h1 className="text-4xl font-bold text-gray-800 mb-2">💰 Trackify</h1>
                    <p className="text-gray-600">
                        {isOtpStep ? 'Enter the OTP to verify your account' : 'Create your account'}
                    </p>
                </div>

                {success ? (
                    <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-4 text-center">
                        <p className="text-lg font-semibold text-emerald-700">✅ Account created!</p>
                        <p className="mt-1 text-sm text-emerald-600">Redirecting to login…</p>
                    </div>
                ) : (
                    <form onSubmit={handleSubmit} className="space-y-5">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                👤 Username
                            </label>
                            <input
                                type="text"
                                value={username}
                                onChange={(e) => setUsername(e.target.value)}
                                placeholder="Choose a username"
                                required
                                disabled={isOtpStep}
                                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none transition disabled:bg-gray-100"
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                📧 Email
                            </label>
                            <input
                                type="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                placeholder="Enter your email"
                                required
                                disabled={isOtpStep}
                                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none transition disabled:bg-gray-100"
                            />
                        </div>

                        {!isOtpStep && (
                            <>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                        🔒 Password
                                    </label>
                                    <input
                                        type="password"
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                        placeholder="At least 8 characters"
                                        required
                                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none transition"
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                        🔒 Confirm Password
                                    </label>
                                    <input
                                        type="password"
                                        value={confirmPassword}
                                        onChange={(e) => setConfirmPassword(e.target.value)}
                                        placeholder="Re-enter password"
                                        required
                                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none transition"
                                    />
                                </div>
                            </>
                        )}

                        {isOtpStep && (
                            <div className="space-y-2">
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    🔐 One-Time Password
                                </label>
                                <input
                                    type="text"
                                    value={otpCode}
                                    onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                                    placeholder="Enter 6-digit OTP"
                                    required
                                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none transition tracking-widest text-center"
                                />
                                <button
                                    type="button"
                                    onClick={handleResendOTP}
                                    disabled={loading}
                                    className="text-sm font-semibold text-purple-600 hover:text-purple-700"
                                >
                                    Resend OTP
                                </button>
                            </div>
                        )}

                        {info && !error && (
                            <div className="bg-purple-50 border border-purple-200 text-purple-700 px-4 py-3 rounded-lg text-sm">
                                {info}
                            </div>
                        )}

                        {error && (
                            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
                                {error}
                            </div>
                        )}

                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full bg-linear-to-r from-purple-600 to-indigo-600 text-white py-3 rounded-lg font-semibold hover:from-purple-700 hover:to-indigo-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {loading
                                ? (isOtpStep ? 'Verifying...' : 'Creating Account...')
                                : (isOtpStep ? 'Verify OTP' : 'Sign Up')}
                        </button>
                    </form>
                )}

                <div className="mt-6 text-center text-sm text-gray-600">
                    <span>Already have an account? </span>
                    <Link to="/login" className="text-purple-600 hover:text-purple-700 font-medium">
                        Login
                    </Link>
                </div>
            </div>
        </div>
    );
};

export default SignupPage;
