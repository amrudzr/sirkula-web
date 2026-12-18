'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Globe,
  Info,
  PlusSquare,
  Share,
  Smartphone,
  X,
} from 'lucide-react';
import { usePwaInstall, type PwaInstallOutcome } from '@/components/pwa/PwaProvider';

interface StartDepositModalProps {
  open: boolean;
  onClose: () => void;
  userAppUrl?: string;
}

/**
 * Dual-option launcher modal allowing users to either continue directly on the web
 * or install Sirkula as a mobile PWA with platform-aware install confirmation & guides.
 */
export const StartDepositModal: React.FC<StartDepositModalProps> = ({
  open,
  onClose,
  userAppUrl = '/app',
}) => {
  const { isInstalled, canPromptNatively, platform, triggerInstall } = usePwaInstall();
  const [installing, setInstalling] = useState(false);
  const [outcome, setOutcome] = useState<PwaInstallOutcome | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleClose = () => {
    setOutcome(null);
    setCopiedLink(false);
    onClose();
  };

  const handleInstallClick = async () => {
    setInstalling(true);
    try {
      const result = await triggerInstall();
      setOutcome(result);
    } finally {
      setInstalling(false);
    }
  };

  const handleCopyUrl = async () => {
    if (typeof window === 'undefined' || !navigator.clipboard) return;
    try {
      await navigator.clipboard.writeText(window.location.origin);
      setCopiedLink(true);
    } catch {
      setCopiedLink(false);
    }
  };

  const showSuccess = isInstalled || outcome === 'accepted' || outcome === 'already-installed';

  return (
    <div
      className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center bg-[#082F49]/55 backdrop-blur-xs p-0 sm:p-4"
      onClick={handleClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="start-deposit-modal-title"
    >
      <div
        className="w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-3xl border border-slate-200 shadow-2xl overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 pt-5 pb-4 border-b border-slate-100 flex items-start justify-between gap-3 bg-gradient-to-r from-[#EAF8F2]/70 via-white to-[#F4F9FB]">
          <div className="flex items-center gap-3">
            <img
              src="/icons/icon-192x192.png"
              alt="Sirkula"
              className="w-10 h-10 rounded-xl border border-slate-200 bg-white p-1 shrink-0"
            />
            <div>
              <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#0472A2] block">
                Mulai Setor Kemasan
              </span>
              <h2
                id="start-deposit-modal-title"
                className="text-base font-extrabold text-[#082F49] leading-tight"
              >
                Pilih Cara Akses Sirkula
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Tutup pilihan"
            className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center transition shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-3.5">
          <p className="text-xs text-slate-600 leading-relaxed">
            Gunakan langsung di browser atau pasang aplikasi mobile Sirkula (PWA) di perangkat Anda untuk akses lebih cepat ke scanner QR RVM.
          </p>

          {/* Option 1: Direct Web */}
          <Link
            href={userAppUrl}
            onClick={handleClose}
            className="group block w-full rounded-2xl border border-[#2E959F]/30 bg-gradient-to-r from-[#2E959F] via-[#0472A2] to-[#004DA1] hover:brightness-110 text-white p-4 shadow-md shadow-[#0472A2]/20 transition active:scale-[0.99]"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                  <Globe className="w-5 h-5 text-white" />
                </div>
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-extrabold">1. Langsung Gunakan di Web</span>
                  </div>
                  <p className="text-[11px] text-[#D2F4EA] leading-snug">
                    Masuk ke aplikasi setor &amp; scan QR langsung di browser tanpa instalasi.
                  </p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 shrink-0 group-hover:translate-x-0.5 transition-transform" />
            </div>
          </Link>

          {/* Option 2: Install Mobile PWA */}
          <div className="rounded-2xl border border-slate-200 bg-[#F4F9FB] p-4 space-y-3">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#0472A2]/10 text-[#0472A2] flex items-center justify-center shrink-0">
                <Smartphone className="w-5 h-5" />
              </div>
              <div className="space-y-0.5 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-[#082F49]">
                    2. Install Aplikasi Mobile (PWA)
                  </span>
                  <span className="text-[10px] font-mono font-semibold text-[#0472A2] bg-white px-2 py-0.5 rounded-full border border-[#2E959F]/25">
                    Ringan
                  </span>
                </div>
                <p className="text-[11px] text-slate-600 leading-snug">
                  Pasang ikon Sirkula di layar utama HP dengan tampilan layar penuh tanpa App Store.
                </p>
              </div>
            </div>

            {showSuccess ? (
              <div className="rounded-xl bg-[#EAF8F2] border border-[#50B799]/40 p-3 space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-bold text-[#063B5B]">
                  <CheckCircle2 className="w-4 h-4 text-[#50B799] shrink-0" />
                  <span>Aplikasi Sirkula siap digunakan di perangkat Anda!</span>
                </div>
                <Link
                  href={userAppUrl}
                  onClick={handleClose}
                  className="w-full inline-flex items-center justify-center gap-1.5 bg-[#0472A2] hover:bg-[#004DA1] text-white text-xs font-bold py-2.5 px-3 rounded-xl transition"
                >
                  <span>Buka Aplikasi Sirkula</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            ) : (
              <button
                type="button"
                onClick={handleInstallClick}
                disabled={installing}
                className="w-full inline-flex items-center justify-center gap-2 bg-white hover:bg-slate-50 text-[#082F49] border border-[#0472A2]/35 font-bold text-xs py-2.5 px-4 rounded-xl shadow-2xs transition active:scale-[0.99] disabled:opacity-60 cursor-pointer"
              >
                <Download className="w-4 h-4 text-[#0472A2]" />
                <span>
                  {installing
                    ? 'Membuka Konfirmasi...'
                    : canPromptNatively
                      ? 'Install Aplikasi Sirkula'
                      : platform === 'ios'
                        ? 'Install di iPhone / iPad'
                        : 'Install Aplikasi Sirkula'}
                </span>
              </button>
            )}

            {/* Platform-specific feedback / instructions */}
            {outcome === 'dismissed' && (
              <p className="text-[11px] text-slate-600 flex items-start gap-1.5 bg-white border border-slate-200 rounded-xl p-2.5">
                <Info className="w-3.5 h-3.5 text-[#0472A2] shrink-0 mt-0.5" />
                <span>
                  Konfirmasi instalasi dibatalkan. Anda dapat memasangnya lagi kapan saja atau langsung gunakan versi web.
                </span>
              </p>
            )}

            {outcome === 'ios-guide' && (
              <div className="bg-white border border-[#2E959F]/30 rounded-xl p-3 space-y-2 text-[11px] text-slate-700">
                <p className="font-bold text-[#082F49]">
                  Cara Pasang di Safari iOS:
                </p>
                <ol className="space-y-1.5">
                  <li className="flex items-center gap-2">
                    <span className="w-5 h-5 rounded-full bg-[#EAF8F2] text-[#0472A2] font-bold flex items-center justify-center shrink-0">
                      1
                    </span>
                    <span className="flex items-center gap-1 flex-wrap">
                      Ketuk tombol <strong className="inline-flex items-center gap-0.5 text-[#0472A2]"><Share className="w-3.5 h-3.5" /> Share</strong> di bilah bawah/atas Safari.
                    </span>
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="w-5 h-5 rounded-full bg-[#EAF8F2] text-[#0472A2] font-bold flex items-center justify-center shrink-0">
                      2
                    </span>
                    <span className="flex items-center gap-1 flex-wrap">
                      Pilih <strong className="inline-flex items-center gap-0.5 text-[#082F49]"><PlusSquare className="w-3.5 h-3.5" /> Add to Home Screen</strong> lalu ketuk <strong>Add</strong>.
                    </span>
                  </li>
                </ol>
              </div>
            )}

            {outcome === 'in-app-browser' && (
              <div className="bg-white border border-amber-300/70 rounded-xl p-3 space-y-2 text-[11px] text-slate-700">
                <p className="font-bold text-[#082F49] flex items-center gap-1.5">
                  <ExternalLink className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                  Buka di Browser Utama (Chrome / Safari)
                </p>
                <p className="leading-relaxed text-slate-600">
                  Browser di dalam aplikasi media sosial membatasi instalasi PWA. Salin tautan dan buka di Chrome/Safari, atau langsung pilih Opsi 1 di atas.
                </p>
                <button
                  type="button"
                  onClick={handleCopyUrl}
                  className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#0472A2] hover:underline cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>{copiedLink ? 'Tautan disalin!' : 'Salin tautan Sirkula'}</span>
                </button>
              </div>
            )}

            {outcome === 'manual-guide' && (
              <div className="bg-white border border-slate-200 rounded-xl p-3 space-y-1 text-[11px] text-slate-600">
                <p className="font-bold text-[#082F49]">Cara Install Manual via Menu Browser:</p>
                <p className="leading-relaxed">
                  Buka menu browser (ikon <strong>⋮</strong> di Chrome Android atau ikon Install di address bar desktop), lalu pilih <strong>Install app / Tambahkan ke layar utama</strong>.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
