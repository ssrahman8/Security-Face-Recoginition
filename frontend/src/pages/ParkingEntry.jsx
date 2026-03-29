
import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { ShieldCheck, Car } from 'lucide-react';
import WebcamCapture from '../components/WebcamCapture';
import Navbar from '../components/Navbar';
import api from '../api';

const ParkingEntry = () => {
    const [loading, setLoading] = useState(false);
    const [visitor, setVisitor] = useState(null);
    const [error, setError] = useState('');
    const [scanKey, setScanKey] = useState(0);

    const handleCapture = async (blob) => {
        if (!blob) return;
        setError('');
        setLoading(true);
        try {
            const data = new FormData();
            data.append('image', blob, 'query.jpg');
            const response = await api.post('/login', data);
            setVisitor(response.data.user);
        } catch (err) {
            setError(err.response?.data?.detail || "Access Denied. Face not recognized.");
            setVisitor(null);
        } finally {
            setLoading(false);
        }
    };

    const resetScan = () => {
        setVisitor(null);
        setError('');
        setScanKey(prev => prev + 1);
    };

    return (
        <div className="min-h-screen bg-[#DDD0C8] flex flex-col items-center justify-center p-4">
            <Navbar />

            <div className="w-full max-w-6xl grid grid-cols-1 md:grid-cols-2 gap-8">

                {/* Visual / Camera Section */}
                <div className="flex flex-col items-center justify-center">
                    <motion.div
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        className="w-full bg-white rounded-2xl p-6 border border-[#C4B7A6]"
                    >
                        <h2 className="text-2xl font-bold text-[#323232] mb-4 flex items-center gap-2">
                            <span className="w-3 h-3 rounded-full bg-red-500 animate-pulse" />
                            Parking Gate Camera
                        </h2>
                        {!visitor && (
                            <WebcamCapture
                                key={scanKey}
                                onCapture={handleCapture}
                                label={loading ? "Verifying..." : "Scan for Entry"}
                            />
                        )}

                        {visitor && (
                            <div className="aspect-video bg-emerald-50 rounded-lg flex flex-col items-center justify-center border-2 border-emerald-400">
                                <ShieldCheck size={64} className="text-emerald-500 mb-4" />
                                <h3 className="text-2xl font-bold text-emerald-600">Gate Opening...</h3>
                                <motion.button
                                    whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
                                    onClick={resetScan}
                                    className="mt-6 px-6 py-2 bg-[var(--brown)] hover:bg-[var(--brown-light)] text-white rounded-full transition-colors font-bold"
                                >
                                    Scan Next Vehicle
                                </motion.button>
                            </div>
                        )}
                    </motion.div>
                </div>

                {/* Info Display Section */}
                <div className="flex flex-col justify-center">
                    {visitor ? (
                        <motion.div
                            initial={{ opacity: 0, scale: 0.9 }}
                            animate={{ opacity: 1, scale: 1 }}
                            className="bg-white rounded-2xl p-8 border border-emerald-400"
                        >
                            <div className="text-emerald-600 font-bold text-lg mb-2">ACCESS AUTHORIZED</div>
                            <h1 className="text-5xl font-bold text-[#323232] mb-8">{visitor.name}</h1>

                            <div className="space-y-6">
                                <div className="bg-[#DDD0C8]/50 p-6 rounded-xl border border-[#C4B7A6]">
                                    <div className="flex items-center gap-3 text-[#323232]/60 mb-2">
                                        <Car size={24} />
                                        <span>Vehicle Model</span>
                                    </div>
                                    <div className="text-2xl text-[#323232] font-medium">
                                        {visitor.vehicle_model || "Not Registered"}
                                    </div>
                                </div>

                                <div className="bg-[#DDD0C8]/50 p-6 rounded-xl border border-[#C4B7A6]">
                                    <div className="flex items-center gap-3 text-[#323232]/60 mb-2">
                                        <div className="w-6 h-6 border-2 border-[#C4B7A6] rounded flex items-center justify-center text-xs font-bold">123</div>
                                        <span>License Plate</span>
                                    </div>
                                    <div className="text-4xl text-[var(--brown)] font-mono font-bold tracking-wider">
                                        {visitor.plate_number || "N/A"}
                                    </div>
                                </div>
                            </div>
                        </motion.div>
                    ) : (
                        <div className="bg-white/50 rounded-2xl p-8 border border-[#C4B7A6] text-center">
                            <Car size={64} className="text-[#323232]/30 mx-auto mb-4" />
                            <h3 className="text-2xl font-bold text-[#323232]">Waiting for Vehicle...</h3>
                            <p className="text-[#323232]/50 mt-2">Position face in front of the camera terminal.</p>
                            {error && (
                                <div className="mt-6 p-4 bg-red-500/10 text-red-600 rounded-lg">
                                    {error}
                                    <motion.button whileTap={{ scale: 0.95 }}
                                        onClick={resetScan} className="block w-full mt-2 text-sm underline">Try Again</motion.button>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default ParkingEntry;
