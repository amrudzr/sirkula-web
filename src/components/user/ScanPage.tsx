'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import toast from 'react-hot-toast';
import type { MachineDto } from '@/types';
import { claimSessionApi, fetchPublicMachines } from '@/lib/sirkula/api';
import { ArrowLeft, Flashlight, Camera, AlertCircle, Loader2, QrCode } from 'lucide-react';

interface BarcodeDetectorResult {
  rawValue?: string;
}

interface BarcodeDetectorLike {
  detect(source: HTMLVideoElement): Promise<BarcodeDetectorResult[]>;
}

export const ScanPage: React.FC = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const preselectedMachine = searchParams.get('machine');

  const [machines, setMachines] = useState<MachineDto[]>([]);
  const [tokenInput, setTokenInput] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [flashOn, setFlashOn] = useState(false);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraHint, setCameraHint] = useState('Arahkan kamera ke QR Code di layar RVM');

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const claimingRef = useRef(false);

  useEffect(() => {
    void fetchPublicMachines().then(setMachines).catch(console.error);
  }, []);

  const claimToken = useCallback(
    async (rawToken: string) => {
      const cleanToken = rawToken.trim();
      if (!cleanToken || claimingRef.current) return;

      claimingRef.current = true;
      setSubmitting(true);
      setErrorMsg('');

      try {
        const res = await claimSessionApi(cleanToken);
        router.push(`/app/session/${res.session.id}`);
      } catch (err) {
        setErrorMsg(
          err instanceof Error
            ? err.message
            : 'Token QR/OTP tidak valid atau mesin sedang digunakan.'
        );
      } finally {
        claimingRef.current = false;
        setSubmitting(false);
      }
    },
    [router, setErrorMsg, setSubmitting]
  );

  // Progressive enhancement: start camera + native BarcodeDetector when available
  useEffect(() => {
    let cancelled = false;
    let scanTimer: ReturnType<typeof setInterval> | null = null;

    const startCamera = async () => {
      if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
        setCameraHint('Kamera tidak tersedia di perangkat ini. Gunakan input kode manual di bawah.');
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment' },
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => undefined);
        }
        setCameraActive(true);

        const DetectorCtor = (
          window as unknown as {
            BarcodeDetector?: new (opts: { formats: string[] }) => BarcodeDetectorLike;
          }
        ).BarcodeDetector;

        if (DetectorCtor && videoRef.current) {
          const detector = new DetectorCtor({ formats: ['qr_code'] });
          scanTimer = setInterval(async () => {
            if (!videoRef.current || claimingRef.current) return;
            try {
              const codes = await detector.detect(videoRef.current);
              const val = codes[0]?.rawValue;
              if (val) {
                setTokenInput(val);
                void claimToken(val);
              }
            } catch {
              // ignore frame read errors
            }
          }, 500);
        } else {
          setCameraHint('Kamera aktif. Jika auto-scan tidak muncul, masukkan kode OTP/QR di bawah.');
        }
      } catch {
        setCameraHint('Izin kamera belum diberikan. Masukkan token QR/OTP dari layar RVM di bawah.');
      }
    };

    void startCamera();

    return () => {
      cancelled = true;
      if (scanTimer) clearInterval(scanTimer);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
    };
  }, [claimToken]);

  const toggleFlash = async () => {
    const next = !flashOn;
    setFlashOn(next);
    const track = streamRef.current?.getVideoTracks()[0];
    if (track && 'applyConstraints' in track) {
      try {
        await track.applyConstraints({
          advanced: [{ torch: next } as unknown as MediaTrackConstraintSet],
        });
      } catch {
        // torch not supported on device
      }
    }
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tokenInput.trim()) {
      const msg = 'Masukkan token QR dinamis atau kode OTP dari layar mesin.';
      setErrorMsg(msg);
      toast.error(msg);
      return;
    }
    void claimToken(tokenInput);
  };

  const selectedMachineObj = preselectedMachine
    ? machines.find(
        (m) =>
          m.id === preselectedMachine ||
          m.machineCode.toUpperCase() === preselectedMachine.toUpperCase()
      )
    : machines[0];

  return (
    <div className="min-h-screen bg-[#071117] text-white flex flex-col justify-between p-4 pb-8 max-w-md mx-auto">
      {/* Native Top App Bar */}
      <div className="flex items-center justify-between pt-2 z-10">
        <button
          onClick={() => router.back()}
          className="w-10 h-10 rounded-full bg-[#0D1B24] hover:bg-[#152B39] border border-[#1E3A4C] transition flex items-center justify-center text-white"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <span className="text-xs font-bold font-mono tracking-wider uppercase text-[#72D98D]">
          Pindai QR Mesin
        </span>
        <button
          onClick={toggleFlash}
          className={`w-10 h-10 rounded-full flex items-center justify-center transition ${
            flashOn
              ? 'bg-amber-400 text-black'
              : 'bg-[#0D1B24] text-white border border-[#1E3A4C] hover:bg-[#152B39]'
          }`}
        >
          <Flashlight className="w-5 h-5" />
        </button>
      </div>

      {/* Camera Viewfinder Area */}
      <div className="my-auto flex flex-col items-center">
        <div className="relative w-64 h-64 border-2 border-[#2E959F] rounded-3xl overflow-hidden flex items-center justify-center bg-[#0D1B24] shadow-2xl">
          <video
            ref={videoRef}
            muted
            playsInline
            className={`absolute inset-0 w-full h-full object-cover ${cameraActive ? 'opacity-80' : 'hidden'}`}
          />

          {/* Corner Brackets */}
          <div className="absolute top-2 left-2 w-6 h-6 border-t-3 border-l-3 border-[#72D98D] rounded-tl-lg z-10" />
          <div className="absolute top-2 right-2 w-6 h-6 border-t-3 border-r-3 border-[#72D98D] rounded-tr-lg z-10" />
          <div className="absolute bottom-2 left-2 w-6 h-6 border-b-3 border-l-3 border-[#72D98D] rounded-bl-lg z-10" />
          <div className="absolute bottom-2 right-2 w-6 h-6 border-b-3 border-r-3 border-[#72D98D] rounded-br-lg z-10" />

          {/* Laser scan bar */}
          <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#72D98D] via-[#2E959F] to-[#0472A2] animate-pulse z-10" />

          {!cameraActive && (
            <div className="text-center p-4 relative z-10">
              <Camera className="w-8 h-8 text-[#72D98D] mx-auto mb-2 opacity-85" />
              <p className="text-xs text-slate-300 font-medium">{cameraHint}</p>
            </div>
          )}
        </div>

        {/* Selected / Active Machine Status Pill */}
        {selectedMachineObj && (
          <div className="mt-5 w-full max-w-xs bg-[#0D1B24] border border-[#182E3D] rounded-2xl p-3 space-y-1.5">
            <div className="flex items-center justify-between text-[10px] font-mono">
              <span className="text-[#72D98D] uppercase font-bold tracking-wider">
                Unit RVM Terdeteksi
              </span>
              <span className="text-slate-300">{selectedMachineObj.machineCode}</span>
            </div>
            <div className="text-xs font-semibold text-white">{selectedMachineObj.name}</div>
            <div className="text-[11px] text-slate-400">{selectedMachineObj.zone}</div>
          </div>
        )}
      </div>

      {/* Manual Dynamic QR / OTP Token Input Fallback */}
      <div className="bg-[#0D1B24] border border-[#182E3D] rounded-2xl p-3.5 space-y-2">
        <span className="text-[11px] text-slate-300 font-medium flex items-center gap-1.5">
          <QrCode className="w-3.5 h-3.5 text-[#72D98D]" />
          Masukkan Token QR Dinamis / OTP di Layar Mesin:
        </span>
        <form onSubmit={handleManualSubmit} className="flex gap-2">
          <input
            type="text"
            value={tokenInput}
            onChange={(e) => {
              setTokenInput(e.target.value);
              setErrorMsg('');
            }}
            placeholder="M01.<ts36>.<hmac8>"
            disabled={submitting}
            className="flex-1 bg-[#071117] border border-[#1E3A4C] rounded-xl px-3 py-2.5 text-xs text-white placeholder-slate-500 tracking-wider focus:outline-none focus:border-[#2E959F] font-mono"
          />
          <button
            type="submit"
            disabled={submitting}
            className="bg-gradient-to-r from-[#2E959F] to-[#0472A2] hover:brightness-110 text-white px-4 py-2.5 rounded-xl text-xs font-bold transition shrink-0 flex items-center gap-1.5 disabled:opacity-60"
          >
            {submitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : null}
            <span>{submitting ? 'Klaim...' : 'Hubungkan'}</span>
          </button>
        </form>

        {errorMsg && (
          <div className="text-red-400 text-[11px] flex items-center gap-1.5 pt-0.5">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}
      </div>
    </div>
  );
};
