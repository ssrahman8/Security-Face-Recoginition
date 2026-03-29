import React, { useRef, useState, useEffect, useCallback } from 'react';
import { Camera, RefreshCw, AlertTriangle, ShieldCheck } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../api';

const SECURITY_RULES = [
    { icon: '👤', text: 'Only 1 person — others must leave' },
    { icon: '👓', text: 'Remove spectacles / glasses' },
    { icon: '🧢', text: 'Remove cap or hat' },
    { icon: '📵', text: 'Use webcam ONLY — no phone/video' },
    { icon: '🙂', text: 'Face only — no neck or body' },
];

const WebcamCapture = ({ onCapture, label = "Take Photo", securityError = null }) => {
    const videoRef = useRef(null);
    const canvasRef = useRef(null);
    const overlayRef = useRef(null);
    const animFrameRef = useRef(null);
    const [stream, setStream] = useState(null);
    const [image, setImage] = useState(null);
    const [error, setError] = useState(null);

    // Active Liveness States: idle -> starting -> left -> right -> done
    const [livenessStep, setLivenessStep] = useState('idle');
    const [livenessMsg, setLivenessMsg] = useState('');
    const firstYawDirRef = useRef(0);
    const masterFrameRef = useRef(null);
    const checkingRef = useRef(false);

    const startCamera = async () => {
        try {
            if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
                setError("Browser security prevents camera access. Use http://localhost:5173 or https.");
                return;
            }
            const mediaStream = await navigator.mediaDevices.getUserMedia({
                video: {
                    width: { ideal: 1280 },
                    height: { ideal: 720 },
                    facingMode: 'user',
                }
            });
            setStream(mediaStream);
            if (videoRef.current) {
                videoRef.current.srcObject = mediaStream;
            }
            setError(null);
        } catch (err) {
            setError("Could not access camera. Please allow permissions in your browser.");
        }
    };

    const stopCamera = useCallback(() => {
        if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
        if (stream) {
            stream.getTracks().forEach(t => t.stop());
            setStream(null);
        }
    }, [stream]);

    const drawOverlay = useCallback(() => {
        const video = videoRef.current;
        const canvas = overlayRef.current;
        if (!video || !canvas || video.readyState < 2) {
            animFrameRef.current = requestAnimationFrame(drawOverlay);
            return;
        }

        const vw = video.videoWidth || canvas.offsetWidth;
        const vh = video.videoHeight || canvas.offsetHeight;
        canvas.width = canvas.offsetWidth;
        canvas.height = canvas.offsetHeight;

        const ctx = canvas.getContext('2d');
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        const cw = canvas.width;
        const ch = canvas.height;

        const boxW = cw * 0.46;
        const boxH = ch * 0.72;
        const boxX = (cw - boxW) / 2;
        const boxY = ch * 0.05;

        ctx.save();
        ctx.fillStyle = 'rgba(0,0,0,0.45)';
        ctx.fillRect(0, 0, cw, ch);
        ctx.globalCompositeOperation = 'destination-out';

        const r = 16;
        ctx.beginPath();
        ctx.moveTo(boxX + r, boxY);
        ctx.lineTo(boxX + boxW - r, boxY);
        ctx.quadraticCurveTo(boxX + boxW, boxY, boxX + boxW, boxY + r);
        ctx.lineTo(boxX + boxW, boxY + boxH - r);
        ctx.quadraticCurveTo(boxX + boxW, boxY + boxH, boxX + boxW - r, boxY + boxH);
        ctx.lineTo(boxX + r, boxY + boxH);
        ctx.quadraticCurveTo(boxX, boxY + boxH, boxX, boxY + boxH - r);
        ctx.lineTo(boxX, boxY + r);
        ctx.quadraticCurveTo(boxX, boxY, boxX + r, boxY);
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        const pulse = 0.6 + 0.4 * Math.sin(Date.now() / 400);
        ctx.save();
        ctx.strokeStyle = `rgba(0, 255, 80, ${pulse})`;
        ctx.lineWidth = 3;
        ctx.shadowColor = `rgba(0, 255, 80, ${pulse * 0.8})`;
        ctx.shadowBlur = 12;

        ctx.beginPath();
        ctx.moveTo(boxX + r, boxY);
        ctx.lineTo(boxX + boxW - r, boxY);
        ctx.quadraticCurveTo(boxX + boxW, boxY, boxX + boxW, boxY + r);
        ctx.lineTo(boxX + boxW, boxY + boxH - r);
        ctx.quadraticCurveTo(boxX + boxW, boxY + boxH, boxX + boxW - r, boxY + boxH);
        ctx.lineTo(boxX + r, boxY + boxH);
        ctx.quadraticCurveTo(boxX, boxY + boxH, boxX, boxY + boxH - r);
        ctx.lineTo(boxX, boxY + r);
        ctx.quadraticCurveTo(boxX, boxY, boxX + r, boxY);
        ctx.closePath();
        ctx.stroke();
        ctx.restore();

        const cs = 28;
        const corners = [
            [boxX, boxY, 1, 1],
            [boxX + boxW, boxY, -1, 1],
            [boxX, boxY + boxH, 1, -1],
            [boxX + boxW, boxY + boxH, -1, -1],
        ];
        ctx.save();
        ctx.strokeStyle = '#00ff50';
        ctx.lineWidth = 4;
        ctx.shadowColor = '#00ff50';
        ctx.shadowBlur = 16;
        for (const [cx, cy, dx, dy] of corners) {
            ctx.beginPath();
            ctx.moveTo(cx + dx * cs, cy);
            ctx.lineTo(cx, cy);
            ctx.lineTo(cx, cy + dy * cs);
            ctx.stroke();
        }
        ctx.restore();

        ctx.save();
        ctx.fillStyle = 'rgba(0,255,80,0.9)';
        ctx.font = `bold 11px monospace`;
        ctx.textAlign = 'center';
        ctx.fillText('▲  ALIGN FACE INSIDE BOX  ▲', cw / 2, boxY + boxH + 18);
        ctx.fillStyle = 'rgba(255,255,255,0.5)';
        ctx.font = '10px monospace';
        ctx.fillText('Face only — no neck or body', cw / 2, boxY + boxH + 32);
        ctx.restore();

        animFrameRef.current = requestAnimationFrame(drawOverlay);
    }, []);

    useEffect(() => {
        startCamera();
        return () => {
            if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
        };
    }, []);

    const handleVideoPlay = () => {
        if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
        drawOverlay();
    };

    const captureFrameBlob = useCallback(() => {
        return new Promise((resolve) => {
            const video = videoRef.current;
            const canvas = canvasRef.current;
            if (!video || !canvas || video.readyState < 2) return resolve(null);

            const vw = video.videoWidth;
            const vh = video.videoHeight;
            if (!vw || !vh || vw <= 0 || vh <= 0) return resolve(null);

            const boxWPct = 0.46;
            const boxHPct = 0.72;
            const boxYPct = 0.05;

            const cropW = Math.max(1, Math.round(vw * boxWPct));
            const cropH = Math.max(1, Math.round(vh * boxHPct));
            const cropX = Math.round((vw - cropW) / 2);
            const cropY = Math.round(vh * boxYPct);

            const tmpCanvas = document.createElement('canvas');
            tmpCanvas.width = vw;
            tmpCanvas.height = vh;
            const tmpCtx = tmpCanvas.getContext('2d');
            tmpCtx.save();
            tmpCtx.scale(-1, 1);
            tmpCtx.drawImage(video, -vw, 0, vw, vh);
            tmpCtx.restore();

            canvas.width = cropW;
            canvas.height = cropH;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(tmpCanvas, cropX, cropY, cropW, cropH, 0, 0, cropW, cropH);

            canvas.toBlob((blob) => {
                resolve(blob);
            }, 'image/jpeg', 0.95);
        });
    }, []);

    useEffect(() => {
        if (livenessStep === 'idle' || livenessStep === 'starting' || livenessStep === 'done') return;

        const interval = setInterval(async () => {
            if (checkingRef.current || !videoRef.current || videoRef.current.readyState < 2) return;

            if (livenessStep === 'left' || livenessStep === 'right') {
                checkingRef.current = true;
                const blob = await captureFrameBlob();
                if (!blob) { checkingRef.current = false; return; }

                const fd = new FormData();
                fd.append('image', blob, 'frame.jpg');
                fd.append('direction', livenessStep);

                try {
                    const res = await api.post('/liveness/turn', fd);
                    if (res.data.success) {
                        const currentYawSign = Math.sign(res.data.yaw_deg) || 1;
                        if (livenessStep === 'left') {
                            firstYawDirRef.current = currentYawSign;
                            setLivenessStep('right');
                            setLivenessMsg("Step 2: Smoothly turn your head to the OTHER side");
                        } else {
                            if (currentYawSign !== firstYawDirRef.current) {
                                setLivenessStep('done');
                                setLivenessMsg("Liveness Verified! Authenticating...");

                                const previewUrl = URL.createObjectURL(masterFrameRef.current);
                                setImage(previewUrl);
                                onCapture(masterFrameRef.current);
                                if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
                                stopCamera();
                            } else {
                                setLivenessMsg("Please turn your head to the OPPOSITE side");
                            }
                        }
                    }
                } catch (e) {
                    console.error(e);
                } finally {
                    checkingRef.current = false;
                }
            }
        }, 300);

        return () => clearInterval(interval);
    }, [livenessStep, captureFrameBlob, onCapture, stopCamera]);

    const startLivenessFlow = () => {
        setLivenessStep('starting');
        setLivenessMsg("Hold still... Capturing Front Face");
        checkingRef.current = true;
        firstYawDirRef.current = 0;

        setTimeout(async () => {
            const blob = await captureFrameBlob();
            if (blob) masterFrameRef.current = blob;

            checkingRef.current = false;
            setLivenessStep('left');
            setLivenessMsg("Step 1: Turn your head to ONE side (Left or Right)");
        }, 1500);
    };

    const retake = () => {
        setImage(null);
        onCapture(null);
        setLivenessStep('idle');
        setLivenessMsg('');
        startCamera();
    };

    return (
        <div className="flex flex-col items-center gap-3 w-full">

            {!image && (
                <div className="w-full max-w-md bg-black/70 border border-green-500/30 rounded-xl p-3 backdrop-blur-sm">
                    <p className="text-green-400 text-[10px] font-black uppercase tracking-widest mb-2 flex items-center gap-1">
                        <ShieldCheck size={11} /> Active Security Requirements
                    </p>
                    <div className="grid grid-cols-2 gap-1 mb-2">
                        {SECURITY_RULES.map((rule, i) => (
                            <div key={i} className="flex items-center gap-1.5 bg-white/5 rounded-lg px-2 py-1.5">
                                <span className="text-sm">{rule.icon}</span>
                                <span className="text-[10px] text-white/75 font-semibold leading-tight">{rule.text}</span>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            <AnimatePresence>
                {securityError && (
                    <motion.div
                        initial={{ opacity: 0, y: -6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        className="w-full max-w-md bg-red-900/40 border border-red-500/60 rounded-xl p-3"
                    >
                        <p className="text-red-300 text-xs font-black uppercase tracking-widest mb-1 flex items-center gap-1">
                            <AlertTriangle size={13} /> Rejected — Fix & Retake
                        </p>
                        <p className="text-red-200 text-sm leading-snug">{securityError}</p>
                    </motion.div>
                )}
            </AnimatePresence>

            <AnimatePresence>
                {livenessStep !== 'idle' && livenessStep !== 'done' && (
                    <motion.div
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="w-full max-w-md bg-green-900/60 border border-green-500 rounded-xl p-4 text-center transform transition-all shadow-[0_0_20px_rgba(0,255,80,0.3)]"
                    >
                        <p className="text-green-300 text-[15px] font-bold tracking-wide animate-pulse">{livenessMsg}</p>

                        <div className="flex justify-center items-center gap-2 mt-4">
                            <div className={`flex-1 h-1.5 rounded-full transition-all duration-500 ${['starting', 'left', 'right'].includes(livenessStep) ? 'bg-green-400 shadow-[0_0_8px_#00ff50]' : 'bg-green-900/50'}`}></div>
                            <div className={`flex-1 h-1.5 rounded-full transition-all duration-500 ${['left', 'right'].includes(livenessStep) ? 'bg-green-400 shadow-[0_0_8px_#00ff50]' : 'bg-green-900/50'}`}></div>
                            <div className={`flex-1 h-1.5 rounded-full transition-all duration-500 ${['right'].includes(livenessStep) ? 'bg-green-400 shadow-[0_0_8px_#00ff50]' : 'bg-green-900/50'}`}></div>
                        </div>
                        <div className="flex justify-between px-1 mt-1 text-[9px] text-green-300/70 uppercase font-black tracking-widest">
                            <span>Front Face</span>
                            <span>First Turn</span>
                            <span>Second Turn</span>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {error ? (
                <div className="text-red-400 bg-red-500/10 p-4 rounded-lg border border-red-500/20 text-sm w-full max-w-md text-center">
                    {error}
                </div>
            ) : (
                <div
                    className="relative w-full max-w-md bg-black rounded-xl overflow-hidden border border-green-500/20 shadow-[0_0_30px_rgba(0,255,80,0.1)]"
                    style={{ aspectRatio: '4/3' }}
                >
                    {!image ? (
                        <>
                            <video
                                ref={videoRef}
                                autoPlay
                                playsInline
                                onPlay={handleVideoPlay}
                                className="w-full h-full object-cover"
                                style={{ transform: 'scaleX(-1)' }}
                            />
                            <canvas
                                ref={overlayRef}
                                className="absolute inset-0 w-full h-full pointer-events-none"
                                style={{ zIndex: 10 }}
                            />
                        </>
                    ) : (
                        <img src={image} alt="Face Captured" className="w-full h-full object-cover" />
                    )}

                    <canvas ref={canvasRef} className="hidden" />
                </div>
            )}

            <div className="flex gap-4">
                {!image ? (
                    livenessStep === 'idle' ? (
                        <motion.button
                            whileHover={{ scale: 1.05, boxShadow: "0 0 20px rgba(0,255,80,0.4)" }}
                            whileTap={{ scale: 0.95 }}
                            onClick={startLivenessFlow}
                            className="flex items-center gap-2 px-6 py-2 bg-green-700 hover:bg-green-600 text-white rounded-full font-bold transition-all shadow-[0_0_10px_rgba(0,255,80,0.2)]"
                        >
                            <ShieldCheck size={18} />
                            Start Security Scan
                        </motion.button>
                    ) : (
                        <motion.button
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                            onClick={() => {
                                setLivenessStep('idle');
                                setLivenessMsg('');
                                checkingRef.current = false;
                                firstYawDirRef.current = 0;
                            }}
                            className="flex items-center gap-2 px-6 py-2 bg-red-900/40 hover:bg-red-800 text-red-200 border border-red-500/50 rounded-full font-bold transition-all"
                        >
                            <RefreshCw size={18} />
                            Try Again / Cancel
                        </motion.button>
                    )
                ) : (
                    <motion.button
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={retake}
                        className="flex items-center gap-2 px-6 py-2 bg-transparent border border-green-600 text-green-400 hover:bg-green-700 hover:text-white rounded-full font-bold transition-all"
                    >
                        <RefreshCw size={18} />
                        Retake
                    </motion.button>
                )}
            </div>
        </div>
    );
};

export default WebcamCapture;