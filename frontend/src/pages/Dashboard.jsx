import React, { useEffect, useState, useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
    User, Mail, Phone, Users, Car, Clock, CheckCircle,
    AlertCircle, Cake, TrendingUp, Laptop, Building, Building2,
    MapPin, Briefcase, Sun, Moon, Timer, CalendarCheck,
    Coffee, ArrowRightCircle, RefreshCw
} from 'lucide-react';
import Sidebar from '../components/Sidebar';
import WebcamCapture from '../components/WebcamCapture';
import api from '../api';

// ─── Professional theme helpers ───────────────────────────────────────────
const theme = {
    primary: '#8B6F47',
    primaryLight: '#A68B5B',
    brown: '#8B6F47',
    accent: '#10b981',
    textDark: '#323232',
    textLight: '#DDD0C8',
};

const cleanCard = {
    background: '#ffffff',
    border: '1px solid #C4B7A6',
    borderRadius: '16px',
};

const neonText = (color) => ({
    color: color,
    textShadow: 'none',
});

const neonBorder = (color) => ({
    borderColor: `${color}22`,
    boxShadow: 'none',
});

const StatCard = ({ icon: Icon, label, value, color, sub }) => (
    <motion.div
        whileHover={{ scale: 1.03 }}
        whileTap={{ scale: 0.97 }}
        style={{ ...cleanCard, ...neonBorder(color), padding: '20px' }}
    >
        <div className="flex items-center gap-3 mb-3">
            <div style={{
                width: 36, height: 36, borderRadius: 10, background: `${color}15`,
                display: 'flex', alignItems: 'center', justifyContent: 'center'
            }}>
                <Icon size={18} style={{ color: theme.brown }} />
            </div>
            <span style={{ color: '#323232', fontSize: 13, fontWeight: 500, opacity: 0.6 }}>{label}</span>
        </div>
        <p style={{ color: '#323232', fontSize: 26, fontWeight: 700 }}>{value}</p>
        {sub && <p style={{ color: '#323232', fontSize: 11, marginTop: 4, opacity: 0.5 }}>{sub}</p>}
    </motion.div>
);

// ─── Section wrapper ─────────────────────────────────────────────────────────
const Section = ({ children }) => (
    <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -12 }}
        transition={{ duration: 0.25 }}
        className="w-full"
    >
        {children}
    </motion.div>
);


