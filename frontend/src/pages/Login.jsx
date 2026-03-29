
import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { ChevronRight, Shield, Globe, Lock, Cpu, Server } from 'lucide-react';
import WebcamCapture from '../components/WebcamCapture';
import api from '../api';
import { useNavigate, Link, useLocation } from 'react-router-dom';

const Login = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const justRegistered = location.state?.registered;
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [securityError, setSecurityError] = useState(''); // Security-specific error for camera panel
    const [authStep, setAuthStep] = useState('password'); // 'password' or 'face'
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [passwordVerified, setPasswordVerified] = useState(null); // Stores user data after password verification

    // Clear any leftover session so newly registered users can log in fresh
    useEffect(() => {
        localStorage.removeItem('sfr_user');
    }, []);

    const handlePasswordLogin = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        try {
            const data = new FormData();
            data.append('email', email);
            data.append('password', password);

            const response = await api.post('/login_password', data);
            // Store user data and move to face verification step
            setPasswordVerified(response.data.user);
            setAuthStep('face');
            setLoading(false);

        } catch (err) {
            setError(err.response?.data?.detail || "Invalid credentials.");
            setLoading(false);
        }
    };

    const handleCapture = async (blob) => {
        if (!blob) return;

        setError('');
        setSecurityError('');
        setLoading(true);

        try {
            const data = new FormData();
            data.append('image', blob, 'face_login.jpg');
            data.append('email', passwordVerified.email);
            // MNC SECURITY FIX: Send only email, not the full user object containing PII/hashes

            const response = await api.post('/verify_face_login', data);
            localStorage.setItem('sfr_user', JSON.stringify(response.data.user));
            navigate('/dashboard', {
                state: {
                    user: response.data.user,
                    distance: response.data.distance,
                    auth_method: 'password_face',
                    confidence: response.data.confidence,
                    confidence_grade: response.data.confidence_grade
                }
            });

        } catch (err) {
            const detail = err.response?.data?.detail || "Face verification failed. Identity mismatch.";
            // Security-specific messages go into camera panel; other errors go to general error
            if (detail.startsWith('SECURITY')) {
                setSecurityError(detail);
            } else {
                setError(detail);
            }
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen flex flex-col md:flex-row bg-[#DDD0C8] overflow-hidden">
            {/* Left Side: Hero Section */}
            <div className="hidden md:flex md:w-1/2 relative flex-col justify-between p-12 overflow-hidden border-r border-white/5">
                {/* Background Decoration */}
                <div className="absolute inset-0 hero-mesh opacity-20"></div>
                <div className="absolute -top-24 -left-24 w-96 h-96 bg-[var(--primary)]/10 rounded-full blur-[120px]"></div>
                <div className="absolute -bottom-24 -right-24 w-96 h-96 bg-[var(--primary-light)]/5 rounded-full blur-[120px]"></div>

                <div className="relative z-10">
                    <div className="flex items-center gap-3 mb-12">
                        <div className="p-2 bg-[var(--primary)]/10 rounded-lg border border-[var(--primary)]/20 shadow-[0_0_15px_var(--primary-light)_33]">
                            <Shield size={24} className="text-[var(--brown)]" />
                        </div>
                        <span className="text-xl font-bold tracking-tight text-[var(--brown)]">SecureFace Global</span>
                    </div>

                    <motion.div
                        initial={{ opacity: 0, x: -20, scale: 0.95 }}
                        animate={{ opacity: 1, x: 0, scale: 1 }}
                        transition={{ delay: 0.2, type: 'spring', stiffness: 120, damping: 20 }}
                    >
                        <h1 className="text-5xl lg:text-6xl font-black text-[#323232] leading-[1.1] mb-6">
                            Next-Generation <br />
                            <span className="text-[var(--brown)]">Identity</span> Infrastructure.
                        </h1>
                        <p className="text-[#323232] text-lg max-w-md leading-relaxed">
                            Enterprise-grade biometric authentication powered by chaos-based encryption and real-time liveness neural networks.
                        </p>
                    </motion.div>
                </div>

                <div className="relative z-10 grid grid-cols-2 gap-8">
                    {[
                        { icon: Lock, label: "Quantum Resilience", desc: "Chaos-based encryption" },
                        { icon: Cpu, label: "Biometric Auth", desc: "SFace Neural Engine" },
                        { icon: Globe, label: "Global Network", desc: "Edge deployment" },
                        { icon: Server, label: "Zero Trust", desc: "Identity-centric security" }
                    ].map((item, i) => (
                        <motion.div
                            key={i}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.4 + (i * 0.1) }}
                            className="flex flex-col gap-2"
                        >
                            <item.icon size={20} className="text-slate-500" />
                            <h4 className="text-sm font-bold text-[#323232] tracking-wide uppercase tracking-widest">{item.label}</h4>
                            <p className="text-xs text-slate-500">{item.desc}</p>
                        </motion.div>
                    ))}
                </div>
            </div>

            {/* Right Side: Authentication Section */}
            <div className="flex-1 flex flex-col items-center justify-center p-6 md:p-12 relative bg-[#DDD0C8]">
                <div className="absolute inset-0 bg-white/[0.01] hero-mesh md:hidden"></div>

                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="w-full max-w-md"
                >
                    <div className="mb-10 text-center md:text-left">
                        <div className="md:hidden flex justify-center mb-6">
                            <Shield size={32} className="text-[var(--primary)] animate-pulse" />
                        </div>
                        <h2 className="text-3xl font-bold text-[#323232] mb-2">Authentication Portal</h2>
                        <p className="text-[#323232] text-sm">
                            {authStep === 'password'
                                ? 'Login with your email and password'
                                : 'Verify your face to complete authentication'}
                        </p>
                    </div>

                    {/* Registration success banner */}
                    {justRegistered && (
                        <motion.div
                            initial={{ opacity: 0, y: -8 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="mb-4 p-3 bg-green-500/10 border border-green-500/30 rounded-xl flex items-center gap-3 text-green-400 text-sm font-medium"
                        >
                            <Shield size={16} className="shrink-0" />
                            <span>Registration successful! Please log in below to access your dashboard.</span>
                        </motion.div>
                    )}

                    {/* Show progress indicator */}
                    {passwordVerified && (
                        <div className="mb-6 flex items-center gap-2">
                            <div className="flex-1 h-1 bg-[var(--brown)] rounded-full"></div>
                            <span className="text-xs text-[#323232] font-semibold">Step 2: Face Verification</span>
                        </div>
                    )}

                    <div className="relative rounded-2xl overflow-hidden border border-white/10 bg-black shadow-[0_20px_50px_rgba(0,0,0,0.5)] transition-all hover:border-[var(--primary)]/20">

                        {authStep === 'password' ? (
                            <div className="p-8">
                                <form onSubmit={handlePasswordLogin} className="flex flex-col gap-4">
                                    <div>
                                        <label className="block text-xs font-semibold text-[#FFFFFF] uppercase tracking-widest mb-2">Email Address</label>
                                        <input
                                            type="email"
                                            required
                                            value={email}
                                            onChange={(e) => setEmail(e.target.value)}
                                            className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 !text-white placeholder-white-400 focus:outline-none focus:border-[var(--primary)] transition-colors"
                                            placeholder="Enter your email"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-semibold text-[#FFFFFF] uppercase tracking-widest mb-2">Password</label>
                                        <input
                                            type="password"
                                            required
                                            value={password}
                                            onChange={(e) => setPassword(e.target.value)}
                                            className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 !text-white placeholder-white-400 focus:outline-none focus:border-[var(--primary)] transition-colors"
                                            placeholder="••••••••"
                                        />
                                    </div>

                                    <button
                                        type="submit"
                                        disabled={loading}
                                        className="mt-4 w-full bg-[var(--brown)] text-white font-bold py-3 rounded-xl hover:shadow-[0_0_20px_rgba(139,111,71,0.4)] transition-all disabled:opacity-50 disabled:cursor-not-allowed flex justify-center items-center h-[52px]"
                                    >
                                        {loading ? (
                                            <div className="w-5 h-5 border-2 border-black/20 border-t-black rounded-full animate-spin"></div>
                                        ) : (
                                            "Proceed to Face Verification"
                                        )}
                                    </button>
                                </form>
                            </div>
                        ) : (
                            <>
                                <WebcamCapture onCapture={handleCapture} securityError={securityError} />

                                {loading && (
                                    <div className="absolute inset-0 flex items-center justify-center bg-black/80 backdrop-blur-md z-30">
                                        <div className="flex flex-col items-center gap-4">
                                            <div className="relative">
                                                <div className="w-16 h-16 border-2 border-[var(--primary)]/20 rounded-full"></div>
                                                <div className="absolute top-0 left-0 w-16 h-16 border-t-2 border-[var(--primary)] rounded-full animate-spin"></div>
                                            </div>
                                            <div className="flex flex-col items-center">
                                                <p className="text-[var(--primary)] text-xs font-black tracking-[0.2em] uppercase mb-1">Verifying Face</p>
                                                <div className="flex gap-1">
                                                    {[0, 1, 2].map(i => (
                                                        <motion.div
                                                            key={i}
                                                            animate={{ opacity: [0.3, 1, 0.3] }}
                                                            transition={{ repeat: Infinity, duration: 1, delay: i * 0.2 }}
                                                            className="w-1 h-1 bg-[var(--primary)] rounded-full"
                                                        />
                                                    ))}
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {/* Interactive Scan Line Effect */}
                                {!loading && <div className="scanner-line"></div>}

                                {/* Back button */}
                                <div className="absolute bottom-4 left-4">
                                    <button
                                        onClick={() => {
                                            setAuthStep('password');
                                            setPasswordVerified(null);
                                            setError('');
                                            setSecurityError('');
                                        }}
                                        className="text-[10px] text-slate-400 hover:text-white transition-colors uppercase tracking-widest font-bold"
                                    >
                                        ← Back
                                    </button>
                                </div>
                            </>
                        )}

                        {/* Viewport Corners */}
                        <div className="absolute top-4 left-4 w-4 h-4 border-t-2 border-l-2 border-white/20 rounded-tl-sm pointer-events-none"></div>
                        <div className="absolute top-4 right-4 w-4 h-4 border-t-2 border-r-2 border-white/20 rounded-tr-sm pointer-events-none"></div>
                        <div className="absolute bottom-4 left-4 w-4 h-4 border-b-2 border-l-2 border-white/20 rounded-bl-sm pointer-events-none"></div>
                        <div className="absolute bottom-4 right-4 w-4 h-4 border-b-2 border-r-2 border-white/20 rounded-br-sm pointer-events-none"></div>
                    </div>

                    {error && (
                        <motion.div
                            initial={{ opacity: 0, x: -10 }}
                            animate={{ opacity: 1, x: 0 }}
                            className="mt-6 p-4 bg-red-500/10 border border-red-500/20 rounded-xl flex items-center gap-3 text-red-400 text-sm font-medium"
                        >
                            <Shield size={18} className="shrink-0" />
                            <span>{error}</span>
                        </motion.div>
                    )}

                    <div className="mt-10 flex flex-col items-center gap-6">
                        <Link to="/register" className="group flex items-center gap-2 text-[#323232] hover:text-black transition-all text-sm font-medium pr-4 border-r border-white/10">
                            New Employee Registration <ChevronRight size={16} className="group-hover:translate-x-1 transition-transform" />
                        </Link>

                        <div className="flex items-center gap-4">
                            <Link to="/admin/login" className="text-[10px] text-slate-600 hover:text-[var(--neon-cyan)] transition-all uppercase tracking-widest font-bold">
                                Cloud Admin Session
                            </Link>
                            <div className="w-1 h-1 bg-white/10 rounded-full"></div>
                            <span className="text-[10px] text-[#323232] tracking-widest font-bold uppercase">V.4.2.0-SECURE</span>
                        </div>
                    </div>
                </motion.div>

                {/* Footer Brand */}
                <div className="absolute bottom-8 left-1/2 -translate-x-1/2 opacity-20 hidden md:block">
                    <p className="text-[10px] uppercase tracking-[0.4em] font-black text-white">Precision. Security. Sovereign.</p>
                </div>
            </div>
        </div>
    );
};

export default Login;
