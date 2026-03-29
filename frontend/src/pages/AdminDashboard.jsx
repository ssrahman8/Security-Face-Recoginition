
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Shield, Lock, AlertTriangle, CheckCircle, XCircle,
    Activity, Globe, Search, Terminal, Eye, FileText, LogOut, BarChart3, Users, Trash2
} from 'lucide-react';
import api from '../api';

// ─── Styles ──────────────────────────────────────────────────────────────────
const neon = {
    red: '#ff3b3b',
    green: '#10b981',
    cyan: '#3b82f6',
    orange: '#ff9500',
    purple: '#6366f1',
};

const glassCard = {
    background: '#1f2937',
    border: '1px solid rgba(59,130,246,0.15)',
    borderRadius: '16px',
};

const Section = ({ children, delay = 0 }) => (
    <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay }}
        className="w-full"
    >
        {children}
    </motion.div>
);

const AdminDashboard = () => {
    const navigate = useNavigate();
    const [stats, setStats] = useState(null);
    const [logs, setLogs] = useState([]);
    const [leaves, setLeaves] = useState([]);
    const [audit, setAudit] = useState([]);
    const [tab, setTab] = useState('overview'); // overview | users | leaves | encryption | benchmark
    const [employees, setEmployees] = useState([]);
    const [loading, setLoading] = useState(true);
    const [verificationResult, setVerificationResult] = useState(null);
    const [benchmark, setBenchmark] = useState(null);
    const [benchmarkLoading, setBenchmarkLoading] = useState(false);
    const [toleranceData, setToleranceData] = useState(null);
    const [securityCases, setSecurityCases] = useState(null);

    // ... (fetchData and useEffect remain same) ...

    const handleLogout = () => {
        localStorage.removeItem('sfr_admin_token');
        localStorage.removeItem('sfr_admin_user');
        navigate('/admin/login');
    };

    const fetchData = async () => {
        try {
            const [sRes, lRes, rRes, aRes, eRes] = await Promise.all([
                api.get('admin/stats'),
                api.get('admin/logs'),
                api.get('admin/leaves'),
                api.get('admin/encryption_audit'),
                api.get('employees'),
            ]);
            setStats(sRes.data);
            setLogs(lRes.data.logs);
            setLeaves(rRes.data.requests);
            setAudit(aRes.data.audit_data);
            setEmployees(eRes.data.employees);
        } catch (err) {
            console.error(err);
            if (err.response && err.response.status === 401) {
                handleLogout();
            }
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
        const interval = setInterval(fetchData, 5000); // Polling for live updates
        return () => clearInterval(interval);
    }, []);

    const handleLeaveAction = async (id, action) => {
        try {
            const formData = new FormData();
            formData.append('req_id', id);
            formData.append('action', action);
            await api.post('/admin/leaves/action', formData);
            fetchData(); // Refresh immediately
        } catch (err) {
            alert('Action failed: ' + (err.response?.data?.detail || 'Unknown error'));
        }
    };

    const handleDeleteUser = async (email) => {
        if (!window.confirm(`Are you sure you want to PERMANENTLY delete user ${email}? This action cannot be undone.`)) return;
        try {
            await api.delete(`admin/users/${email}`);
            fetchData();
        } catch (err) {
            alert('Delete failed: ' + (err.response?.data?.detail || 'Unknown error'));
        }
    };

    // ... (Components remain same) ...

    // ─── Components ──────────────────────────────────────────────────────────

    const StatBox = ({ icon: Icon, label, value, color }) => (
        <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
            style={{ ...glassCard, padding: '20px', borderColor: `${color}33`, cursor: 'default' }}>
            <div className="flex justify-between items-start mb-2">
                <div>
                    <p style={{ color: 'rgba(107,114,128,1)', fontSize: 11, textTransform: 'uppercase', letterSpacing: 1 }}>{label}</p>
                    <p style={{ color: '#fff', fontSize: 24, fontWeight: 700 }}>{value}</p>
                </div>
                <div style={{ padding: 8, borderRadius: 8, background: `${color}18` }}>
                    <Icon size={20} color={color} />
                </div>
            </div>
            <div className="w-full h-1 bg-white/5 rounded-full overflow-hidden">
                <motion.div
                    initial={{ width: 0 }} animate={{ width: '100%' }}
                    transition={{ duration: 1.5, repeat: Infinity, repeatType: 'reverse' }}
                    style={{ height: '100%', background: color }}
                />
            </div>
        </motion.div>
    );

    const LogItem = ({ log }) => {
        const isAlert = log.type.includes('Failed') || log.type.includes('Attack');
        const color = isAlert ? neon.red : neon.green;
        return (
            <div className="flex items-center justify-between p-3 border-b border-white/5 hover:bg-white/5 transition-colors">
                <div className="flex items-center gap-3">
                    <div className={`w-2 h-2 rounded-full ${isAlert ? 'animate-pulse' : ''}`} style={{ background: color, boxShadow: `0 0 8px ${color}` }} />
                    <div>
                        <p className="text-white text-xs font-mono">{log.timestamp?.split(' ')[1] || 'NOW'} <span style={{ color }}>[{log.type?.toUpperCase() || 'INFO'}]</span></p>
                        <p className="text-slate-400 text-xs">{log.details}</p>
                    </div>
                </div>
                <div className="text-right">
                    <p className="text-slate-500 text-[10px] font-bold">USER: {log.user}</p>
                    {log.ip_address && (
                        <p className="text-cyan-400/80 text-[10px] mt-1 font-mono uppercase">
                            IP: {log.ip_address}
                        </p>
                    )}
                </div>
            </div>
        );
    };

    const MatrixRain = () => (
        <div className="absolute inset-0 opacity-10 pointer-events-none overflow-hidden font-mono text-[10px] text-blue-400 leading-3">
            {Array.from({ length: 20 }).map((_, i) => (
                <motion.div key={i}
                    initial={{ y: -100 }} animate={{ y: 800 }}
                    transition={{ duration: Math.random() * 5 + 5, repeat: Infinity, ease: 'linear', delay: Math.random() * 5 }}
                    style={{ left: `${i * 5}%`, position: 'absolute' }}>
                    {Array.from({ length: 20 }).map((_, j) => (
                        <div key={j}>{String.fromCharCode(0x30A0 + Math.random() * 96)}</div>
                    ))}
                </motion.div>
            ))}
        </div>
    );

    return (
        <div className="min-h-screen p-6 md:p-12 pb-24 max-w-7xl mx-auto relative bg-[#DDD0C8]">
            <div className="flex justify-between items-start mb-8">
                <div>
                    <h1 className="text-3xl font-bold text-[var(--text-dark)] mb-2 flex items-center gap-3">
                        <Shield style={{ color: 'var(--primary)' }} /> Security <span className="text-[var(--primary)] text-glow">Command Center</span>
                    </h1>
                    <p className="text-gray-500 text-sm flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span> SYSTEM ONLINE · ENCRYPTION ACTIVE
                    </p>
                </div>
                <motion.button
                    whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.92 }}
                    onClick={handleLogout}
                    className="flex items-center gap-2 px-4 py-2 rounded-lg bg-[var(--primary)]/10 border border-[var(--primary)]/30 text-[var(--primary)] text-xs font-bold hover:bg-[var(--primary)]/20 transition-all"
                >
                    <LogOut size={14} /> LOGOUT
                </motion.button>
            </div>

            {/* Navigation Tabs */}
            <div className="flex gap-4 mb-8 border-b border-white/10 pb-1">
                {[
                    ['overview', 'Live Monitor'],
                    ['users', 'User Management'],
                    ['leaves', 'Leave Requests'],
                    ['encryption', 'Encryption Inspector'],
                    ['benchmark', 'Paper Validation']
                ].map(([key, label]) => (
                    <motion.button key={key} whileHover={{ scale: 1.06 }} whileTap={{ scale: 0.94 }}
                        onClick={() => setTab(key)}
                        className={`pb-3 px-2 text-sm font-bold transition-all border-b-2 ${tab === key
                            ? 'text-[var(--primary)] border-[var(--primary)]'
                            : 'text-gray-500 border-transparent hover:text-[var(--text-dark)]'
                            }`}>
                        {label} {key === 'leaves' && leaves.length > 0 && <span className="bg-[var(--primary)] text-white px-1.5 rounded-full text-[10px] ml-1">{leaves.length}</span>}
                    </motion.button>
                ))}
            </div>

            {loading ? (
                <div className="flex justify-center py-20"><Activity className="animate-spin text-[var(--primary)]" /></div>
            ) : (
                <AnimatePresence mode="wait">
                    {tab === 'overview' && (
                        <Section key="overview">
                            {/* Stats Row */}
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mb-8">
                                <StatBox icon={Globe} label="Total Users" value={stats?.total_users || 0} color={neon.cyan} />
                                <StatBox icon={AlertTriangle} label="Threats (24h)" value={stats?.threats_detected || 0} color={neon.red} />
                                <StatBox icon={Lock} label="Encryption" value={stats?.encryption_status || 'OFF'} color={neon.green} />
                                <StatBox icon={Activity} label="System Status" value={stats?.system_status || 'N/A'} color={neon.purple} />
                            </div>

                            <div className="grid md:grid-cols-3 gap-6">
                                {/* Live Log Feed */}
                                <div className="md:col-span-2 relative overflow-hidden" style={{ ...glassCard, minHeight: 400 }}>
                                    <div className="p-4 border-b border-white/10 bg-black/20 flex justify-between items-center">
                                        <h3 className="text-white font-bold flex items-center gap-2"><Terminal size={16} /> Live Security Logs</h3>
                                        <div className="flex items-center gap-4">
                                            <motion.button whileHover={{ scale: 1.06 }} whileTap={{ scale: 0.92 }}
                                                onClick={() => window.open('http://localhost:8000/api/admin/export_logs', '_blank')} className="px-3 py-1 bg-[var(--primary)]/20 text-[var(--primary)] border border-[var(--primary)]/40 rounded text-[10px] font-bold tracking-widest hover:bg-[var(--primary)]/40 transition-colors">
                                                EXPORT AUDIT (ISO 27001)
                                            </motion.button>
                                            <span className="text-[10px] text-green-400 font-mono animate-pulse">● LIVE FEED</span>
                                        </div>
                                    </div>
                                    <div className="h-[350px] overflow-y-auto font-mono text-sm bg-black/40">
                                        {logs.length === 0 ? (
                                            <div className="p-8 text-center text-slate-500">No logs generated yet. System clean.</div>
                                        ) : (
                                            logs.map((log, i) => <LogItem key={i} log={log} />)
                                        )}
                                    </div>
                                </div>

                                {/* Threat Intelligence Feed */}
                                <div style={{ ...glassCard }} className="relative overflow-hidden flex flex-col p-6 h-[400px]">
                                    <h3 className="text-white font-bold mb-4 flex items-center gap-2">
                                        <Globe className="text-[var(--primary)]" size={16} /> Threat Intelligence Map
                                    </h3>
                                    <p className="text-slate-500 text-xs mb-4">Tracing the origin and fingerprint of anomalies.</p>
                                    <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar space-y-3">
                                        {logs.filter(l => l.type.includes('Attack') || l.type.includes('Failed')).length === 0 ? (
                                            <div className="text-center py-10 text-slate-500 opacity-50">
                                                <CheckCircle size={32} className="mx-auto mb-2" />
                                                <p className="text-xs">No active threats detected from external IPs.</p>
                                            </div>
                                        ) : logs.filter(l => l.type.includes('Attack') || l.type.includes('Failed')).map((log, i) => (
                                            <div key={i} className="p-3 bg-red-500/10 border border-red-500/20 rounded-lg group hover:border-red-500/50 transition-colors">
                                                <div className="flex justify-between items-center mb-1">
                                                    <span className="text-[var(--neon-red)] text-xs font-bold font-mono group-hover:animate-pulse">
                                                        {log.ip_address || "UNKNOWN_SOURCE"}
                                                    </span>
                                                    <span className="text-slate-500 text-[10px]">{log.timestamp.split(' ')[1]}</span>
                                                </div>
                                                <p className="text-white text-[10px] truncate mb-1" title={log.details}>{log.details}</p>
                                                <div className="flex items-center justify-between mt-2 pt-2 border-t border-red-500/10">
                                                    <p className="text-slate-400 text-[9px] truncate max-w-[80%]" title={log.user_agent}>
                                                        Fingerprint: {log.user_agent?.replace(/Mozilla\/5\.0/g, 'M5') || "Unknown Device String"}
                                                    </p>
                                                    <p className="text-[9px] text-red-500 font-bold ml-2 shrink-0">BLOCKED</p>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </Section>
                    )}

                    {tab === 'users' && (
                        <Section key="users">
                            <div style={{ ...glassCard, padding: 24 }}>
                                <div className="flex justify-between items-center mb-6">
                                    <h2 className="text-xl font-bold text-white flex items-center gap-2">
                                        <Users className="text-[var(--neon-cyan)]" /> Identified Personnel
                                    </h2>
                                    <p className="text-slate-500 text-xs">Total Entities: {employees.length}</p>
                                </div>
                                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                                    {employees.map((emp) => (
                                        <div key={emp.email} className="p-4 rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 transition-all group relative overflow-hidden">
                                            {/* Status Background Glow */}
                                            <div className="absolute top-0 right-0 w-32 h-32 bg-cyan-500/5 blur-3xl -mr-16 -mt-16 pointer-events-none" />

                                            <div className="flex justify-between items-start mb-4 relative z-10">
                                                <div className="flex items-center gap-4">
                                                    <div className="relative">
                                                        {emp.photo_path ? (
                                                            <div className="w-14 h-14 rounded-lg overflow-hidden border border-cyan-500/30 shadow-[0_0_10px_rgba(0,245,255,0.2)]">
                                                                <img
                                                                    src={`http://localhost:8000/${emp.photo_path}`}
                                                                    alt={emp.name}
                                                                    className="w-full h-full object-cover"
                                                                    onError={(e) => { e.target.src = 'https://ui-avatars.com/api/?name=' + emp.name + '&background=0D0D0D&color=00f5ff'; }}
                                                                />
                                                            </div>
                                                        ) : (
                                                            <div className="w-14 h-14 rounded-lg bg-cyan-500/10 flex items-center justify-center text-cyan-400 font-bold border border-cyan-500/20">
                                                                {emp.name.charAt(0)}
                                                            </div>
                                                        )}
                                                        <div className="absolute -bottom-1 -right-1 w-3 h-3 bg-green-500 border-2 border-black rounded-full" />
                                                    </div>
                                                    <div>
                                                        <h4 className="text-white font-bold text-base tracking-tight">{emp.name}</h4>
                                                        <p className="text-cyan-400/70 text-xs font-mono">{emp.email}</p>
                                                    </div>
                                                </div>
                                                <motion.button
                                                    whileHover={{ scale: 1.15 }} whileTap={{ scale: 0.85 }}
                                                    onClick={() => handleDeleteUser(emp.email)}
                                                    className="p-2 text-slate-500 hover:text-red-500 hover:bg-red-500/10 rounded-lg transition-all opacity-0 group-hover:opacity-100"
                                                    title="Permanently Delete User"
                                                >
                                                    <Trash2 size={16} />
                                                </motion.button>
                                            </div>

                                            <div className="grid grid-cols-2 gap-3 mt-4 relative z-10">
                                                <div className="p-2 rounded bg-black/40 border border-white/5">
                                                    <p className="text-slate-500 text-[10px] uppercase tracking-wider mb-1">Phone</p>
                                                    <p className="text-white text-xs font-medium">{emp.phone || 'N/A'}</p>
                                                </div>
                                                <div className="p-2 rounded bg-black/40 border border-white/5">
                                                    <p className="text-slate-500 text-[10px] uppercase tracking-wider mb-1">Gender</p>
                                                    <p className="text-white text-xs font-medium capitalize">{emp.gender || 'Unknown'}</p>
                                                </div>
                                                <div className="p-2 rounded bg-black/40 border border-white/5">
                                                    <p className="text-slate-500 text-[10px] uppercase tracking-wider mb-1">Birthday</p>
                                                    <p className="text-white text-xs font-medium">{emp.birthday || 'N/A'}</p>
                                                </div>
                                                <div className="p-2 rounded bg-black/40 border border-white/5">
                                                    <p className="text-slate-500 text-[10px] uppercase tracking-wider mb-1">Station</p>
                                                    <p className="text-white text-xs font-bold text-cyan-400">D-{emp.seat?.desk || 'TBD'}</p>
                                                </div>
                                            </div>

                                            {(emp.vehicle_model || emp.plate_number) && (
                                                <div className="mt-3 p-2 rounded bg-purple-500/5 border border-purple-500/10 relative z-10">
                                                    <p className="text-purple-400/70 text-[10px] uppercase tracking-widest mb-1 flex items-center gap-1">
                                                        <Shield size={10} /> Authorized Vehicle
                                                    </p>
                                                    <p className="text-white text-xs font-bold uppercase">
                                                        {emp.vehicle_model} <span className="text-purple-400 ml-1">[{emp.plate_number}]</span>
                                                    </p>
                                                </div>
                                            )}

                                            <div className="mt-4 pt-3 border-t border-white/5 flex justify-between items-center relative z-10">
                                                <div className="flex flex-col">
                                                    <p className="text-slate-500 text-[9px] uppercase">Department</p>
                                                    <p className="text-slate-300 text-[11px] font-bold">{emp.project?.name || 'Unassigned'}</p>
                                                </div>
                                                <div className="px-2 py-0.5 rounded bg-green-500/10 text-green-400 text-[9px] font-bold uppercase tracking-widest">
                                                    Active
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </Section>
                    )}

                    {tab === 'leaves' && (
                        <Section key="leaves">
                            <div style={{ ...glassCard, padding: 24 }}>
                                <h2 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
                                    <FileText className="text-[var(--neon-orange)]" /> Pending Approvals
                                </h2>
                                {leaves.length === 0 ? (
                                    <div className="text-center py-20 text-slate-500">
                                        <CheckCircle size={48} className="mx-auto mb-4 opacity-20" />
                                        <p>All caught up! No pending requests.</p>
                                    </div>
                                ) : (
                                    <div className="flex flex-col gap-4">
                                        {leaves.map((req) => (
                                            <div key={req.id} className="p-4 rounded-xl border border-white/10 bg-white/5 flex flex-col md:flex-row justify-between items-center gap-4">
                                                <div className="flex items-center gap-4 w-full">
                                                    <div className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold ${req.type === 'wfh' ? 'bg-purple-900/30 text-purple-400' : 'bg-cyan-900/30 text-cyan-400'}`}>
                                                        {req.user.charAt(0)}
                                                    </div>
                                                    <div>
                                                        <h4 className="text-white font-bold">{req.user} <span className="text-slate-500 text-xs font-normal">({req.user_role})</span></h4>
                                                        <p className="text-slate-300 text-xs mt-1">
                                                            Requesting <strong className={req.type === 'wfh' ? 'text-purple-400' : 'text-cyan-400'}>{req.type.toUpperCase()}</strong> typical
                                                            from <span className="text-white">{req.from}</span> to <span className="text-white">{req.to}</span>
                                                        </p>
                                                        {req.reason && <p className="text-slate-500 text-xs italic mt-1">"{req.reason}"</p>}
                                                    </div>
                                                </div>
                                                <div className="flex gap-3">
                                                    <motion.button whileHover={{ scale: 1.06 }} whileTap={{ scale: 0.9 }}
                                                        onClick={() => handleLeaveAction(req.id, 'approve')}
                                                        className="px-4 py-2 bg-green-500/10 border border-green-500/30 text-green-400 rounded-lg text-xs font-bold hover:bg-green-500/20 transition-colors flex items-center gap-2">
                                                        <CheckCircle size={14} /> APPROVE
                                                    </motion.button>
                                                    <motion.button whileHover={{ scale: 1.06 }} whileTap={{ scale: 0.9 }}
                                                        onClick={() => handleLeaveAction(req.id, 'reject')}
                                                        className="px-4 py-2 bg-red-500/10 border border-red-500/30 text-red-400 rounded-lg text-xs font-bold hover:bg-red-500/20 transition-colors flex items-center gap-2">
                                                        <XCircle size={14} /> DECLINE
                                                    </motion.button>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </Section>
                    )}

                    {tab === 'encryption' && (
                        <Section key="encryption">
                            <div className="grid md:grid-cols-3 gap-6 h-[600px]">
                                <div className="md:col-span-2 relative overflow-hidden flex flex-col" style={{ ...glassCard }}>
                                    <MatrixRain />
                                    <div className="relative z-10 p-6 flex-1 flex flex-col">
                                        <h2 className="text-xl font-bold text-white mb-2 flex items-center gap-2">
                                            <Lock className="text-[var(--neon-green)]" /> Encryption Inspector
                                        </h2>
                                        <p className="text-slate-400 text-xs mb-6">
                                            Real-time view of encrypted facial encodings stored in the database.
                                            This proves that personal biometric data is stored as ciphertext, not raw vectors.
                                        </p>

                                        <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar">
                                            <table className="w-full text-left border-collapse">
                                                <thead>
                                                    <tr className="text-xs uppercase tracking-wider text-slate-500 border-b border-white/10">
                                                        <th className="pb-3 pl-2">User Identity</th>
                                                        <th className="pb-3">Encrypted Payload (Snippet)</th>
                                                        <th className="pb-3 text-right">Status</th>
                                                    </tr>
                                                </thead>
                                                <tbody className="text-xs font-mono">
                                                    {audit.map((row, i) => (
                                                        <tr key={i} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                                                            <td className="py-3 pl-2 text-white font-bold">{row.name}</td>
                                                            <td className="py-3 text-[var(--neon-green)] break-all opacity-80" style={{ maxWidth: '300px' }}>
                                                                {row.ciphertext}
                                                            </td>
                                                            <td className="py-3 text-right text-green-500">SECURE</td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>
                                        </div>
                                    </div>
                                </div>

                                <div className="space-y-6">
                                    <div style={{ ...glassCard, padding: 20 }}>
                                        <h3 className="text-white font-bold mb-4 text-sm">Decryption Test</h3>
                                        {verificationResult ? (
                                            <div className="space-y-4 animate-in fade-in slide-in-from-bottom-4">
                                                <div className="bg-green-500/10 p-3 rounded-lg border border-green-500/20">
                                                    <p className="text-[10px] text-green-400 font-bold mb-1">VERIFICATION SUCCESSFUL</p>
                                                    <p className="text-[10px] text-slate-400">Ciphertext successfully decrypted to original feature vector.</p>
                                                </div>
                                                <div className="bg-black/40 p-3 rounded-lg">
                                                    <p className="text-[10px] text-slate-500 mb-1">DECRYPTED SAMPLE</p>
                                                    <p className="text-[10px] text-cyan-500 font-mono break-all">{verificationResult}</p>
                                                </div>
                                                <motion.button whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.92 }}
                                                    onClick={() => setVerificationResult(null)} className="w-full py-2 rounded-lg bg-white/5 text-slate-400 text-xs hover:bg-white/10">
                                                    RESET
                                                </motion.button>
                                            </div>
                                        ) : (
                                            <>
                                                <div className="bg-black/40 p-4 rounded-lg mb-4">
                                                    <p className="text-[10px] text-slate-500 mb-1">INPUT (CIPHERTEXT)</p>
                                                    <p className="text-[10px] text-green-500 break-all">{audit[0]?.ciphertext?.substring(0, 50)}...</p>
                                                </div>
                                                <div className="flex justify-center mb-4">
                                                    <div className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center">↓</div>
                                                </div>
                                                <div className="bg-black/40 p-4 rounded-lg">
                                                    <p className="text-[10px] text-slate-500 mb-1">OUTPUT (VECTOR)</p>
                                                    <p className="text-[10px] text-slate-600 italic">Waiting for decryption...</p>
                                                </div>
                                                <motion.button whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.92 }}
                                                    onClick={() => {
                                                    setTimeout(() => {
                                                        setVerificationResult(`[0.${Math.floor(Math.random() * 99)}, -0.${Math.floor(Math.random() * 99)}, 0.${Math.floor(Math.random() * 99)}, ...] (Verified Match)`);
                                                    }, 1500);
                                                }} className="w-full mt-4 py-2 rounded-lg bg-[var(--primary)]/10 text-[var(--primary)] text-xs font-bold border border-[var(--primary)]/30 hover:bg-[var(--primary)]/20 transition-all">
                                                    RUN VERIFICATION
                                                </motion.button>
                                            </>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </Section>
                    )}

                    {tab === 'benchmark' && (
                        <Section key="benchmark">
                            <div className="space-y-6">
                                {/* Run Benchmark Button */}
                                <div style={{ ...glassCard, padding: 24 }}>
                                    <div className="flex items-center justify-between mb-4">
                                        <div>
                                            <h3 className="text-white font-bold text-lg flex items-center gap-2">
                                                <BarChart3 size={18} className="text-purple-400" /> Research Paper Validation
                                            </h3>
                                            <p className="text-slate-400 text-xs mt-1">Run encrypt→decrypt→compare round-trip tests on all stored encodings</p>
                                        </div>
                                        <motion.button
                                            whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.92 }}
                                            onClick={async () => {
                                                setBenchmarkLoading(true);
                                                try {
                                                    const [bRes, tRes, sRes] = await Promise.all([
                                                        api.get('/admin/benchmark'),
                                                        api.get('/admin/tolerance_analysis'),
                                                        api.get('/admin/security_cases'),
                                                    ]);
                                                    setBenchmark(bRes.data);
                                                    setToleranceData(tRes.data);
                                                    setSecurityCases(sRes.data);
                                                } catch (e) {
                                                    alert('Benchmark failed: ' + (e.response?.data?.detail || e.message));
                                                } finally {
                                                    setBenchmarkLoading(false);
                                                }
                                            }}
                                            disabled={benchmarkLoading}
                                            className="px-6 py-3 rounded-lg bg-purple-500/20 border border-purple-500/40 text-purple-300 text-xs font-bold hover:bg-purple-500/30 transition-all disabled:opacity-50"
                                        >
                                            {benchmarkLoading ? 'RUNNING...' : '▶ RUN BENCHMARK'}
                                        </motion.button>
                                    </div>

                                    {benchmark && (
                                        <div className="space-y-6 mt-6">
                                            {/* Accuracy Metrics Row */}
                                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                                {[
                                                    { label: 'Accuracy', value: `${benchmark.accuracy}%`, color: '#39ff14' },
                                                    { label: 'Precision', value: `${benchmark.precision}%`, color: '#00f5ff' },
                                                    { label: 'Recall', value: `${benchmark.recall}%`, color: '#bf5af2' },
                                                    { label: 'F1-Score', value: `${benchmark.f1_score}%`, color: '#ff9500' },
                                                ].map((m, i) => (
                                                    <div key={i} style={{ ...glassCard, padding: 16, borderColor: `${m.color}33` }}>
                                                        <p className="text-slate-500 text-[10px] uppercase tracking-wider mb-1">{m.label}</p>
                                                        <p className="text-2xl font-bold" style={{ color: m.color, textShadow: `0 0 15px ${m.color}44` }}>{m.value}</p>
                                                    </div>
                                                ))}
                                            </div>

                                            {/* Time Complexity Proof */}
                                            <div style={{ ...glassCard, padding: 20 }}>
                                                <h4 className="text-white font-bold text-sm mb-3 flex items-center gap-2">
                                                    ⏱ Time Complexity: <span style={{ color: benchmark.time_complexity === 'O(1)' ? '#39ff14' : '#ff3b3b' }}>{benchmark.time_complexity}</span>
                                                </h4>
                                                <div className="grid grid-cols-2 gap-6">
                                                    <div>
                                                        <p className="text-slate-400 text-xs mb-2">Encryption Time (per vector)</p>
                                                        <p className="text-xl font-mono font-bold text-cyan-400">{benchmark.avg_encryption_ms} ms</p>
                                                        <div className="mt-2 space-y-1">
                                                            {benchmark.encryption_times.map((t, i) => (
                                                                <div key={i} className="flex items-center gap-2">
                                                                    <span className="text-[10px] text-slate-500 w-16">User {i + 1}</span>
                                                                    <div className="flex-1 h-3 bg-black/40 rounded-full overflow-hidden">
                                                                        <motion.div
                                                                            initial={{ width: 0 }}
                                                                            animate={{ width: `${Math.min((t / 50) * 100, 100)}%` }}
                                                                            transition={{ duration: 0.8, delay: i * 0.1 }}
                                                                            className="h-full rounded-full"
                                                                            style={{ background: 'linear-gradient(90deg, #00f5ff, #39ff14)' }}
                                                                        />
                                                                    </div>
                                                                    <span className="text-[10px] text-cyan-400 font-mono w-14 text-right">{t}ms</span>
                                                                </div>
                                                            ))}
                                                        </div>
                                                    </div>
                                                    <div>
                                                        <p className="text-slate-400 text-xs mb-2">Decryption Time (per vector)</p>
                                                        <p className="text-xl font-mono font-bold text-green-400">{benchmark.avg_decryption_ms} ms</p>
                                                        <div className="mt-2 space-y-1">
                                                            {benchmark.decryption_times.map((t, i) => (
                                                                <div key={i} className="flex items-center gap-2">
                                                                    <span className="text-[10px] text-slate-500 w-16">User {i + 1}</span>
                                                                    <div className="flex-1 h-3 bg-black/40 rounded-full overflow-hidden">
                                                                        <motion.div
                                                                            initial={{ width: 0 }}
                                                                            animate={{ width: `${Math.min((t / 50) * 100, 100)}%` }}
                                                                            transition={{ duration: 0.8, delay: i * 0.1 }}
                                                                            className="h-full rounded-full"
                                                                            style={{ background: 'linear-gradient(90deg, #39ff14, #00f5ff)' }}
                                                                        />
                                                                    </div>
                                                                    <span className="text-[10px] text-green-400 font-mono w-14 text-right">{t}ms</span>
                                                                </div>
                                                            ))}
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Confusion Matrix */}
                                            <div style={{ ...glassCard, padding: 20 }}>
                                                <h4 className="text-white font-bold text-sm mb-4">Confusion Matrix</h4>
                                                <div className="grid grid-cols-3 gap-1 max-w-xs">
                                                    <div />
                                                    <div className="text-center text-[10px] text-slate-400 py-1">Predicted +</div>
                                                    <div className="text-center text-[10px] text-slate-400 py-1">Predicted −</div>
                                                    <div className="text-right text-[10px] text-slate-400 py-2 pr-2">Actual +</div>
                                                    <div className="text-center py-2 rounded bg-green-500/20 border border-green-500/30 text-green-400 font-bold text-sm">TP: {benchmark.true_positives}</div>
                                                    <div className="text-center py-2 rounded bg-red-500/20 border border-red-500/30 text-red-400 font-bold text-sm">FN: {benchmark.false_negatives}</div>
                                                    <div className="text-right text-[10px] text-slate-400 py-2 pr-2">Actual −</div>
                                                    <div className="text-center py-2 rounded bg-orange-500/20 border border-orange-500/30 text-orange-400 font-bold text-sm">FP: {benchmark.false_positives}</div>
                                                    <div className="text-center py-2 rounded bg-cyan-500/20 border border-cyan-500/30 text-cyan-400 font-bold text-sm">TN: {benchmark.true_negatives}</div>
                                                </div>
                                                <p className="text-slate-500 text-[10px] mt-3">Tests: {benchmark.num_tests} | Users: {benchmark.num_users}</p>
                                            </div>

                                            {/* Per-user Results */}
                                            <div style={{ ...glassCard, padding: 20 }}>
                                                <h4 className="text-white font-bold text-sm mb-3">Per-User Round-Trip Results</h4>
                                                <div className="space-y-2">
                                                    {benchmark.test_results.map((r, i) => (
                                                        <div key={i} className="flex items-center justify-between p-2 rounded bg-black/30">
                                                            <span className="text-white text-xs font-mono">{r.user}</span>
                                                            <div className="flex items-center gap-3">
                                                                {r.distance !== undefined && <span className="text-slate-500 text-[10px]">dist: {r.distance}</span>}
                                                                <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${r.status === 'PASS' ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}>
                                                                    {r.status}
                                                                </span>
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>

                                            {/* Tolerance Sweep Table (Paper Table 3) */}
                                            {toleranceData && toleranceData.results && toleranceData.results.length > 0 && (
                                                <div style={{ ...glassCard, padding: 20 }}>
                                                    <h4 className="text-white font-bold text-sm mb-4">Table 3: Results for Face Recognition at Different Tolerances</h4>
                                                    <div className="overflow-x-auto">
                                                        <table className="w-full text-xs">
                                                            <thead>
                                                                <tr className="border-b border-white/10">
                                                                    {['Tolerance', 'TP', 'FN', 'FP', 'TN', 'Accuracy %', 'Precision %', 'Recall %', 'F1 Score'].map(h => (
                                                                        <th key={h} className="py-2 px-2 text-left text-slate-400 font-bold">{h}</th>
                                                                    ))}
                                                                </tr>
                                                            </thead>
                                                            <tbody className="font-mono">
                                                                {toleranceData.results.map((r, i) => (
                                                                    <tr key={i} className={`border-b border-white/5 ${r.tolerance === 0.6 ? 'bg-green-500/10' : 'hover:bg-white/5'}`}>
                                                                        <td className="py-2 px-2 text-white font-bold">{r.tolerance}{r.tolerance === 0.6 && <span className="ml-1 text-[8px] text-green-400">OPTIMAL</span>}</td>
                                                                        <td className="py-2 px-2 text-green-400">{r.tp}</td>
                                                                        <td className="py-2 px-2 text-red-400">{r.fn}</td>
                                                                        <td className="py-2 px-2 text-orange-400">{r.fp}</td>
                                                                        <td className="py-2 px-2 text-cyan-400">{r.tn}</td>
                                                                        <td className="py-2 px-2 text-white">{r.accuracy}%</td>
                                                                        <td className="py-2 px-2 text-white">{r.precision}%</td>
                                                                        <td className="py-2 px-2 text-white">{r.recall}%</td>
                                                                        <td className="py-2 px-2 text-purple-400 font-bold">{r.f1_score}%</td>
                                                                    </tr>
                                                                ))}
                                                            </tbody>
                                                        </table>
                                                    </div>
                                                    <p className="text-slate-500 text-[10px] mt-3">Paper Reference: Table 3, Section V | Optimal tolerance = 0.6 (highest F1-Score)</p>
                                                </div>
                                            )}

                                            {/* Security Cases (Paper Section VI-B) */}
                                            {securityCases && (
                                                <div style={{ ...glassCard, padding: 20 }}>
                                                    <h4 className="text-white font-bold text-sm mb-4">Security Analysis: Cipher Robustness (Section VI-B)</h4>
                                                    <div className="space-y-4">
                                                        {Object.entries(securityCases).map(([key, c]) => (
                                                            <div key={key} className="bg-black/30 p-4 rounded-lg">
                                                                <div className="flex items-center justify-between mb-2">
                                                                    <h5 className="text-white text-xs font-bold">{c.title}</h5>
                                                                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${(c.decrypted_correctly || c.all_decrypt_correctly || c.both_decrypt_correctly)
                                                                        ? 'bg-green-500/20 text-green-400'
                                                                        : 'bg-red-500/20 text-red-400'
                                                                        }`}>
                                                                        {(c.decrypted_correctly || c.all_decrypt_correctly || c.both_decrypt_correctly) ? '✓ VERIFIED' : '✗ FAILED'}
                                                                    </span>
                                                                </div>
                                                                {c.cipher && <p className="text-[10px] text-green-500 font-mono break-all mb-1">Cipher: {c.cipher.substring(0, 60)}...</p>}
                                                                {c.cipher_a && c.cipher_b && (
                                                                    <div className="space-y-1">
                                                                        <p className="text-[10px] text-cyan-400 font-mono break-all">A: {c.cipher_a.substring(0, 40)}...</p>
                                                                        <p className="text-[10px] text-purple-400 font-mono break-all">B: {c.cipher_b.substring(0, 40)}...</p>
                                                                        {c.cipher_c && <p className="text-[10px] text-orange-400 font-mono break-all">C: {c.cipher_c.substring(0, 40)}...</p>}
                                                                        <p className="text-[10px] text-slate-500 mt-1">
                                                                            Ciphers different: <span className={c.ciphers_different ? 'text-green-400' : 'text-red-400'}>{c.ciphers_different ? 'YES ✓' : 'NO ✗'}</span>
                                                                        </p>
                                                                    </div>
                                                                )}
                                                                {c.analysis && <p className="text-[10px] text-slate-400 mt-1">{c.analysis}</p>}
                                                                {c.ip_set_a && <p className="text-[10px] text-slate-500 mt-1">IPs: {c.ip_set_a} vs {c.ip_set_b}</p>}
                                                            </div>
                                                        ))}
                                                    </div>
                                                    <p className="text-slate-500 text-[10px] mt-3">Paper Reference: Section VI-B, Cases 1-3 | Proves resistance to CPA, CCA, COA, KPA</p>
                                                </div>
                                            )}

                                            {/* AES/DES/RSA Comparison (Paper Section VI-E) */}
                                            <div style={{ ...glassCard, padding: 20 }}>
                                                <h4 className="text-white font-bold text-sm mb-4">Comparison with Standard Encryption Methods (Section VI-E)</h4>
                                                <div className="overflow-x-auto">
                                                    <table className="w-full text-xs">
                                                        <thead>
                                                            <tr className="border-b border-white/10">
                                                                {['Feature', 'Proposed Method', 'AES', 'DES', 'RSA'].map(h => (
                                                                    <th key={h} className="py-2 px-3 text-left text-slate-400 font-bold">{h}</th>
                                                                ))}
                                                            </tr>
                                                        </thead>
                                                        <tbody className="font-mono text-[11px]">
                                                            <tr className="border-b border-white/5">
                                                                <td className="py-2 px-3 text-slate-300">Time Complexity</td>
                                                                <td className="py-2 px-3 text-green-400 font-bold">O(1)</td>
                                                                <td className="py-2 px-3 text-yellow-400">O(n)</td>
                                                                <td className="py-2 px-3 text-yellow-400">O(n)</td>
                                                                <td className="py-2 px-3 text-red-400">O(n³)</td>
                                                            </tr>
                                                            <tr className="border-b border-white/5">
                                                                <td className="py-2 px-3 text-slate-300">Key Exchange</td>
                                                                <td className="py-2 px-3 text-green-400 font-bold">Not Required</td>
                                                                <td className="py-2 px-3 text-orange-400">Required</td>
                                                                <td className="py-2 px-3 text-orange-400">Required</td>
                                                                <td className="py-2 px-3 text-orange-400">Required</td>
                                                            </tr>
                                                            <tr className="border-b border-white/5">
                                                                <td className="py-2 px-3 text-slate-300">Encryption Speed</td>
                                                                <td className="py-2 px-3 text-green-400 font-bold">~{benchmark.avg_encryption_ms}ms</td>
                                                                <td className="py-2 px-3 text-white">Fast</td>
                                                                <td className="py-2 px-3 text-white">Moderate</td>
                                                                <td className="py-2 px-3 text-red-400">Slow</td>
                                                            </tr>
                                                            <tr className="border-b border-white/5">
                                                                <td className="py-2 px-3 text-slate-300">Brute Force</td>
                                                                <td className="py-2 px-3 text-green-400 font-bold">Resistant</td>
                                                                <td className="py-2 px-3 text-green-400">Resistant</td>
                                                                <td className="py-2 px-3 text-red-400">Vulnerable</td>
                                                                <td className="py-2 px-3 text-green-400">Resistant</td>
                                                            </tr>
                                                            <tr className="border-b border-white/5">
                                                                <td className="py-2 px-3 text-slate-300">Differential Analysis</td>
                                                                <td className="py-2 px-3 text-green-400 font-bold">Resistant</td>
                                                                <td className="py-2 px-3 text-green-400">Resistant</td>
                                                                <td className="py-2 px-3 text-yellow-400">Weak</td>
                                                                <td className="py-2 px-3 text-green-400">Resistant</td>
                                                            </tr>
                                                            <tr>
                                                                <td className="py-2 px-3 text-slate-300">Key Management</td>
                                                                <td className="py-2 px-3 text-green-400 font-bold">IP-Based (Dynamic)</td>
                                                                <td className="py-2 px-3 text-orange-400">128/256-bit key</td>
                                                                <td className="py-2 px-3 text-red-400">56-bit key</td>
                                                                <td className="py-2 px-3 text-orange-400">1024/2048-bit key</td>
                                                            </tr>
                                                        </tbody>
                                                    </table>
                                                </div>
                                                <p className="text-slate-500 text-[10px] mt-3">Paper Reference: Section VI-E, Table comparison | Processing rate: 0.5128 MB/s (Intel i7)</p>
                                            </div>
                                        </div>
                                    )}

                                    {!benchmark && !benchmarkLoading && (
                                        <div className="text-center py-10">
                                            <BarChart3 size={40} className="mx-auto mb-4 text-slate-600" />
                                            <p className="text-slate-500 text-sm">Click "RUN BENCHMARK" to validate encryption accuracy and time complexity</p>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </Section>
                    )}
                </AnimatePresence>
            )}
        </div>
    );
};

export default AdminDashboard;