// ═══════════════════════════════════════════════════════════════════════════════
// HOMESECTION
// ═══════════════════════════════════════════════════════════════════════════════
const HomeSection = ({ user, employees, loginMetrics }) => {
    const [time, setTime] = useState(new Date());
    useEffect(() => {
        const t = setInterval(() => setTime(new Date()), 1000);
        return () => clearInterval(t);
    }, []);

    const leaves = user?.leaves || { total: 20, used: 0, wfh_used: 0 };
    const remaining = leaves.total - leaves.used;
    const sessions = user?.work_sessions || [];
    const todaySession = sessions.find(s => s.date === new Date().toISOString().slice(0, 10));

    // Active employees count
    const activeCount = (employees || []).filter(e => e.status === 'online').length;

    // Upcoming birthdays (next 30 days)
    const today = new Date();
    const upcoming = (employees || [])
        .filter(e => e.birthday)
        .map(e => {
            const [, m, d] = e.birthday.split('-').map(Number);
            let bday = new Date(today.getFullYear(), m - 1, d);
            if (bday < today) bday = new Date(today.getFullYear() + 1, m - 1, d);
            const diff = Math.ceil((bday - today) / (1000 * 60 * 60 * 24));
            return { ...e, diff, bdayStr: bday.toDateString() };
        })
        .filter(e => e.diff <= 30)
        .sort((a, b) => a.diff - b.diff);

    return (
        <Section>
            {/* Live Clock Banner */}
            <div className="p-8 mb-6 relative overflow-hidden flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white rounded-2xl border border-[#C4B7A6]">
                <div className="relative z-10">
                    <p className="text-[#323232]/50 text-xs font-bold uppercase tracking-widest mb-2">
                        {time.toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                    </p>
                    <h1 className="text-3xl font-bold text-[#323232]">
                        Good {time.getHours() < 12 ? 'Morning' : time.getHours() < 17 ? 'Afternoon' : 'Evening'},{' '}
                        <span className="text-[var(--brown)]">{user?.name?.split(' ')[0]}</span> 👋
                    </h1>
                    <p className="text-[#323232]/50 text-sm mt-2 flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-[var(--brown)]"></span>
                        {user?.project?.role} · {user?.project?.name}
                    </p>
                    
                    {/* Advanced Biometric Login Stats */}
                    {loginMetrics?.confidence && (
                        <div className="mt-4 p-3 bg-green-50 border border-green-200 rounded-lg inline-block">
                            <p className="text-xs font-bold text-green-800 uppercase tracking-widest mb-1 flex items-center gap-2">
                                <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span>
                                Identity Verified
                            </p>
                            <p className="text-sm text-green-900 font-mono">
                                Match: <span className="font-bold">{loginMetrics.confidence_grade}</span> ({loginMetrics.confidence}%)
                            </p>
                        </div>
                    )}
                </div>
                <div className="text-right relative z-10">
                    <p className="text-4xl font-extrabold text-[#323232] tabular-nums tracking-wider">
                        {time.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' }).toLowerCase()}
                    </p>
                    <p className={`text-xs font-bold mt-2 uppercase tracking-wide py-1 px-3 rounded-full inline-block ${todaySession
                        ? (todaySession.clock_out ? 'bg-green-100 text-green-700 border border-green-300' : 'bg-[var(--brown)]/10 text-[var(--brown)] border border-[var(--brown)]/30')
                        : 'bg-orange-100 text-orange-700 border border-orange-300'
                        }`}>
                        {todaySession
                            ? todaySession.clock_out
                                ? `✅ Clocked out: ${todaySession.clock_out}`
                                : `🟢 Clocked in: ${todaySession.clock_in}`
                            : '⚪ Not clocked in yet'}
                    </p>
                </div>
            </div>

            {/* Quick Stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                <StatCard icon={Users} label="Active Now" value={activeCount}
                    sub="employees in office" color={theme.accent} />
                <StatCard icon={CalendarCheck} label="Leaves Remaining" value={remaining}
                    sub={`${leaves.used} used of ${leaves.total}`} color={theme.primary} />
                <StatCard icon={Timer} label="My Sessions" value={sessions.length}
                    sub="this month" color={theme.primaryLight} />
                <StatCard icon={Users} label="Total Team" value={(employees || []).length}
                    sub="registered" color={theme.brown} />
            </div>

            {/* Recent Sessions + Birthdays */}
            <div className="grid md:grid-cols-2 gap-6">
                {/* Recent Sessions */}
                <div className="p-6 bg-white rounded-2xl border border-gray-200">
                    <h3 className="text-[#323232] font-bold text-lg mb-4 flex items-center gap-2">
                        <Clock size={18} className="text-[var(--brown)]" /> Recent Sessions
                    </h3>
                    <div className="flex flex-col gap-2 max-h-60 overflow-y-auto pr-2">
                        {sessions.slice(0, 6).map((s, i) => (
                            <div key={i} className={`flex justify-between p-3 rounded-xl border transition-colors ${i === 0
                                ? 'bg-blue-50 border-blue-200'
                                : 'bg-gray-50 border-gray-200 hover:bg-gray-100'
                                }`}>
                                <div>
                                    <p className="text-gray-900 text-xs font-bold">{s.date}</p>
                                    <p className="text-gray-600 text-[10px] mt-0.5">{s.type === 'wfh' ? '🏠 Work From Home' : '🏢 Office'}</p>
                                </div>
                                <div className="text-right">
                                    <p className="text-green-600 text-xs font-mono font-bold">
                                        {s.clock_in} {s.clock_out ? `→ ${s.clock_out}` : '→ ...'}
                                    </p>
                                    {s.clock_in && s.clock_out && (() => {
                                        const [ih, im] = s.clock_in.split(':').map(Number);
                                        const [oh, om] = s.clock_out.split(':').map(Number);
                                        const hrs = ((oh * 60 + om) - (ih * 60 + im)) / 60;
                                        return <p className="text-gray-600 text-[10px]">{hrs.toFixed(1)}h</p>;
                                    })()}
                                </div>
                            </div>
                        ))}
                        {sessions.length === 0 && (
                            <div className="text-center py-8 text-gray-500 text-sm">No sessions yet. Clock in to start!</div>
                        )}
                    </div>
                </div>

                {/* Upcoming Birthdays */}
                <div className="p-6 bg-white rounded-2xl border border-gray-200">
                    <h3 className="text-gray-900 font-bold text-lg mb-4 flex items-center gap-2">
                        <Cake size={18} className="text-purple-600" /> Upcoming Birthdays
                    </h3>
                    <div className="flex flex-col gap-2">
                        {upcoming.length === 0 && (
                            <div className="text-center py-8 text-gray-500 text-sm">No birthdays in the next 30 days 🎂</div>
                        )}
                        {upcoming.map((e, i) => (
                            <motion.div key={i} whileHover={{ x: 4 }}
                                className={`flex justify-between items-center p-3 rounded-xl border ${e.diff <= 3 ? 'bg-purple-50 border-purple-200' : 'bg-gray-50 border-gray-200'
                                    }`}>
                                <div className="flex items-center gap-3">
                                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold ${e.diff <= 3 ? 'bg-purple-600 text-white' : 'bg-gray-400 text-white'
                                        }`}>
                                        {e.name.charAt(0)}
                                    </div>
                                    <div>
                                        <p className="text-gray-900 text-sm font-semibold">{e.name}</p>
                                        <p className="text-gray-500 text-xs">{e.bdayStr}</p>
                                    </div>
                                </div>
                                <span className={`text-xs font-bold ${e.diff === 0 ? 'text-green-600 animate-pulse' : 'text-purple-600'}`}>
                                    {e.diff === 0 ? '🎂 Today!' : `in ${e.diff}d`}
                                </span>
                            </motion.div>
                        ))}
                    </div>
                </div>
            </div>
        </Section>
    );
};


// ═══════════════════════════════════════════════════════════════════════════════
// ATTENDANCE SECTION
// ═══════════════════════════════════════════════════════════════════════════════
const AttendanceSection = ({ user, setUser }) => {
    const [mode, setMode] = useState(null); // 'clockin' | 'clockout' | null
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [successMsg, setSuccessMsg] = useState('');

    const today = new Date().toISOString().slice(0, 10);
    const todaySession = user?.work_sessions?.find(s => s.date === today);
    const isClockedIn = todaySession && !todaySession.clock_out;
    const isClockedOut = todaySession && todaySession.clock_out;

    const handleScan = async (blob) => {
        if (!blob) return;
        setError(''); setLoading(true); setSuccessMsg('');
        try {
            const data = new FormData();
            data.append('image', blob, 'scan.jpg');
            const endpoint = mode === 'clockin' ? '/clockin' : '/clockout';
            const res = await api.post(endpoint, data);
            const updatedUser = res.data.user;
            localStorage.setItem('sfr_user', JSON.stringify(updatedUser));
            setUser(updatedUser);
            
            // Build rich success message
            let msg = res.data.message;
            if (res.data.confidence_grade) {
                msg += ` | Match: ${res.data.confidence_grade} (${res.data.confidence}%)`;
            }
            if (res.data.emotion) {
                msg += ` | Mood: ${res.data.emotion}`;
            }
            setSuccessMsg(msg);
            
            setTimeout(() => { setMode(null); setSuccessMsg(''); }, 4000);
        } catch (err) {
            setError(err.response?.data?.detail || 'Face not recognized. Try again.');
        } finally {
            setLoading(false);
        }
    };

    const sessions = user?.work_sessions || [];

    return (
        <Section>
            <h2 style={{ color: '#1f2937', fontSize: 22, fontWeight: 700, marginBottom: 24 }}>
                <span style={neonText(theme.primary)}>Attendance</span> Tracker
            </h2>

            {/* Status Banner */}
            <div style={{
                ...cleanCard, padding: 20, marginBottom: 24,
                background: isClockedIn ? '#f0fdf4' : isClockedOut ? '#eff6ff' : '#fffbeb',
                border: `1px solid ${isClockedIn ? '#dcfce7' : isClockedOut ? '#dbeafe' : '#fef3c7'}`,
                display: 'flex', justifyContent: 'space-between', alignItems: 'center'
            }}>
                <div>
                    <p style={{ color: '#6b7280', fontSize: 12, marginBottom: 4 }}>Today's Status</p>
                    <p style={{ color: '#1f2937', fontWeight: 700, fontSize: 16 }}>
                        {isClockedIn ? '🟢 Currently Working' : isClockedOut ? '✅ Day Complete' : '⚪ Not Started'}
                    </p>
                    {todaySession && (
                        <p style={{ color: '#6b7280', fontSize: 12, marginTop: 4, fontFamily: 'monospace' }}>
                            In: {todaySession.clock_in}
                            {todaySession.clock_out ? `  |  Out: ${todaySession.clock_out}` : '  |  Out: —'}
                        </p>
                    )}
                </div>
                <div style={{ display: 'flex', gap: 10 }}>
                    {!isClockedIn && !isClockedOut && (
                        <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
                            onClick={() => setMode('clockin')}
                            style={{
                                padding: '10px 20px', borderRadius: 30, fontWeight: 700, fontSize: 13,
                                background: '#d1fae5', border: '1px solid #a7f3d0', color: '#059669'
                            }}>
                            Clock In
                        </motion.button>
                    )}
                    {isClockedIn && (
                        <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
                            onClick={() => setMode('clockout')}
                            style={{
                                padding: '10px 20px', borderRadius: 30, fontWeight: 700, fontSize: 13,
                                background: '#dbeafe', border: '1px solid #bfdbfe', color: theme.primaryLight
                            }}>
                            Clock Out
                        </motion.button>
                    )}
                    {isClockedOut && (
                        <span style={{ color: theme.accent, fontSize: 13, fontWeight: 600 }}>👍 See you tomorrow!</span>
                    )}
                </div>
            </div>

            {/* Face Scan Panel */}
            <AnimatePresence>
                {mode && (
                    <motion.div
                        initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}
                        style={{ overflow: 'hidden', marginBottom: 24 }}>
                        <div style={{
                            ...cleanCard, padding: 24,
                            border: `1px solid ${mode === 'clockin' ? '#dcfce7' : '#dbeafe'}`
                        }}>
                            <h3 style={{ color: '#1f2937', fontWeight: 700, fontSize: 15, marginBottom: 4 }}>
                                {mode === 'clockin' ? '🟢 Face Clock-In' : '🔵 Face Clock-Out'}
                            </h3>
                            <p style={{ color: '#6b7280', fontSize: 12, marginBottom: 16 }}>
                                Scan your face to {mode === 'clockin' ? 'start' : 'end'} your work session.
                            </p>
                            {successMsg ? (
                                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '32px 0', gap: 12 }}>
                                    <CheckCircle size={48} style={{ color: theme.accent }} />
                                    {successMsg.split(' | ').map((line, idx) => (
                                        <p key={idx} style={{ 
                                            color: idx === 0 ? theme.accent : '#6b7280', 
                                            fontWeight: idx === 0 ? 700 : 600, 
                                            fontSize: idx === 0 ? 16 : 14,
                                            margin: 0
                                        }}>
                                            {line}
                                        </p>
                                    ))}
                                </div>
                            ) : (
                                <div style={{ maxWidth: 400, margin: '0 auto' }}>
                                    <div style={{ borderRadius: 12, overflow: 'hidden', border: '1px solid #e5e7eb', marginBottom: 12 }}>
                                        <WebcamCapture onCapture={handleScan}
                                            label={loading ? 'Verifying...' : mode === 'clockin' ? 'Clock In' : 'Clock Out'} />
                                    </div>
                                    {loading && <p style={{ color: theme.primary, fontSize: 13, textAlign: 'center' }} className="animate-pulse">Verifying identity...</p>}
                                    {error && (
                                        <div style={{
                                            display: 'flex', gap: 8, alignItems: 'center', marginTop: 10,
                                            background: '#fee2e2', border: '1px solid #fecaca',
                                            padding: '10px 14px', borderRadius: 10, color: '#dc2626', fontSize: 13
                                        }}>
                                            <AlertCircle size={15} /> {error}
                                        </div>
                                    )}
                                </div>
                            )}
                            <button onClick={() => { setMode(null); setError(''); }}
                                style={{ marginTop: 12, color: '#9ca3af', fontSize: 12, background: 'none', border: 'none', cursor: 'pointer' }}>
                                ✕ Cancel
                            </button>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* History */}
            <div style={{ ...cleanCard, padding: 24 }}>
                <h3 style={{ color: '#1f2937', fontWeight: 700, fontSize: 15, marginBottom: 16 }}>Session History</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {sessions.length === 0 && (
                        <p style={{ color: '#9ca3af', fontSize: 13, textAlign: 'center', padding: '24px 0' }}>
                            No sessions recorded yet.
                        </p>
                    )}
                    {sessions.map((s, i) => {
                        let hrs = null;
                        if (s.clock_in && s.clock_out) {
                            const [ih, im] = s.clock_in.split(':').map(Number);
                            const [oh, om] = s.clock_out.split(':').map(Number);
                            hrs = (((oh * 60 + om) - (ih * 60 + im)) / 60).toFixed(1);
                        }
                        return (
                            <div key={i} style={{
                                display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr',
                                gap: 8, padding: '12px 16px', borderRadius: 10,
                                background: i === 0 ? '#eff6ff' : '#f9fafb',
                                border: `1px solid ${i === 0 ? '#dbeafe' : '#e5e7eb'}`
                            }}>
                                <div>
                                    <p style={{ color: '#6b7280', fontSize: 10 }}>DATE</p>
                                    <p style={{ color: '#1f2937', fontSize: 13, fontWeight: 600 }}>{s.date}</p>
                                </div>
                                <div>
                                    <p style={{ color: '#6b7280', fontSize: 10 }}>TYPE</p>
                                    <p style={{ color: s.type === 'wfh' ? theme.primaryLight : theme.primary, fontSize: 13 }}>
                                        {s.type === 'wfh' ? '🏠 WFH' : '🏢 Office'}
                                    </p>
                                </div>
                                <div>
                                    <p style={{ color: '#6b7280', fontSize: 10 }}>IN / OUT</p>
                                    <p style={{ color: theme.accent, fontSize: 13, fontFamily: 'monospace' }}>
                                        {s.clock_in} → {s.clock_out || '—'}
                                    </p>
                                </div>
                                <div>
                                    <p style={{ color: '#6b7280', fontSize: 10 }}>HOURS</p>
                                    <p style={{ color: '#1f2937', fontSize: 13, fontWeight: 700 }}>{hrs ? `${hrs}h` : '—'}</p>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
        </Section>
    );
};


// ═══════════════════════════════════════════════════════════════════════════════
// LEAVES SECTION
// ═══════════════════════════════════════════════════════════════════════════════
const LeavesSection = ({ user, setUser }) => {
    const leaves = user?.leaves || { total: 20, used: 0, wfh_used: 0 };
    const remaining = leaves.total - leaves.used;
    const wfhRemaining = 20 - leaves.wfh_used;

    const neon = {
        cyan: '#06b6d4',
        green: '#10b981',
        purple: '#a855f7',
        orange: '#f97316'
    };

    const ProgressBar = ({ value, max, color, label, sub }) => (
        <div style={{ marginBottom: 20 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                <span style={{ color: '#6b7280', fontSize: 13 }}>{label}</span>
                <span style={{ color, fontWeight: 700, fontSize: 13 }}>{value} / {max}</span>
            </div>
            <div style={{ height: 10, background: '#e5e7eb', borderRadius: 10, overflow: 'hidden' }}>
                <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${(value / max) * 100}%` }}
                    transition={{ duration: 1, delay: 0.2 }}
                    style={{
                        height: '100%', borderRadius: 10,
                        background: `linear-gradient(90deg, ${color}88, ${color})`,
                        boxShadow: `0 0 10px ${color}44`
                    }}
                />
            </div>
            {sub && <p style={{ color: '#9ca3af', fontSize: 11, marginTop: 4 }}>{sub}</p>}
        </div>
    );

    const sessions = user?.work_sessions || [];
    const wfhSessions = sessions.filter(s => s.type === 'wfh');

    // ── Request form state ────────────────────────────────────────
    const [reqType, setReqType] = useState('leave');
    const [fromDate, setFromDate] = useState('');
    const [toDate, setToDate] = useState('');
    const [reason, setReason] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [reqMsg, setReqMsg] = useState('');
    const [reqErr, setReqErr] = useState('');

    const submitRequest = async (e) => {
        e.preventDefault();
        if (!fromDate || !toDate) { setReqErr('Please select both dates.'); return; }
        setSubmitting(true); setReqMsg(''); setReqErr('');
        try {
            const data = new FormData();
            data.append('name', user.name);
            data.append('req_type', reqType);
            data.append('from_date', fromDate);
            data.append('to_date', toDate);
            data.append('reason', reason);
            const res = await api.post('/leave_request', data);
            const updated = res.data.user;
            localStorage.setItem('sfr_user', JSON.stringify(updated));
            setUser(updated);
            setReqMsg('✅ Request submitted to HR!');
            setFromDate(''); setToDate(''); setReason('');
        } catch (err) {
            setReqErr(err.response?.data?.detail || 'Submission failed.');
        } finally { setSubmitting(false); }
    };

    return (
        <Section>
            <h2 style={{ color: '#1f2937', fontSize: 22, fontWeight: 700, marginBottom: 24 }}>
                Leave & <span style={neonText(theme.accent)}>WFH</span> Management
            </h2>

            <div className="grid md:grid-cols-2 gap-6 mb-6">
                {/* Leave Balance */}
                <div style={{ ...cleanCard, padding: 24 }}>
                    <h3 style={{ color: '#1f2937', fontWeight: 700, marginBottom: 20, display: 'flex', alignItems: 'center', gap: 8 }}>
                        <CalendarCheck size={16} style={{ color: theme.primary }} /> Leave Balance
                    </h3>
                    <ProgressBar label="Annual Leaves Used" value={leaves.used} max={leaves.total}
                        color={theme.primary} sub={`${remaining} days remaining`} />
                    <ProgressBar label="WFH Days Used" value={leaves.wfh_used} max={20}
                        color={theme.primaryLight} sub={`${wfhRemaining} WFH days remaining`} />

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10, marginTop: 8 }}>
                        {[
                            { label: 'Remaining', val: remaining, color: theme.accent },
                            { label: 'Used', val: leaves.used, color: theme.brown },
                            { label: 'WFH Used', val: leaves.wfh_used, color: theme.primaryLight },
                        ].map((item, i) => (
                            <div key={i} style={{
                                textAlign: 'center', padding: '12px 8px', borderRadius: 12,
                                background: `${item.color}15`, border: `1px solid ${item.color}44`
                            }}>
                                <p style={{ color: item.color, fontSize: 22, fontWeight: 800 }}>{item.val}</p>
                                <p style={{ color: '#6b7280', fontSize: 11 }}>{item.label}</p>
                            </div>
                        ))}
                    </div>
                </div>

                {/* WFH Sessions */}
                <div style={{ ...cleanCard, padding: 24 }}>
                    <h3 style={{ color: '#1f2937', fontWeight: 700, marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
                        <Laptop size={16} style={{ color: neon.purple }} /> WFH Sessions
                    </h3>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 230, overflowY: 'auto' }}>
                        {wfhSessions.length === 0 && (
                            <p style={{ color: '#9ca3af', fontSize: 13, textAlign: 'center', padding: '20px 0' }}>
                                No WFH sessions yet.
                            </p>
                        )}
                        {wfhSessions.map((s, i) => (
                            <div key={i} style={{
                                display: 'flex', justifyContent: 'space-between',
                                padding: '10px 14px', borderRadius: 10,
                                background: '#f3e8ff', border: '1px solid #e9d5ff'
                            }}>
                                <span style={{ color: '#6b7280', fontSize: 13 }}>🏠 {s.date}</span>
                                <span style={{ color: neon.purple, fontFamily: 'monospace', fontSize: 12 }}>
                                    {s.clock_in} → {s.clock_out || '—'}
                                </span>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* ── Leave / WFH Request Form ───────────────────────────────── */}
            <div style={{
                ...cleanCard, padding: 28, marginBottom: 24,
                border: '1px solid #dcfce7', background: '#f0fdf4'
            }}>
                <h3 style={{
                    color: '#1f2937', fontWeight: 700, fontSize: 16, marginBottom: 4,
                    display: 'flex', alignItems: 'center', gap: 8
                }}>
                    <ArrowRightCircle size={17} style={{ color: neon.green }} />
                    Submit a Request to HR
                </h3>
                <p style={{ color: '#6b7280', fontSize: 12, marginBottom: 20 }}>
                    Your manager will review and approve / decline.
                </p>
                <form onSubmit={submitRequest}>
                    {/* Type Toggle */}
                    <div style={{ display: 'flex', gap: 10, marginBottom: 18 }}>
                        {[['leave', '🌴 Leave'], ['wfh', '🏠 Work From Home']].map(([val, lbl]) => (
                            <button type="button" key={val}
                                onClick={() => setReqType(val)}
                                style={{
                                    flex: 1, padding: '10px 0', borderRadius: 10, fontSize: 13,
                                    fontWeight: 700, cursor: 'pointer', transition: 'all 0.2s',
                                    background: reqType === val
                                        ? (val === 'leave' ? '#f0f9ff' : '#f3e8ff')
                                        : '#f3f4f6',
                                    border: reqType === val
                                        ? `1.5px solid ${val === 'leave' ? neon.cyan : '#e879f9'}`
                                        : '1px solid #e5e7eb',
                                    color: reqType === val
                                        ? (val === 'leave' ? neon.cyan : '#a855f7')
                                        : '#6b7280'
                                }}>
                                {lbl}
                            </button>
                        ))}
                    </div>
                    {/* Dates */}
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 14 }}>
                        {[['From Date', fromDate, setFromDate], ['To Date', toDate, setToDate]].map(([lbl, val, setter]) => (
                            <div key={lbl}>
                                <label style={{ color: '#6b7280', fontSize: 11, display: 'block', marginBottom: 6 }}>{lbl}</label>
                                <input type="date" value={val} onChange={e => setter(e.target.value)} required
                                    style={{
                                        width: '100%', padding: '10px 12px', borderRadius: 10, fontSize: 13,
                                        background: '#f9fafb', border: '1px solid #e5e7eb',
                                        color: '#1f2937', outline: 'none'
                                    }} />
                            </div>
                        ))}
                    </div>
                    {/* Reason */}
                    <div style={{ marginBottom: 16 }}>
                        <label style={{ color: '#6b7280', fontSize: 11, display: 'block', marginBottom: 6 }}>Reason (Required by MNC Policy)</label>
                        <textarea value={reason} onChange={e => setReason(e.target.value)} rows={2} required
                            placeholder="e.g. Medical appointment, family event..."
                            style={{
                                width: '100%', padding: '10px 12px', borderRadius: 10, fontSize: 13,
                                background: '#f9fafb', border: '1px solid #e5e7eb',
                                color: '#1f2937', outline: 'none', resize: 'vertical', fontFamily: 'inherit'
                            }} />
                    </div>
                    {reqErr && <p style={{ color: '#dc2626', fontSize: 12, marginBottom: 10 }}>⚠ {reqErr}</p>}
                    {reqMsg && <p style={{ color: neon.green, fontSize: 12, marginBottom: 10 }}>{reqMsg}</p>}
                    <motion.button type="submit" whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
                        disabled={submitting}
                        style={{
                            padding: '11px 28px', borderRadius: 30, fontWeight: 700, fontSize: 13,
                            cursor: 'pointer', background: '#dcfce7',
                            border: '1px solid #a7f3d0', color: neon.green, opacity: submitting ? 0.6 : 1
                        }}>
                        {submitting ? 'Submitting...' : 'Submit Request →'}
                    </motion.button>
                </form>
            </div>

            {/* ── My Requests History ─────────────────────────────────────── */}
            <div style={{ ...cleanCard, padding: 24, marginBottom: 24 }}>
                <h3 style={{
                    color: '#1f2937', fontWeight: 700, fontSize: 15, marginBottom: 16,
                    display: 'flex', alignItems: 'center', gap: 8
                }}>
                    <Clock size={15} style={{ color: neon.orange }} /> My Requests
                </h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {(user?.leave_requests || []).length === 0 && (
                        <p style={{ color: '#9ca3af', fontSize: 13, textAlign: 'center', padding: '16px 0' }}>
                            No requests submitted yet.
                        </p>
                    )}
                    {(user?.leave_requests || []).map((r, i) => {
                        const statusColor = r.status === 'approved' ? neon.green : r.status === 'declined' ? '#dc2626' : neon.orange;
                        return (
                            <div key={i} style={{
                                display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 90px',
                                gap: 8, padding: '12px 16px', borderRadius: 10,
                                background: '#f9fafb', border: '1px solid #e5e7eb'
                            }}>
                                <div>
                                    <p style={{ color: '#6b7280', fontSize: 10 }}>TYPE</p>
                                    <p style={{ color: r.type === 'wfh' ? '#a855f7' : neon.cyan, fontSize: 13, fontWeight: 600 }}>
                                        {r.type === 'wfh' ? '🏠 WFH' : '🌴 Leave'}
                                    </p>
                                </div>
                                <div>
                                    <p style={{ color: '#6b7280', fontSize: 10 }}>DATES</p>
                                    <p style={{ color: '#1f2937', fontSize: 12 }}>{r.from_date} → {r.to_date}</p>
                                </div>
                                <div>
                                    <p style={{ color: '#6b7280', fontSize: 10 }}>REASON</p>
                                    <p style={{
                                        color: '#6b7280', fontSize: 12,
                                        overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap'
                                    }}>
                                        {r.reason || '—'}
                                    </p>
                                </div>
                                <div style={{ textAlign: 'center' }}>
                                    <p style={{ color: '#6b7280', fontSize: 10, marginBottom: 4 }}>STATUS</p>
                                    <span style={{
                                        padding: '3px 10px', borderRadius: 20, fontSize: 11, fontWeight: 700,
                                        background: `${statusColor}18`, border: `1px solid ${statusColor}44`, color: statusColor
                                    }}>
                                        {r.status}
                                    </span>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* Login History */}
            <div style={{ ...cleanCard, padding: 24 }}>
                <h3 style={{ color: '#1f2937', fontWeight: 700, marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Clock size={16} style={{ color: neon.orange }} /> Login History (Face Scans)
                </h3>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 8 }}>
                    {(user?.login_history || []).length === 0 && (
                        <p style={{ color: '#9ca3af', fontSize: 13 }}>No history yet.</p>
                    )}
                    {(user?.login_history || []).map((t, i) => (
                        <div key={i} style={{
                            padding: '10px 14px', borderRadius: 10,
                            background: i === 0 ? '#eff6ff' : '#f9fafb',
                            border: `1px solid ${i === 0 ? '#dbeafe' : '#e5e7eb'}`,
                            display: 'flex', justifyContent: 'space-between'
                        }}>
                            <span style={{ color: '#6b7280', fontSize: 12 }}>{t.split(' ')[0]}</span>
                            <span style={{ color: neon.cyan, fontSize: 12, fontFamily: 'monospace' }}>{t.split(' ')[1]}</span>
                        </div>
                    ))}
                </div>
            </div>
        </Section>
    );
};


// ═══════════════════════════════════════════════════════════════════════════════
// OFFICE PLAN SECTION
// ═══════════════════════════════════════════════════════════════════════════════
const OfficePlanSection = ({ user, employees }) => {
    const userSeat = user?.seat || {};

    const neon = {
        cyan: '#06b6d4',
        green: '#10b981',
        purple: '#a855f7',
        orange: '#f97316'
    };

    // Build zone desks
    const zones = [
        { name: 'Engineering', color: neon.cyan, desks: ['B-01', 'B-02', 'B-03', 'B-04', 'B-05', 'B-06', 'B-07', 'B-08', 'B-09', 'B-10'] },
        { name: 'Frontend', color: neon.purple, desks: ['A-01', 'A-02', 'A-03', 'A-04', 'A-05', 'A-06'] },
        { name: 'Backend', color: neon.green, desks: ['C-01', 'C-02', 'C-03', 'C-04', 'C-05', 'C-06', 'C-07'] },
        { name: 'DevOps', color: neon.orange, desks: ['C-08', 'C-09', 'C-10'] },
        { name: 'General', color: '#888', desks: ['G-01', 'G-02', 'G-03', 'G-04'] },
    ];

    // Map desks to employees
    const deskMap = {};
    (employees || []).forEach(e => { if (e.seat?.desk) deskMap[e.seat.desk] = e; });

    return (
        <Section>
            <h2 className="text-2xl font-bold text-gray-900 mb-6 flex items-center gap-3">
                <Building2 className="text-blue-600" /> Office <span className="text-blue-600">Floor Plan</span>
            </h2>

            <div className="grid md:grid-cols-3 gap-6 mb-6">
                {/* Project Card */}
                <div className="p-6 col-span-1 border border-blue-200 bg-blue-50 rounded-2xl">
                    <div className="mb-4">
                        <p className="text-gray-600 text-[10px] font-bold uppercase tracking-widest mb-1">CURRENT PROJECT</p>
                        <p className="text-xl font-bold text-gray-900 mb-1">{user?.project?.name}</p>
                        <p className="text-sm text-gray-600">{user?.project?.role}</p>
                    </div>

                    <div className="border-t border-gray-200 pt-4 mb-4">
                        <p className="text-gray-600 text-[10px] font-bold uppercase tracking-widest mb-2">YOUR SEAT</p>
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-blue-100 border border-blue-300 flex items-center justify-center font-bold text-blue-600">
                                {userSeat.desk?.split('-')[1] || '?'}
                            </div>
                            <div>
                                <p className="text-gray-900 font-bold">{userSeat.desk || 'TBD'}</p>
                                <p className="text-xs text-gray-600">Floor {userSeat.floor} · {userSeat.zone}</p>
                            </div>
                        </div>
                    </div>

                    <div className="border-t border-gray-200 pt-4">
                        <p className="text-gray-600 text-[10px] font-bold uppercase tracking-widest mb-2">PROJECT TEAM</p>
                        <div className="flex flex-col gap-2">
                            {(employees || [])
                                .filter(e => e.project?.name === user?.project?.name && e.name !== user?.name)
                                .map((e, i) => (
                                    <div key={i} className="flex items-center gap-2">
                                        <div className={`w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-bold bg-purple-200 text-purple-700 relative`}>
                                            {e.name.charAt(0)}
                                            {e.status === 'online' && <span className="absolute bottom-0 right-0 w-2 h-2 rounded-full bg-green-500 border border-white"></span>}
                                        </div>
                                        <div>
                                            <p className="text-gray-900 text-xs font-semibold">{e.name}</p>
                                            <p className="text-gray-600 text-[10px]">{e.project?.role}</p>
                                        </div>
                                    </div>
                                ))}
                        </div>
                    </div>
                </div>

                {/* Seating Grid */}
                <div className="p-6 col-span-2 bg-white rounded-2xl border border-gray-200">
                    <h3 className="text-sm font-bold text-gray-900 mb-4 uppercase tracking-widest border-b border-gray-200 pb-2">
                        Interactive Seating Chart
                    </h3>
                    <div className="flex flex-col gap-5">
                        {zones.map((zone, zi) => (
                            <div key={zi}>
                                <p className="text-[10px] font-bold uppercase tracking-widest mb-2" style={{ color: zone.color }}>{zone.name} Zone</p>
                                <div className="flex flex-wrap gap-2">
                                    {zone.desks.map((desk, di) => {
                                        const occupant = deskMap[desk];
                                        const isMe = desk === userSeat.desk;
                                        const isOnline = occupant?.status === 'online';

                                        return (
                                            <motion.div key={di}
                                                whileHover={{ scale: 1.15, zIndex: 10 }}
                                                title={occupant ? `${occupant.name} (${occupant.project?.role})${isOnline ? ' - ONLINE' : ''}` : 'Empty'}
                                                className={`w-11 h-11 rounded-lg flex items-center justify-center text-xs font-bold cursor-pointer relative transition-all ${isMe ? 'border-2' : 'border'
                                                    }`}
                                                style={{
                                                    background: isMe ? `${zone.color}20` : occupant ? '#f3f4f6' : '#ffffff',
                                                    borderColor: isMe ? zone.color : occupant ? (isOnline ? '#10b981' : '#d1d5db') : '#e5e7eb',
                                                    boxShadow: isMe ? `0 0 14px ${zone.color}33` : (isOnline ? `0 0 8px #10b98144` : 'none'),
                                                    color: isMe ? zone.color : occupant ? '#1f2937' : '#9ca3af'
                                                }}>
                                                {isMe ? '★' : occupant ? occupant.name.charAt(0) : desk.split('-')[1]}
                                                {isOnline && !isMe && (
                                                    <div className="absolute top-0.5 right-0.5 w-1.5 h-1.5 rounded-full bg-green-500 shadow-[0_0_4px_#10b981]" />
                                                )}
                                            </motion.div>
                                        );
                                    })}
                                </div>
                            </div>
                        ))}
                    </div>

                    <div className="flex gap-4 mt-6 pt-4 border-t border-gray-200 text-[10px] text-gray-600 font-medium uppercase tracking-wider">
                        <div className="flex items-center gap-2"><div className="w-3 h-3 rounded bg-blue-100 border border-blue-400"></div> Your Seat</div>
                        <div className="flex items-center gap-2"><div className="w-3 h-3 rounded bg-gray-100 border border-gray-300"></div> Occupied</div>
                        <div className="flex items-center gap-2"><div className="w-3 h-3 rounded bg-green-200 border border-green-500 shadow-[0_0_5px_#10b981]"></div> Online</div>
                        <div className="flex items-center gap-2"><div className="w-3 h-3 rounded bg-white border border-gray-300 opacity-50"></div> Empty</div>
                    </div>
                </div>
            </div>
        </Section>
    );
};


// ═══════════════════════════════════════════════════════════════════════════════
// PROFILE SECTION
// ═══════════════════════════════════════════════════════════════════════════════
const ProfileSection = ({ user }) => {
    return (
        <Section>
            <h2 className="text-2xl font-bold text-gray-900 mb-6 flex items-center gap-3">
                <User className="text-blue-600" /> My <span className="text-blue-600">Profile</span>
            </h2>

            <div className="grid md:grid-cols-3 gap-6">
                {/* Identity Card */}
                <div className="p-8 flex flex-col items-center text-center relative overflow-hidden bg-white rounded-2xl border border-gray-200">
                    <div className="absolute inset-0 bg-gradient-to-b from-blue-500/5 to-transparent opacity-50"></div>
                    <div className="w-32 h-32 rounded-full border-2 border-blue-600 p-1 mb-4 shadow-[0_0_30px_rgba(37,99,235,0.2)] relative z-10">
                        <div className="w-full h-full rounded-full bg-gray-100 flex items-center justify-center overflow-hidden">
                            <User size={64} className="text-gray-400" />
                        </div>
                    </div>
                    <h3 className="text-2xl font-bold text-gray-900 mb-1">{user.name}</h3>
                    <p className="text-blue-600 font-medium mb-6">{user.project?.role}</p>

                    <div className="w-full grid gap-4 text-left">
                        <div className="p-4 rounded-xl bg-gray-50 border border-gray-200">
                            <p className="text-xs text-gray-600 uppercase tracking-wider mb-1">Pass ID</p>
                            <p className="text-gray-900 font-mono font-bold">EMP-{Math.floor(Math.random() * 10000)}</p>
                        </div>
                        <div className="p-4 rounded-xl bg-gray-50 border border-gray-200">
                            <p className="text-xs text-gray-600 uppercase tracking-wider mb-1">Email</p>
                            <p className="text-gray-900 font-medium break-all">{user.email}</p>
                        </div>
                    </div>
                </div>

                {/* Details Grid */}
                <div className="md:col-span-2 p-8 bg-white rounded-2xl border border-gray-200">
                    <h4 className="text-lg font-bold text-gray-900 mb-6 flex items-center gap-2 border-b border-gray-200 pb-4">
                        <Briefcase size={18} className="text-purple-600" /> Professional Details
                    </h4>

                    <div className="grid md:grid-cols-2 gap-6 mb-8">
                        <div>
                            <p className="text-gray-600 text-sm mb-1">Department</p>
                            <p className="text-gray-900 font-semibold text-lg">{user.project?.name || 'Engineering'}</p>
                        </div>
                        <div>
                            <p className="text-gray-600 text-sm mb-1">Current Role</p>
                            <p className="text-gray-900 font-semibold text-lg">{user.project?.role}</p>
                        </div>
                        <div>
                            <p className="text-gray-600 text-sm mb-1">Work Location</p>
                            <p className="text-gray-900 font-semibold text-lg flex items-center gap-2">
                                <MapPin size={16} className="text-green-600" />
                                Floor {user.seat?.floor}, {user.seat?.zone}
                            </p>
                        </div>
                        <div>
                            <p className="text-gray-600 text-sm mb-1">Desk ID</p>
                            <p className="text-gray-900 font-semibold text-lg font-mono text-blue-600">{user.seat?.desk}</p>
                        </div>
                    </div>

                    <h4 className="text-lg font-bold text-gray-900 mb-6 flex items-center gap-2 border-b border-gray-200 pb-4">
                        <User size={18} className="text-orange-600" /> Personal Information
                    </h4>

                    <div className="grid md:grid-cols-2 gap-6">
                        <div>
                            <p className="text-gray-600 text-sm mb-1">Phone</p>
                            <p className="text-gray-900 font-medium">{user.phone}</p>
                        </div>
                        <div>
                            <p className="text-gray-600 text-sm mb-1">Birthday</p>
                            <div className="flex items-center gap-2 text-gray-900 font-medium">
                                <Cake size={16} className="text-purple-600" />
                                {user.birthday || 'Not set'}
                            </div>
                        </div>
                        <div>
                            <p className="text-gray-600 text-sm mb-1">Gender</p>
                            <p className="text-gray-900 font-medium capitalize">{user.gender}</p>
                        </div>
                    </div>
                </div>
            </div>
        </Section>
    );
};

// ═══════════════════════════════════════════════════════════════════════════════
// MAIN DASHBOARD
// ═══════════════════════════════════════════════════════════════════════════════
const Dashboard = () => {
    const location = useLocation();
    const navigate = useNavigate();
    const [user, setUser] = useState(null);
    const [activeTab, setActiveTab] = useState('home');
    const [employees, setEmployees] = useState([]);

    useEffect(() => {
        if (location.state?.user) {
            setUser(location.state.user);
            localStorage.setItem('sfr_user', JSON.stringify(location.state.user));
        } else {
            const stored = localStorage.getItem('sfr_user');
            if (stored) setUser(JSON.parse(stored));
            else navigate('/login');
        }
    }, []);

    useEffect(() => {
        api.get('/employees').then(r => setEmployees(r.data.employees)).catch(() => { });
    }, []);

    const handleLogout = () => {
        localStorage.removeItem('sfr_user');
        navigate('/login');
    };

    if (!user) return null;

    return (
        <div className="min-h-screen flex bg-[#DDD0C8]">
            <Sidebar active={activeTab} setActive={setActiveTab} user={user} setUser={setUser} onLogout={handleLogout} />

            {/* Main content */}
            <main style={{ marginLeft: 256, flex: 1, padding: '32px 32px 48px', overflowY: 'auto', background: '#DDD0C8' }}>
                <AnimatePresence mode="wait">
                    {activeTab === 'home' && (
                        <HomeSection key="home" user={user} employees={employees} loginMetrics={location.state} />
                    )}
                    {activeTab === 'attendance' && (
                        <AttendanceSection key="attendance" user={user} setUser={setUser} />
                    )}
                    {activeTab === 'leaves' && (
                        <LeavesSection key="leaves" user={user} setUser={setUser} />
                    )}
                    {activeTab === 'office' && (
                        <OfficePlanSection key="office" user={user} employees={employees} />
                    )}
                    {activeTab === 'profile' && (
                        <ProfileSection key="profile" user={user} />
                    )}
                </AnimatePresence>
            </main>
        </div>
    );
};

export default Dashboard;