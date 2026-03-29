
import React from 'react';
import { NavLink } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ShieldCheck } from 'lucide-react';

const Navbar = () => {
    return (
        <nav className="fixed top-0 left-0 right-0 p-6 flex justify-between items-center z-50 bg-[#DDD0C8]/80 backdrop-blur-sm border-b border-[#C4B7A6]/50">
            <div className="flex items-center gap-2 text-2xl font-bold text-[var(--brown)]">
                <ShieldCheck size={24} /> SecureFace
            </div>
            <div className="flex gap-4">
                <NavLink to="/login" className={({ isActive }) =>
                    `px-4 py-2 rounded-lg transition-all font-medium ${isActive ? 'bg-[var(--brown)]/10 text-[var(--brown)] border border-[var(--brown)]/20' : 'text-[#323232]/60 hover:text-[#323232]'}`
                }>
                    Login
                </NavLink>
                <NavLink to="/register" className={({ isActive }) =>
                    `px-4 py-2 rounded-lg transition-all font-medium ${isActive ? 'bg-[var(--brown)]/10 text-[var(--brown)] border border-[var(--brown)]/20' : 'text-[#323232]/60 hover:text-[#323232]'}`
                }>
                    Register
                </NavLink>
            </div>
        </nav>
    );
};

export default Navbar;
