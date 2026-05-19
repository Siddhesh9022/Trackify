import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const LoginPage = () => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [rememberMe, setRememberMe] = useState(true);
    const [error, setError] = useState('');
    const [info, setInfo] = useState('');
    const [loading, setLoading] = useState(false);
    const [isOtpStep, setIsOtpStep] = useState(false);
    const [otpToken, setOtpToken] = useState('');
    const [otpCode, setOtpCode] = useState('');
    const [useOtp, setUseOtp] = useState(false);

    const { login } = useAuth();
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setInfo('');
        setLoading(true);

        if (isOtpStep) {
            if (!otpCode.trim()) {
                setError('Please enter the OTP sent to your email');
                setLoading(false);
                return;
            }

            const result = await login(email, password, otpToken, otpCode.trim(), rememberMe);

            if (result.success) {
                setOtpCode('');
                setOtpToken('');
                setIsOtpStep(false);
                navigate('/');
            } else if (result.requiresOtp) {
                setInfo(result.message || 'Please enter the OTP sent to your email');
                setOtpToken(result.token || otpToken);
                setOtpCode('');
            } else {
                setError(result.error || 'Verification failed');
            }
        } else {
            if (useOtp) {
                // OTP login flow
                const result = await login(email, password);
                if (result.success) {
                    navigate('/');
                } else if (result.requiresOtp) {
                    setIsOtpStep(true);
                    setOtpToken(result.token || '');
                    setInfo(result.message || 'Enter the OTP sent to your email');
                    setOtpCode('');
                } else {
                    setError(result.error || 'Login failed');
                }
            } else {
                // Direct login (no OTP)
                const result = await login(email, password, null, null, rememberMe, true);
                if (result.success) {
                    navigate('/');
                } else {
                    setError(result.error || 'Login failed');
                }
            }
        }

        setLoading(false);
    };

    const handleResendOTP = async () => {
        if (loading || !email || !password) return;
        setError('');
        setInfo('');
        setLoading(true);
        const result = await login(email, password);
        if (result.requiresOtp) {
            setIsOtpStep(true);
            setOtpToken(result.token || '');
            setInfo(result.message || 'A new OTP has been sent to your email');
            setOtpCode('');
        } else if (result.error) {
            setError(result.error);
        }
        setLoading(false);
    };

    return (
        <div className="min-h-screen bg-linear-to-br from-purple-600 to-indigo-700 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl shadow-2xl p-8 w-full max-w-md">
                <div className="text-center mb-8">
                    <h1 className="text-4xl font-bold text-gray-800 mb-2">💰 Trackify</h1>
                    <p className="text-gray-600">Login to your account</p>
                </div>

                <form onSubmit={handleSubmit} className="space-y-6">
                    {!isOtpStep && (
                        <>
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
                                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none transition"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    🔒 Password
                                </label>
                                <input
                                    type="password"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    placeholder="Enter your password"
                                    required
                                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none transition"
                                />
                            </div>

                            <div className="flex items-center justify-between">
                                <label className="flex items-center gap-2 cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={rememberMe}
                                        onChange={(e) => setRememberMe(e.target.checked)}
                                        className="w-4 h-4 text-purple-600 rounded focus:ring-2 focus:ring-purple-500"
                                    />
                                    <span className="text-sm font-medium text-gray-700">Remember me</span>
                                </label>
                                <label className="flex items-center gap-2 cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={useOtp}
                                        onChange={(e) => setUseOtp(e.target.checked)}
                                        className="w-4 h-4 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
                                    />
                                    <span className="text-sm font-medium text-gray-700">Use OTP</span>
                                </label>
                            </div>
                        </>
                    )}

                    {isOtpStep && (
                        <div className="space-y-3">
                            <div className="rounded-xl bg-purple-50 border border-purple-200 px-4 py-3 text-sm text-purple-700">
                                {info || 'Enter the 6-digit OTP sent to your email.'}
                            </div>
                            <div>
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
                                    className="mt-2 text-sm font-semibold text-purple-600 hover:text-purple-700"
                                >
                                    Resend OTP
                                </button>
                            </div>
                        </div>
                    )}

                    {error && (
                        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
                            {error}
                        </div>
                    )}

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full bg-linear-to-r from-purple-600 to-indigo-600 text-white py-3 rounded-lg font-semibold hover:from-purple-700 hover:to-indigo-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        {loading
                            ? (isOtpStep ? 'Verifying...' : 'Logging in...')
                            : (isOtpStep ? 'Verify OTP' : 'Login')}
                    </button>
                </form>

                <div className="mt-6 text-center text-sm text-gray-600 space-x-2">
                    <Link to="/forgot-password" className="text-purple-600 hover:text-purple-700 font-medium">
                        Forgot Password?
                    </Link>
                    <span>•</span>
                    <Link to="/signup" className="text-purple-600 hover:text-purple-700 font-medium">
                        Create Account
                    </Link>
                </div>
            </div>
        </div>
    );
};

export default LoginPage;
