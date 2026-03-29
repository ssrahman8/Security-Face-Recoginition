
import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Home, Clock, Leaf, Building2, LogOut, ShieldCheck,
    ChevronRight, Timer, CheckCircle, AlertCircle, User
} from 'lucide-react';
import WebcamCapture from './WebcamCapture';
import api from '../api';

const navItems = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'attendance', label: 'Attendance', icon: Clock },
    { id: 'leaves', label: 'Leaves & WFH', icon: Leaf },
    { id: 'office', label: 'Office Plan', icon: Building2 },
    { id: 'profile', label: 'My Profile', icon: User },
];

// ── Live elapsed timer since clock-in ────────────────────────────────────
function useLiveTimer(clockInTime) {
    const [elapsed, setElapsed] = React.useState('00:00:00');

    React.useEffect(() => {
        if (!clockInTime) { setElapsed('00:00:00'); return; }
        const calc = () => {
            const [h, m] = clockInTime.split(':').map(Number);
            const now = new Date();
            const inMs = new Date(now.getFullYear(), now.getMonth(), now.getDate(), h, m, 0).getTime();
            let diff = Math.max(0, Math.floor((now.getTime() - inMs) / 1000));
            const ss = diff % 60; diff = Math.floor(diff / 60);
            const mm = diff % 60; const hh = Math.floor(diff / 60);
            setElapsed(`${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`);
        };
        calc();
        const t = setInterval(calc, 1000);
        return () => clearInterval(t);
    }, [clockInTime]);

    return elapsed;
}

const ClockButton = ({ label, color, onClick }) => (
    <motion.button
        whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.96 }}
        onClick={onClick}
        style={{
            width: '100%', padding: '9px 0', borderRadius: 10, fontSize: 12,
            fontWeight: 700, cursor: 'pointer', letterSpacing: 0.5,
            background: `${color}12`, border: `1px solid ${color}35`, color,
        }}
    >
        {label}
    </motion.button>
);

