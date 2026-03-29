
import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    User, Mail, Lock, Phone, Briefcase, Building2,
    MapPin, Cake, ChevronRight, ShieldCheck, Monitor, Eye, EyeOff
} from 'lucide-react';
import WebcamCapture from '../components/WebcamCapture';
import api from '../api';
import { useNavigate, Link } from 'react-router-dom';

// professional color scheme via CSS variables
const theme = {
    primary: 'var(--primary)',
    primaryLight: 'var(--primary-light)',
    accent: 'var(--accent)',
    accentLight: 'var(--accent-light)',
};

const departments = [
    'Engineering', 'Product', 'Design', 'DevOps', 'Marketing', 'HR', 'Finance', 'Sales',
];

const projectOptions = [
    'SecureFace Portal', 'Dhwani App', 'E-Commerce Platform', 'CRM System',
    'Data Analytics', 'Cloud Migration', 'Mobile App', 'AI/ML Pipeline'
];

const roleOptions = [
    'Software Engineer', 'Senior Engineer', 'Tech Lead', 'Product Manager',
    'UI/UX Designer', 'DevOps Engineer', 'Data Scientist', 'QA Engineer', 'Intern'
];

const zones = ['Engineering', 'Frontend', 'Backend', 'DevOps', 'General'];

// ── Styled input helper ──────────────────────────────────────────────────────
const inputStyle = {
    width: '100%', padding: '11px 14px 11px 40px', borderRadius: 10, fontSize: 13,
    background: '#374151', /* gray-700 for dark panel */
    border: '1px solid #4b5563', /* gray-600 */
    color: '#fff', /* full white for typing */
    caretColor: '#fff',
    outline: 'none', colorScheme: 'dark', fontFamily: 'inherit'
};
const selectStyle = {
    ...inputStyle, paddingLeft: 14, cursor: 'pointer', appearance: 'none', color: '#fff', background: '#374151'
};
const labelStyle = {
    color: '#fff', fontSize: 11, fontWeight: 700,
    letterSpacing: 0.5, display: 'block', marginBottom: 6, textTransform: 'uppercase'
};

const Field = ({ icon: Icon, label, children }) => (
    <div>
        <label style={labelStyle}>{label}</label>
        <div style={{ position: 'relative' }}>
            {Icon && <Icon size={16} style={{
                position: 'absolute', left: 12, top: '50%',
                transform: 'translateY(-50%)', color: 'rgba(255,255,255,0.6)', pointerEvents: 'none'
            }} />}
            {children}
        </div>
    </div>
);

// ── Step indicator ─────────────────────────────────────────────────────────
const steps = ['Personal', 'Work Details', 'Face Scan'];

const StepBar = ({ current }) => (
    <div style={{ display: 'flex', alignItems: 'center', gap: 0, marginBottom: 28 }}>
        {steps.map((label, i) => {
            const done = i < current;
            const active = i === current;
            return (
                <React.Fragment key={i}>
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', flex: 1 }}>
                        <div style={{
                            width: 30, height: 30, borderRadius: '50%', display: 'flex',
                            alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 700,
                            background: done ? theme.accent : active ? 'rgba(59,130,246,0.15)' : 'rgba(255,255,255,0.05)',
                            border: `2px solid ${done ? theme.accent : active ? theme.primaryLight : 'rgba(255,255,255,0.1)'}`,
                            color: done ? '#000' : active ? theme.primaryLight : 'rgba(255,255,255,0.3)',
                            boxShadow: active ? `0 0 14px ${theme.primaryLight}66` : done ? `0 0 10px ${theme.accent}44` : 'none',
                            transition: 'all 0.3s',
                        }}>
                            {done ? '✓' : i + 1}
                        </div>
                        <p style={{
                            fontSize: 10, marginTop: 4, fontWeight: active ? 700 : 400,
                            color: active ? theme.primaryLight : done ? theme.accent : 'rgba(255,255,255,0.25)'
                        }}>
                            {label}
                        </p>
                    </div>
                    {i < steps.length - 1 && (
                        <div style={{
                            flex: 2, height: 2, background: done ? theme.accent : 'rgba(255,255,255,0.07)',
                            marginBottom: 16, transition: 'background 0.4s'
                        }} />
                    )}
                </React.Fragment>
            );
        })}
    </div>
);


