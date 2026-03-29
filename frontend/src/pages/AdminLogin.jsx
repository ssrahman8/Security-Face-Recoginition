
import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Shield, Key, Eye, EyeOff, Lock } from 'lucide-react';
import api from '../api';

const AdminLogin = () => {
    const navigate = useNavigate();
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [showPass, setShowPass] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const handleLogin = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');
        try {
            const formData = new FormData();
            formData.append('username', username);
            formData.append('password', password);
            const res = await api.post('/admin/login', formData);
            localStorage.setItem('sfr_admin_token', res.data.token);
            localStorage.setItem('sfr_admin_user', JSON.stringify(res.data.user));
            navigate('/admin');
        } catch (err) {
            setError(err.response?.data?.detail || 'Access Denied: Invalid Credentials');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center p-6 bg-[#DDD0C8]">
            <motion.div
                initial={{ opacity: 0, y: 20, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ type: 'spring', stiffness: 130, damping: 20 }}
                className="w-full max-w-4xl rounded-2xl overflow-hidden grid md:grid-cols-2 bg-white border border-[#C4B7A6]"
            >
                {/* ── Left: Illustration Panel ─────────────────────── */}
                <div className="hidden md:flex flex-col items-center justify-center p-10 bg-[var(--brown)] relative overflow-hidden">
                    {/* Decorative circles */}
                    <div className="absolute -top-16 -left-16 w-48 h-48 bg-white/5 rounded-full"></div>
                    <div className="absolute -bottom-20 -right-20 w-56 h-56 bg-white/5 rounded-full"></div>

                    {/* Shield icon as main visual */}
                    <motion.div
                        initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
                        transition={{ delay: 0.2, type: 'spring' }}
                        className="relative z-10 mb-8"
                    >
                        <div className="w-32 h-32 rounded-2xl bg-white/10 border border-white/20 flex items-center justify-center">
                            <Shield size={64} className="text-white/90" />
                        </div>
                    </motion.div>

                    <motion.div
                        initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.3 }}
                        className="text-center relative z-10"
                    >
                        <h2 className="text-2xl font-bold text-white mb-2">Security Admin</h2>
                        <p className="text-white/60 text-sm max-w-xs leading-relaxed">
                            Access the enterprise security command center. Monitor threats, manage users, and verify encryption integrity.
                        </p>
                    </motion.div>

                    <motion.div
                        initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                        transition={{ delay: 0.5 }}
                        className="mt-8 grid gap-2 text-left relative z-10 w-full max-w-xs"
                    >
                        {['Real-time Monitoring', 'Encryption Inspector', 'User Management'].map((item, i) => (
                            <div key={i} className="flex items-center gap-3 p-2.5 rounded-lg bg-white/5 border border-white/10">
                                <span className="w-1.5 h-1.5 rounded-full bg-white/60"></span>
                                <span className="text-white/70 text-xs font-medium">{item}</span>
                            </div>
                        ))}
                    </motion.div>
                </div>

                {/* ── Right: Login Form ────────────────────────────── */}
                <div className="p-8 md:p-12 flex flex-col justify-center">
                    <div className="mb-8">
                        <h3 className="text-2xl font-bold text-[#323232] mb-1">
                            Login to <span className="text-[var(--brown)]">Admin Dashboard</span>
                        </h3>
                        <p className="text-[#323232]/50 text-sm">Enter your admin credentials</p>
                    </div>

                    <form onSubmit={handleLogin} className="flex flex-col gap-5">
                        <div>
                            <label className="text-[#323232]/60 text-xs font-medium mb-1.5 block">Admin ID</label>
                            <div className="relative">
                                <input
                                    type="text"
                                    value={username}
                                    onChange={(e) => setUsername(e.target.value)}
                                    className="w-full px-4 py-3 rounded-lg border border-[#C4B7A6] bg-white text-[#323232] focus:outline-none focus:border-[var(--brown)] transition-colors text-sm"
                                    placeholder="Enter admin ID"
                                    required
                                    autoComplete="off"
                                />
                            </div>
                        </div>

                        <div>
                            <label className="text-[#323232]/60 text-xs font-medium mb-1.5 block">Password</label>
                            <div className="relative">
                                <input
                                    type={showPass ? "text" : "password"}
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    className="w-full px-4 py-3 rounded-lg border border-[#C4B7A6] bg-white text-[#323232] focus:outline-none focus:border-[var(--brown)] transition-colors text-sm pr-10"
                                    placeholder="••••••••••••"
                                    required
                                    autoComplete="off"
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPass(!showPass)}
                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#323232]/40 hover:text-[#323232] transition-colors"
                                >
                                    {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                                </button>
                            </div>
                        </div>

                        {error && (
                            <motion.div initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }}
                                className="bg-red-50 border border-red-200 text-red-600 p-3 rounded-lg text-xs font-medium flex items-center gap-2">
                                <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse"></span> {error}
                            </motion.div>
                        )}

                        <motion.button
                            whileHover={{ scale: 1.02 }}
                            whileTap={{ scale: 0.97 }}
                            disabled={loading}
                            className="w-full py-3.5 rounded-full font-bold text-sm text-white flex items-center justify-center gap-2 transition-all disabled:opacity-50"
                            style={{ background: 'var(--brown)' }}
                        >
                            {loading ? (
                                <span className="flex items-center gap-2">
                                    <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                                    Authenticating...
                                </span>
                            ) : 'LOGIN'}
                        </motion.button>
                    </form>

                    <p className="mt-6 text-center text-[#323232]/50 text-xs">
                        Don't have access?{' '}
                        <Link to="/login" className="text-[var(--brown)] font-semibold hover:underline">Employee Login</Link>
                    </p>
                </div>
            </motion.div>
        </div>
    );
};

export default AdminLogin;