const Sidebar = ({ active, setActive, user, setUser, onLogout }) => {
    const [clockMode, setClockMode] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [successMsg, setSuccessMsg] = useState('');

    const today = new Date().toISOString().slice(0, 10);
    const todaySession = user?.work_sessions?.find(s => s.date === today);
    const isClockedIn = todaySession && !todaySession.clock_out;
    const isClockedOut = todaySession && todaySession.clock_out;

    const elapsed = useLiveTimer(isClockedIn ? todaySession?.clock_in : null);

    const handleScan = async (blob) => {
        if (!blob) return;
        setError(''); setLoading(true); setSuccessMsg('');
        try {
            const data = new FormData();
            data.append('image', blob, 'scan.jpg');
            const endpoint = clockMode === 'in' ? '/clockin' : '/clockout';
            const res = await api.post(endpoint, data);
            const updated = res.data.user;
            localStorage.setItem('sfr_user', JSON.stringify(updated));
            setUser(updated);
            setSuccessMsg(res.data.message);
            setTimeout(() => { setClockMode(null); setSuccessMsg(''); }, 2000);
        } catch (err) {
            setError(err.response?.data?.detail || 'Face not recognized.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <aside className="w-64 h-screen sticky top-0 bg-[#DDD0C8] border-r border-[#C4B7A6] flex flex-col z-50">
            {/* Logo */}
            <div className="p-6 border-b border-[#C4B7A6]">
                <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-[var(--brown)]/10 border border-[var(--brown)]/30 flex items-center justify-center">
                        <ShieldCheck size={20} className="text-[var(--brown)]" />
                    </div>
                    <div>
                        <p className="text-[var(--brown)] font-extrabold text-sm tracking-wide">SecureFace</p>
                        <p className="text-[#323232]/50 text-[10px] font-medium tracking-wider">EMPLOYEE PORTAL</p>
                    </div>
                </div>
            </div>

            {/* Avatar */}
            <div className="p-5 border-b border-[#C4B7A6] bg-[#D5C8BE]">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full flex-shrink-0 bg-[var(--brown)]/10 border border-[var(--brown)]/30 flex items-center justify-center text-[var(--brown)] font-bold">
                        {user?.name?.charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                        <p className="text-[#323232] font-semibold text-sm truncate">{user?.name}</p>
                        <p className="text-[#323232]/50 text-xs truncate">{user?.project?.role || 'Employee'}</p>
                    </div>
                </div>
            </div>

            {/* ── Clock In / Out Block ────────────────────────── */}
            <div className="p-4 border-b border-[#C4B7A6]">
                <p className="text-[#323232]/50 text-[10px] font-bold uppercase tracking-widest mb-3">
                    Attendance
                </p>
                <div className="flex flex-col gap-2">
                    {!isClockedIn && !isClockedOut && (
                        <ClockButton label="⏵ Clock In" color="#10b981"
                            onClick={() => { setClockMode('in'); setError(''); }} />
                    )}
                    {isClockedIn && (
                        <ClockButton label="⏹ Clock Out" color="var(--brown)"
                            onClick={() => { setClockMode('out'); setError(''); }} />
                    )}
                    {isClockedOut && (
                        <div className="p-2.5 rounded-xl bg-green-500/10 border border-green-500/20 text-green-700 text-xs font-bold text-center">
                            ✓ {todaySession.clock_in} → {todaySession.clock_out}
                        </div>
                    )}
                    {isClockedIn && (
                        <div className="text-center mt-2 p-3 rounded-xl bg-white/40 border border-[#C4B7A6]">
                            <p className="text-[#323232]/50 text-[9px] uppercase tracking-widest mb-1">Session Time</p>
                            <p className="text-[var(--brown)] text-xl font-mono font-bold tracking-widest">
                                {elapsed}
                            </p>
                            <p className="text-[#323232]/40 text-[9px] mt-1">started at {todaySession.clock_in}</p>
                        </div>
                    )}
                </div>

                {/* Face scan popup */}
                <AnimatePresence>
                    {clockMode && (
                        <motion.div
                            initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}
                            className="fixed left-64 top-40 w-80 z-[100] bg-white rounded-2xl border border-[#C4B7A6] p-5 m-4 shadow-lg">
                            <div className="text-[#323232] font-bold mb-1 text-sm flex items-center gap-2">
                                {clockMode === 'in' ? <div className="w-2 h-2 rounded-full bg-green-500"></div> : <div className="w-2 h-2 rounded-full bg-[var(--brown)]"></div>}
                                {clockMode === 'in' ? 'Clock In' : 'Clock Out'}
                            </div>
                            <p className="text-[#323232]/50 text-xs mb-4">
                                Scan your face to {clockMode === 'in' ? 'start' : 'end'} your session.
                            </p>
                            {successMsg ? (
                                <div className="flex flex-col items-center justify-center py-6 gap-3">
                                    <CheckCircle size={40} className="text-green-600" />
                                    <p className="text-green-700 font-bold">{successMsg}</p>
                                </div>
                            ) : (
                                <>
                                    <div className="rounded-xl overflow-hidden border border-[#C4B7A6] bg-black mb-3 relative group">
                                        <WebcamCapture onCapture={handleScan} />
                                        <div className="absolute top-0 left-0 w-full h-0.5 bg-[var(--brown)] animate-[scanline_2s_linear_infinite] opacity-70 z-20"></div>
                                    </div>

                                    {loading && <p className="text-[var(--brown)] text-xs text-center animate-pulse font-mono">Verifying biometrics...</p>}

                                    {error && (
                                        <div className="flex gap-2 items-center mt-2 bg-red-500/10 border border-red-500/20 p-2 rounded-lg text-red-600 text-xs">
                                            <AlertCircle size={14} /> {error}
                                        </div>
                                    )}
                                    <motion.button whileTap={{ scale: 0.95 }}
                                        onClick={() => { setClockMode(null); setError(''); }}
                                        className="mt-3 w-full text-[#323232]/50 text-xs hover:text-[#323232] py-2">
                                        Cancel
                                    </motion.button>
                                </>
                            )}
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>

            {/* Navigation */}
            <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
                {navItems.map(({ id, label, icon: Icon }) => {
                    const isActive = active === id;
                    return (
                        <motion.button key={id}
                            whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
                            onClick={() => setActive(id)}
                            className={`w-full flex items-center gap-3 px-3 py-3 rounded-xl text-left transition-all ${isActive
                                ? 'bg-[var(--brown)]/10 border border-[var(--brown)]/20'
                                : 'border border-transparent hover:bg-white/40 hover:border-[#C4B7A6]'
                                }`}>
                            <Icon size={18} className={`transition-colors ${isActive ? 'text-[var(--brown)]' : 'text-[#323232]/50'}`} />
                            <span className={`text-sm font-medium transition-colors ${isActive ? 'text-[#323232] font-semibold' : 'text-[#323232]/60'}`}>{label}</span>
                            {isActive && <ChevronRight size={14} className="ml-auto text-[var(--brown)]" />}
                        </motion.button>
                    );
                })}
            </nav>

            {/* Logout */}
            <div className="p-4">
                <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.95 }}
                    onClick={onLogout}
                    className="w-full flex items-center gap-3 px-3 py-3 rounded-xl bg-red-500/5 border border-red-500/10 hover:bg-red-500/10 hover:border-red-500/30 transition-all group">
                    <LogOut size={18} className="text-red-500/70 group-hover:text-red-500 transition-colors" />
                    <span className="text-sm font-medium text-red-500/70 group-hover:text-red-500 transition-colors">Logout</span>
                </motion.button>
            </div>
        </aside>
    );
};

export default Sidebar;