// ════════════════════════════════════════════════════════════════════════════
const Register = () => {
    const navigate = useNavigate();
    const [step, setStep] = useState(0);
    const [imageBlob, setImageBlob] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [securityError, setSecurityError] = useState(''); // For inline camera panel error
    const [captured, setCaptured] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);

    const [form, setForm] = useState({
        // Personal
        name: '',
        email: '',
        password: '',
        confirm_password: '',
        phone: '',
        gender: 'male',
        birthday: '',
        // Work details
        department: 'Engineering',
        project_name: 'SecureFace Portal',
        role: 'Software Engineer',
        floor: '1',
        desk: '',
        zone: 'Engineering',
    });

    const ch = (e) => setForm({ ...form, [e.target.name]: e.target.value });

    const handleCapture = (blob) => {
        setImageBlob(blob);
        setCaptured(true);
    };

    const handleSubmit = async () => {
        if (!imageBlob) { setError('Please capture your face scan.'); return; }
        setError(''); setSecurityError(''); setLoading(true);
        try {
            const data = new FormData();
            data.append('name', form.name);
            data.append('email', form.email);
            data.append('password', form.password);
            data.append('phone', form.phone);
            data.append('gender', form.gender);
            data.append('birthday', form.birthday);
            data.append('vehicle_model', '');
            data.append('plate_number', '');
            data.append('image', imageBlob, 'face.jpg');

            const response = await api.post('/register', data);
            // Redirect to login so the user goes through the full 2FA flow
            navigate('/login', { state: { registered: true, name: form.name } });
        } catch (err) {
            const detail = err.response?.data?.detail || 'Registration failed. Please try again.';
            if (detail.startsWith('SECURITY')) {
                setSecurityError(detail);
                // Stay on face scan step so user can retake
            } else {
                setError(detail);
                setStep(0);
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center p-6 relative overflow-hidden">

            <motion.div
                initial={{ opacity: 0, y: 20, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ type: 'spring', stiffness: 120, damping: 20 }}
                className="w-full max-w-5xl rounded-3xl overflow-hidden shadow-[0_0_50px_rgba(0,0,0,0.5)] grid md:grid-cols-5 relative z-10 bg-white"
            >
                {/* ── Left glow panel ─────────────────────────────── */}
                <div className="col-span-2 p-8 md:p-12 bg-gradient-to-br from-[var(--primary)]/20 to-[var(--primary-light)]/20 border-r border-[var(--glass-border)] flex flex-col items-center justify-center text-center relative overflow-hidden">
                    <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-10 pointer-events-none"></div>

                    <div className="w-20 h-20 rounded-2xl bg-[var(--primary-light)]/10 border border-[var(--primary-light)]/30 flex items-center justify-center mb-6 shadow-[0_0_20px_var(--primary-light)_33] animate-pulse-glow">
                        <ShieldCheck size={40} style={{ color: 'var(--primary)' }} />
                    </div>

                    <h2 className="text-3xl font-bold text-[var(--text-dark)] mb-2 md:text-4xl tracking-tight">Employee <br /><span className="text-[var(--primary)] text-glow">Registration</span></h2>

                    <p className="text-gray-700 text-sm mt-4 leading-relaxed max-w-xs">
                        Create your secure HR portal account. Your face data is encrypted and used only for authentication.
                    </p>

                    <div className="mt-8 grid gap-3 w-full max-w-xs text-left">
                        {[
                            '🔐 Military-grade Encryption',
                            '⏱ Instant Face Clock-In',
                            '📋 Real-time Dashboard',
                            '🏢 Interactive Office Map',
                        ].map((f, i) => (
                            <div key={i} className="flex items-center gap-3 p-3 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 transition-colors">
                                <span className="text-lg text-[var(--primary)]">{f.split(' ')[0]}</span>
                                <span className="text-xs font-semibold text-[var(--text-dark)] uppercase tracking-wide">{f.split(' ').slice(1).join(' ')}</span>
                            </div>
                        ))}
                    </div>

                    <p className="mt-auto pt-8 text-xs text-[var(--text-dark)]">
                        Already registered?{' '}
                        <Link to="/login" className="text-[var(--primary)] hover:text-[var(--primary-light)] transition-colors font-bold underline decoration-2 underline-offset-4">Sign In</Link>
                    </p>
                    <div className="mt-4">
                        <Link to="/admin/login" className="text-[10px] text-slate-600 hover:text-[var(--accent)] transition-colors uppercase tracking-widest font-bold">
                            Admin Portal
                        </Link>
                    </div>
                </div>

                {/* ── Right form panel ────────────────────────────── */}
                <div className="col-span-3 p-8 md:p-12 flex flex-col relative bg-[var(--text-dark)] text-[var(--text-light)]">
                    <StepBar current={step} />

                    {error && (
                        <motion.div initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} className="mb-6 bg-red-500/10 border border-red-500/20 text-red-400 p-4 rounded-xl text-sm font-semibold flex items-center gap-3">
                            <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse"></span> {error}
                        </motion.div>
                    )}

                    <AnimatePresence mode="wait">
                        {/* ── STEP 0: Personal Info ─────────────────── */}
                        {step === 0 && (
                            <motion.div key="step0"
                                initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}
                                className="flex flex-col gap-5 flex-1"
                            >
                                <div className="grid grid-cols-2 gap-5">
                                    <Field icon={User} label="Full Name">
                                        <input name="name" value={form.name} onChange={ch} required placeholder="e.g. Kruthik Gowda" style={inputStyle} autoComplete="off" />
                                    </Field>
                                    <Field icon={Mail} label="Work Email">
                                        <input name="email" type="email" value={form.email} onChange={ch} required placeholder="name@company.com" style={inputStyle} autoComplete="off" />
                                    </Field>
                                </div>

                                <div className="grid grid-cols-2 gap-5">
                                    <div>
                                        <label style={labelStyle}>Password</label>
                                        <div style={{ position: 'relative' }}>
                                            <Lock size={16} style={{
                                                position: 'absolute', left: 12, top: '50%',
                                                transform: 'translateY(-50%)', color: 'rgba(255, 255, 255, 1)', pointerEvents: 'none'
                                            }} />
                                            <input name="password" type={showPassword ? 'text' : 'password'} value={form.password} onChange={ch} required placeholder="Enter password" style={inputStyle} autoComplete="new-password" />
                                            <button
                                                type="button"
                                                onClick={() => setShowPassword(!showPassword)}
                                                style={{
                                                    position: 'absolute', right: 12, top: '50%',
                                                    transform: 'translateY(-50%)', background: 'none', border: 'none',
                                                    color: 'rgba(255,255,255,0.6)', cursor: 'pointer', padding: 0
                                                }}
                                            >
                                                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                                            </button>
                                        </div>
                                    </div>
                                    <div>
                                        <label style={labelStyle}>Confirm Password</label>
                                        <div style={{ position: 'relative' }}>
                                            <Lock size={16} style={{
                                                position: 'absolute', left: 12, top: '50%',
                                                transform: 'translateY(-50%)', color: 'rgba(255,255,255,0.6)', pointerEvents: 'none'
                                            }} />
                                            <input name="confirm_password" type={showConfirmPassword ? 'text' : 'password'} value={form.confirm_password} onChange={ch} required placeholder="Confirm password" style={inputStyle} autoComplete="new-password" />
                                            <button
                                                type="button"
                                                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                                style={{
                                                    position: 'absolute', right: 12, top: '50%',
                                                    transform: 'translateY(-50%)', background: 'none', border: 'none',
                                                    color: 'rgba(255,255,255,0.6)', cursor: 'pointer', padding: 0
                                                }}
                                            >
                                                {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                                            </button>
                                        </div>
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 gap-5">
                                    <Field icon={Phone} label="Phone">
                                        <input name="phone" type="tel" value={form.phone} onChange={ch} required placeholder="+91 99999 99999" style={inputStyle} autoComplete="off" />
                                    </Field>
                                    <Field icon={null} label="Gender">
                                        <select name="gender" value={form.gender} onChange={ch} style={selectStyle}>
                                            <option value="male" className="bg-zinc-900 text-white">Male</option>
                                            <option value="female" className="bg-zinc-900 text-white">Female</option>
                                            <option value="other" className="bg-zinc-900 text-white">Other</option>
                                        </select>
                                    </Field>
                                    <Field icon={Cake} label="Date of Birth">
                                        <input name="birthday" type="date" value={form.birthday} onChange={ch} style={inputStyle} />
                                    </Field>
                                </div>

                                <motion.button whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.98 }}
                                    onClick={() => {
                                        if (!form.name || !form.email || !form.password || !form.confirm_password || !form.phone || !form.birthday) {
                                            setError('Please fill all required fields including Date of Birth.'); return;
                                        }
                                        // Email format
                                        if (!/^[\w.+\-]+@[\w\-]+\.[a-zA-Z]{2,}$/.test(form.email)) {
                                            setError('Please enter a valid email address (e.g. name@company.com).'); return;
                                        }
                                        // Phone: 10 digits, starting with 6-9
                                        if (!/^[6-9]\d{9}$/.test(form.phone.replace(/\s+/g, ''))) {
                                            setError('Please enter a valid 10-digit Indian mobile number (e.g. 9876543210).'); return;
                                        }
                                        // Minimum age 18
                                        const dob = new Date(form.birthday);
                                        const ageDays = (new Date() - dob) / (1000 * 60 * 60 * 24);
                                        if (ageDays < 18 * 365) {
                                            setError('MNC Policy: Employee must be at least 18 years of age.'); return;
                                        }
                                        if (form.password !== form.confirm_password) {
                                            setError('Passwords do not match.'); return;
                                        }
                                        // MNC Password Policy — same as backend
                                        const pwdPolicy = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
                                        if (!pwdPolicy.test(form.password)) {
                                            setError('⚠️ Weak Password! Must be at least 8 characters and include: an UPPERCASE letter, a lowercase letter, a number, and a special character (e.g. @$!%*?&).'); return;
                                        }
                                        setError(''); setStep(1);
                                    }}
                                    className="mt-auto w-full py-4 rounded-xl font-bold text-black flex items-center justify-center gap-2 shadow-[0_0_20px_var(--primary-light)_33] hover:shadow-[0_0_30px_var(--primary-light)_44] transition-shadow"
                                    style={{ background: `linear-gradient(135deg, var(--primary), var(--primary-light))` }}>
                                    Continue to Work Details <ChevronRight size={18} />
                                </motion.button>
                            </motion.div>
                        )}

                        {/* ── STEP 1: Work / Project Details ────────── */}
                        {step === 1 && (
                            <motion.div key="step1"
                                initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}
                                className="flex flex-col gap-5 flex-1"
                            >
                                <div className="grid grid-cols-2 gap-5">
                                    <Field icon={Building2} label="Department">
                                        <select name="department" value={form.department} onChange={ch} style={selectStyle}>
                                            {departments.map(d => <option key={d} value={d} className="bg-zinc-900 text-white">{d}</option>)}
                                        </select>
                                    </Field>
                                    <Field icon={Briefcase} label="Project">
                                        <select name="project_name" value={form.project_name} onChange={ch} style={selectStyle}>
                                            {projectOptions.map(p => <option key={p} value={p} className="bg-zinc-900 text-white">{p}</option>)}
                                        </select>
                                    </Field>
                                </div>

                                <Field icon={Monitor} label="Job Role">
                                    <select name="role" value={form.role} onChange={ch} style={selectStyle}>
                                        {roleOptions.map(r => <option key={r} value={r} className="bg-zinc-900 text-white">{r}</option>)}
                                    </select>
                                </Field>

                                <div className="mt-2 pt-4 border-t border-white/10">
                                    <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4">Seat Assignment</p>
                                    <div className="grid grid-cols-3 gap-4">
                                        <Field icon={null} label="Floor">
                                            <select name="floor" value={form.floor} onChange={ch} style={selectStyle}>
                                                {[1, 2, 3, 4].map(f => <option key={f} value={f} className="bg-zinc-900 text-white">Floor {f}</option>)}
                                            </select>
                                        </Field>
                                        <Field icon={MapPin} label="Desk ID">
                                            <input name="desk" value={form.desk} onChange={ch} placeholder="B-04" style={inputStyle} autoComplete="off" />
                                        </Field>
                                        <Field icon={null} label="Zone">
                                            <select name="zone" value={form.zone} onChange={ch} style={selectStyle}>
                                                {zones.map(z => <option key={z} value={z} className="bg-zinc-900 text-white">{z}</option>)}
                                            </select>
                                        </Field>
                                    </div>
                                </div>

                                <div className="flex gap-4 mt-auto">
                                    <button onClick={() => setStep(0)} className="flex-1 py-4 rounded-xl font-semibold text-slate-400 hover:bg-white/5 transition-colors">
                                        Back
                                    </button>
                                    <motion.button whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.98 }}
                                        onClick={() => { setError(''); setStep(2); }}
                                        className="flex-[2] py-4 rounded-xl font-bold text-black flex items-center justify-center gap-2 shadow-[0_0_20px_var(--primary-light)_33] hover:shadow-[0_0_30px_var(--primary-light)_44] transition-shadow"
                                        style={{ background: `linear-gradient(135deg, var(--primary), var(--primary-light))` }}>
                                        Continue to Face Scan <ChevronRight size={18} />
                                    </motion.button>
                                </div>
                            </motion.div>
                        )}

                        {/* ── STEP 2: Face Scan ─────────────────────── */}
                        {step === 2 && (
                            <motion.div key="step2"
                                initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}
                                className="flex flex-col gap-6 flex-1"
                            >
                                <div className="text-center">
                                    <h3 className="text-xl font-bold text-white mb-2">Biometric Enrollment</h3>
                                    <p className="text-slate-400 text-sm">Position your face within the frame. Ensure good lighting.</p>
                                </div>

                                <div className="relative rounded-2xl overflow-hidden border border-[var(--primary)]/30 bg-black/50 shadow-[0_0_30px_var(--primary-light)_33] group">
                                    <WebcamCapture onCapture={handleCapture} label="Capture Face Pattern" securityError={securityError} />
                                    {/* Scanning overlay */}
                                    <div className="scanner-line opacity-30 group-hover:opacity-60 transition-opacity" style={{ backgroundColor: 'var(--primary-light)' }}></div>

                                    {captured && (
                                        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="absolute inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center">
                                            <div className="flex flex-col items-center gap-3">
                                                <div className="w-16 h-16 rounded-full bg-green-500/20 border border-green-500 flex items-center justify-center">
                                                    <ShieldCheck size={32} className="text-green-500" />
                                                </div>
                                                <p className="text-green-400 font-bold tracking-wide">FACE DATA SECURED</p>
                                                <button onClick={() => setCaptured(false)} className="text-xs text-slate-400 hover:text-white underline">Retake</button>
                                            </div>
                                        </motion.div>
                                    )}
                                </div>

                                <div className="flex gap-4 mt-auto">
                                    <button onClick={() => setStep(1)} className="flex-1 py-4 rounded-xl font-semibold text-slate-400 hover:bg-white/5 transition-colors">
                                        Back
                                    </button>
                                    <motion.button whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.98 }}
                                        onClick={handleSubmit} disabled={loading || !imageBlob}
                                        className={`flex-[2] py-4 rounded-xl font-bold flex items-center justify-center gap-2 shadow-lg transition-all ${loading || !imageBlob
                                            ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                                            : 'text-black shadow-[0_0_20px_rgba(57,255,20,0.3)] hover:shadow-[0_0_30px_rgba(57,255,20,0.5)]'
                                            }`}
                                        style={!(loading || !imageBlob) ? { background: `linear-gradient(135deg, var(--accent), var(--primary))` } : {}}
                                    >
                                        {loading ? (
                                            <span className="flex items-center gap-2">
                                                <span className="w-4 h-4 border-2 border-black/30 border-t-black rounded-full animate-spin"></span>
                                                Encrypting & Registering...
                                            </span>
                                        ) : (
                                            <>Complete Registration <ShieldCheck size={18} /></>
                                        )}
                                    </motion.button>
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>
            </motion.div>
        </div>
    );
};

export default Register;
