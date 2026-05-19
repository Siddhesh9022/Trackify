import React, { createContext, useState, useContext, useEffect } from 'react';
import { apiRequest } from '../utils/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [token, setToken] = useState(() => {
        // Check localStorage first (for "Remember Me")
        const storedToken = localStorage.getItem('token');
        if (storedToken) return storedToken;
        // Then check sessionStorage (for session-only)
        return sessionStorage.getItem('token');
    });
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (token) {
            // Verify token and get user info on mount/token change
            fetchUserInfo();
        } else {
            setLoading(false);
        }
    }, [token]);

    const fetchUserInfo = async () => {
        try {
            const userData = await apiRequest('/auth/me', {
                token,
            });
            setUser(userData);
        } catch (error) {
            console.error('Error fetching user info:', error);
            logout();
        } finally {
            setLoading(false);
        }
    };

    const login = async (email, password, otpToken, otpCode, rememberMe = false, directLogin = false) => {
        try {
            let data;

            if (directLogin) {
                // Direct login without OTP
                data = await apiRequest('/auth/login', {
                    method: 'POST',
                    body: { email, password }
                });
            } else if (!otpToken) {
                // Start OTP flow
                const init = await apiRequest('/auth/login/start', {
                    method: 'POST',
                    body: { email, password }
                });
                return {
                    success: false,
                    requiresOtp: true,
                    token: init.token,
                    message: init.message || 'Enter the OTP sent to your email',
                };
            } else {
                // Verify OTP
                data = await apiRequest('/auth/login/verify', {
                    method: 'POST',
                    body: { token: otpToken, code: otpCode, purpose: 'login' }
                });
            }

            if (rememberMe) {
                localStorage.setItem('token', data.access_token);
                localStorage.setItem('rememberMe', 'true');
            } else {
                // Store in session (cleared when browser closes)
                sessionStorage.setItem('token', data.access_token);
            }
            
            setToken(data.access_token);
            return { success: true };
        } catch (error) {
            return {
                success: false,
                error: error.payload?.detail || 'Unable to login'
            };
        }
    };

    const signup = async (username, email, password, otpToken, otpCode) => {
        try {
            if (!otpToken) {
                const init = await apiRequest('/auth/signup/start', {
                    method: 'POST',
                    body: { username, email, password }
                });
                return {
                    success: false,
                    requiresOtp: true,
                    token: init.token,
                    message: init.message || 'Enter the OTP sent to your email',
                    context: { email, password }
                };
            }

            await apiRequest('/auth/signup/verify', {
                method: 'POST',
                body: { token: otpToken, code: otpCode, purpose: 'signup' }
            });

            return { success: true };
        } catch (error) {
            return {
                success: false,
                error: error.payload?.detail || 'Unable to sign up'
            };
        }
    };

    const logout = () => {
        localStorage.removeItem('token');
        localStorage.removeItem('rememberMe');
        sessionStorage.removeItem('token');
        setToken(null);
        setUser(null);
    };

    const resetPassword = async (email, newPassword, otpToken, otpCode) => {
        try {
            if (!otpToken) {
                const init = await apiRequest('/auth/forgot-password', {
                    method: 'POST',
                    body: { email }
                });
                return {
                    success: false,
                    requiresOtp: true,
                    token: init.token,
                    message: init.message || 'Enter the OTP sent to your email',
                };
            }

            await apiRequest('/auth/reset-password', {
                method: 'POST',
                body: { token: otpToken, code: otpCode, new_password: newPassword }
            });
            return { success: true };
        } catch (error) {
            return {
                success: false,
                error: error.payload?.detail || 'Unable to reset password'
            };
        }
    };

    return (
        <AuthContext.Provider value={{ user, token, login, signup, logout, resetPassword, loading }}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error('useAuth must be used within AuthProvider');
    }
    return context;
};
