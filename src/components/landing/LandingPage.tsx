'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type L from 'leaflet';
import {
  QrCode,
  Cpu,
  Recycle,
  Boxes,
  ArrowRight,
  Smartphone,
  MapPin,
  Coins,
  CheckCircle2,
  Sparkles,
  Clock,
  Award,
  Leaf,
  TrendingUp,
  Compass,
  Radio,
  Layers,
  ExternalLink,
  LayoutDashboard,
  ShieldCheck,
  Bell,
  Gift,
  History,
  Home,
  User,
  ChevronRight,
} from 'lucide-react';
import { fetchPublicMachines } from '@/lib/sirkula/api';
import { formatNumber, formatWeightKg } from '@/lib/sirkula/formatting';
import { StartDepositModal } from '@/components/landing/StartDepositModal';
import { usePwaInstall } from '@/components/pwa/PwaProvider';

interface LiveRvmNode {
  id: string;
  code: string;
  name: string;
  location: string;
  lat: number;
  lng: number;
  status: 'online' | 'warning' | 'offline';
  statusLabel: string;
  petPercent: number;
  aluPercent: number;
  cupPercent: number;
  hours: string;
}

const HERO_PREVIEW_USER = {
  id: 'USR-M0523041',
  name: 'Budi Santoso',
  avatarUrl: '/logo/logo%20sirkula%20-%201x1.svg',
  pointsBalance: 1250,
  totalPetCount: 48,
  totalAluCount: 31,
  totalWeightKg: 1.48,
};

const USER_APP_URL = '/app';
const ADMIN_APP_URL = '/admin/dashboard';

const MAP_CENTER: [number, number] = [-7.5589, 110.8562];

export const LandingPage: React.FC = () => {
  const router = useRouter();
  const { isStandalone } = usePwaInstall();
  const [depositModalOpen, setDepositModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'app' | 'machine' | 'impact'>('app');
  const [liveMachines, setLiveMachines] = useState<LiveRvmNode[]>([]);
  const [selectedMachine, setSelectedMachine] = useState<LiveRvmNode | null>(null);

  const handleOpenStartDeposit = () => {
    if (isStandalone) {
      router.push(USER_APP_URL);
      return;
    }
    setDepositModalOpen(true);
  };

  useEffect(() => {
    void fetchPublicMachines()
      .then((dtos) => {
        const mapped: LiveRvmNode[] = dtos.map((m) => {
          const petPercent = m.petCapacity > 0 ? Math.min(100, Math.round((m.petCount / m.petCapacity) * 100)) : 0;
          const aluPercent = m.aluCapacity > 0 ? Math.min(100, Math.round((m.aluCount / m.aluCapacity) * 100)) : 0;
          const cupPercent = m.cupCapacity > 0 ? Math.min(100, Math.round((m.cupCount / m.cupCapacity) * 100)) : 0;
          const maxPct = Math.max(petPercent, aluPercent, cupPercent);
          const status: LiveRvmNode['status'] =
            m.status === 'maintenance' || m.status === 'offline'
              ? 'offline'
              : m.status === 'warning' || maxPct >= 80
                ? 'warning'
                : 'online';
          const statusLabel =
            status === 'offline'
              ? m.status === 'maintenance'
                ? 'Maintenance'
                : 'Offline'
              : status === 'warning'
                ? `Hampir Penuh (${maxPct}%)`
                : 'Siap Digunakan';

          return {
            id: m.machineCode,
            code: m.machineCode,
            name: m.name,
            location: m.address || m.zone,
            lat: m.lat,
            lng: m.lng,
            status,
            statusLabel,
            petPercent,
            aluPercent,
            cupPercent,
            hours: m.operatingHours,
          };
        });
        setLiveMachines(mapped);
        setSelectedMachine((prev) =>
          prev ? mapped.find((item) => item.id === prev.id) ?? mapped[0] ?? null : mapped[0] ?? null
        );
      })
      .catch(console.error);
  }, []);

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markersRef = useRef<{ [id: string]: L.Marker }>({});

  // Initialize Leaflet Live Map
  useEffect(() => {
    let cancelled = false;
    let invalidateTimer: ReturnType<typeof setTimeout> | null = null;

    const initOrUpdateMap = async () => {
      if (!mapContainerRef.current) return;
      const leaflet = (await import('leaflet')).default;
      if (cancelled || !mapContainerRef.current) return;

      if (!mapInstanceRef.current) {
        const container = mapContainerRef.current as HTMLDivElement & { _leaflet_id?: number };
        if (container._leaflet_id) {
          delete container._leaflet_id;
        }

        const map = leaflet.map(mapContainerRef.current, {
          center: MAP_CENTER,
          zoom: 16,
          zoomControl: false,
          attributionControl: false,
        });

        leaflet
          .tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
            maxZoom: 19,
          })
          .addTo(map);

        leaflet.control.zoom({ position: 'topright' }).addTo(map);

        mapInstanceRef.current = map;
      }

      const map = mapInstanceRef.current;

      // Remove old markers
      Object.values(markersRef.current).forEach((m) => m.remove());
      markersRef.current = {};

      // Create custom live radar pulse markers
      liveMachines.forEach((machine) => {
        const isSelected = selectedMachine?.id === machine.id;

        const customIcon = leaflet.divIcon({
          className: 'custom-rvm-live-pin',
          html: `
            <div class="rvm-live-marker ${isSelected ? 'selected' : ''}">
              <div class="rvm-live-pulse ${machine.status}"></div>
              <div class="rvm-live-dot ${machine.status}">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"></path>
                </svg>
              </div>
            </div>
          `,
          iconSize: [44, 44],
          iconAnchor: [22, 22],
        });

        const marker = leaflet
          .marker([machine.lat, machine.lng], { icon: customIcon })
          .addTo(map)
          .bindTooltip(
            `<b>${machine.name}</b><br/><span style="font-size:11px;color:${
              machine.status === 'online'
                ? '#2E959F'
                : machine.status === 'warning'
                ? '#D97706'
                : '#DC2626'
            }">● ${machine.statusLabel}</span>`,
            { direction: 'top', offset: [0, -14] }
          )
          .on('click', () => {
            setSelectedMachine(machine);
            map.flyTo([machine.lat, machine.lng], 17, { duration: 0.8 });
          });

        markersRef.current[machine.id] = marker;
      });

      invalidateTimer = setTimeout(() => {
        map.invalidateSize();
      }, 200);
    };

    initOrUpdateMap();

    return () => {
      cancelled = true;
      if (invalidateTimer) clearTimeout(invalidateTimer);
    };
  }, [liveMachines, selectedMachine]);

  useEffect(() => {
    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  const handleSelectNode = (machine: LiveRvmNode) => {
    setSelectedMachine(machine);
    if (mapInstanceRef.current) {
      mapInstanceRef.current.flyTo([machine.lat, machine.lng], 17, { duration: 0.8 });
    }
  };

  const handleResetMap = () => {
    if (mapInstanceRef.current) {
      mapInstanceRef.current.flyTo(MAP_CENTER, 16, { duration: 0.8 });
    }
  };

  return (
    <div className="sirkula-landing min-h-screen bg-white text-[#082F49] flex flex-col font-sans selection:bg-[#72D98D]/30 selection:text-[#004DA1]">
      {/* 1. Top Announcement Header Strip */}
      <div className="bg-[#062033] text-[#72D98D] text-xs py-2 px-4 border-b border-[#0E3854]">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-1 text-center sm:text-left">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[#72D98D] animate-pulse"></span>
            <span className="font-mono font-bold tracking-wider text-[11px] uppercase text-[#72D98D]">
              Sirkula Intelligence
            </span>
            <span className="hidden md:inline text-slate-500">·</span>
            <span className="hidden md:inline text-slate-200 text-[11px]">
              Material Intelligence Berbasis AIoT untuk Pemulihan &amp; Keterlacakan Kemasan Minuman
            </span>
          </div>
          <div className="flex items-center gap-2 font-mono text-[10px] text-slate-300">
            <span className="bg-[#0472A2]/30 text-[#72D98D] px-2 py-0.5 rounded border border-[#2E959F]/60">
              Ekosistem Terbuka
            </span>
            <span>Ekonomi Sirkular Publik</span>
          </div>
        </div>
      </div>

      {/* 2. Sticky Navbar */}
      <header className="sticky top-0 bg-white/95 backdrop-blur-md border-b border-slate-200/80 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          {/* Brand */}
          <Link href="/" className="flex items-center">
            <img
              src="/logo/sirkula-logo-full.svg"
              alt="Sirkula"
              className="h-10 sm:h-11 w-auto object-contain"
            />
          </Link>

          {/* Navigation Links */}
          <nav className="hidden lg:flex items-center gap-6 text-xs font-semibold text-slate-600">
            <a href="#solusi" className="hover:text-[#0472A2] transition">Solusi</a>
            <a href="#fitur" className="hover:text-[#0472A2] transition">Fitur Unggulan</a>
            <a href="#cara-kerja" className="hover:text-[#0472A2] transition">Cara Kerja</a>
            <a href="#lokasi" className="hover:text-[#0472A2] transition flex items-center gap-1 text-[#0472A2] font-bold">
              <span className="w-2 h-2 rounded-full bg-[#50B799] animate-ping"></span> Live Map RVM
            </a>
            <a href="#faq" className="hover:text-[#0472A2] transition">FAQ</a>
          </nav>

          {/* User App Action CTA */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleOpenStartDeposit}
              className="bg-gradient-to-r from-[#2E959F] via-[#0472A2] to-[#004DA1] hover:brightness-110 text-white px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-sm active:scale-95 cursor-pointer"
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span>Mulai Setor Kemasan</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </header>

      {/* 3. Hero Section */}
      <section className="relative overflow-hidden py-16 lg:py-24 bg-gradient-to-b from-[#EAF8F2]/60 via-white to-[#F4F9FB] border-b border-slate-200/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-6">
          {/* Hero Title */}
          <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black text-[#082F49] tracking-tight max-w-4xl mx-auto leading-tight">
            Ubah Kemasan Minuman Bekas Menjadi{' '}
            <span className="bg-gradient-to-r from-[#2E959F] via-[#0472A2] to-[#004DA1] bg-clip-text text-transparent">
              Reward Digital
            </span>{' '}
            Bernilai Nyata.
          </h1>

          {/* Hero Subtitle */}
          <p className="text-sm sm:text-base text-slate-600 max-w-2xl mx-auto leading-relaxed">
            SIRKULA mentransformasikan pemulihan dan keterlacakan kemasan melalui{' '}
            <strong>Smart Reverse Vending Machine (RVM)</strong> yang dilengkapi Computer Vision dan sensor timbangan presisi. Cukup masukkan botol PET atau kaleng kosong, dan dapatkan poin hadiah seketika langsung ke ponsel Anda.
          </p>

          {/* Clean User CTAs */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-3">
            <button
              type="button"
              onClick={handleOpenStartDeposit}
              className="w-full sm:w-auto bg-gradient-to-r from-[#2E959F] via-[#0472A2] to-[#004DA1] hover:brightness-110 text-white px-7 py-3.5 rounded-2xl text-xs font-extrabold shadow-lg shadow-[#0472A2]/25 transition flex items-center justify-center gap-2 cursor-pointer"
            >
              <Smartphone className="w-4 h-4" /> Buka Aplikasi Web Pengguna
            </button>
            <a
              href="#lokasi"
              className="w-full sm:w-auto bg-white border border-slate-200 hover:bg-[#F4F9FB] text-[#082F49] px-6 py-3.5 rounded-2xl text-xs font-bold transition flex items-center justify-center gap-2 shadow-xs"
            >
              <Radio className="w-4 h-4 text-[#0472A2]" /> Pantau Live Telemetri Mesin
            </a>
          </div>
        </div>
      </section>

      {/* 4. Fitur Interaktif Showcase */}
      <section id="fitur" className="py-16 bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <span className="text-xs font-mono font-bold uppercase tracking-wider text-[#0472A2]">
              Pengalaman Pengguna
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#082F49]">
              Kemudahan Penyetoran Dalam Genggaman
            </h2>
            <p className="text-xs sm:text-sm text-slate-600">
              Dirancang dengan antarmuka mobile yang intuitif, cepat, dan ramah pengguna tanpa memerlukan proses pendaftaran yang rumit.
            </p>
          </div>

          {/* Tab Switcher */}
          <div className="flex justify-center">
            <div className="bg-slate-100 p-1.5 rounded-2xl flex items-center gap-1.5 border border-slate-200 max-w-md sm:max-w-xl w-full">
              <button
                onClick={() => setActiveTab('app')}
                className={`flex-1 py-2.5 px-3 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 ${
                  activeTab === 'app'
                    ? 'bg-white text-[#0472A2] shadow-sm border border-[#2E959F]/25'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Smartphone className="w-4 h-4" />
                <span>Aplikasi Pengguna</span>
              </button>
              <button
                onClick={() => setActiveTab('machine')}
                className={`flex-1 py-2.5 px-3 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 ${
                  activeTab === 'machine'
                    ? 'bg-white text-[#0472A2] shadow-sm border border-[#2E959F]/25'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Cpu className="w-4 h-4" />
                <span>Mesin Smart RVM</span>
              </button>
              <button
                onClick={() => setActiveTab('impact')}
                className={`flex-1 py-2.5 px-3 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 ${
                  activeTab === 'impact'
                    ? 'bg-white text-[#0472A2] shadow-sm border border-[#2E959F]/25'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Leaf className="w-4 h-4" />
                <span>Dampak Daur Ulang</span>
              </button>
            </div>
          </div>

          {/* Tab Content Display */}
          <div className="bg-[#F4F9FB] border border-slate-200 rounded-3xl p-6 sm:p-8">
            {activeTab === 'app' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                <div className="lg:col-span-5 space-y-4 text-left">
                  <h3 className="text-xl sm:text-2xl font-black text-[#082F49]">
                    Satu Aplikasi untuk Semua Kebutuhan Penyetoran
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Aplikasi mobile Sirkula hadir tanpa beban aplikasi berat. Anda dapat mengaksesnya langsung melalui peramban ponsel pintar Anda:
                  </p>
                  <ul className="space-y-2.5 text-xs text-slate-700">
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-[#2E959F] shrink-0 mt-0.5" />
                      <span><strong>Pindai QR Mesin:</strong> Buka sesi penyetoran secara aman hanya dalam satu detik melalui kamera bawaan ponsel.</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-[#2E959F] shrink-0 mt-0.5" />
                      <span><strong>Peta RVM Google Maps:</strong> Temukan mesin RVM aktif terdekat lengkap dengan estimasi jarak jalan kaki dan jam operasional.</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-[#2E959F] shrink-0 mt-0.5" />
                      <span><strong>Dompet Poin &amp; Katalog Hadiah:</strong> Kumpulkan saldo koin sirkula dan tukarkan langsung dengan voucher pulsa, token listrik, saldo dompet digital, atau diskon merchant favorit.</span>
                    </li>
                  </ul>
                  <div className="pt-2">
                    <Link
                      href={USER_APP_URL}
                      className="inline-flex items-center gap-2 bg-[#0472A2] hover:bg-[#004DA1] text-white px-5 py-3 rounded-xl text-xs font-bold transition shadow-sm"
                    >
                      Buka Aplikasi Pengguna <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>

                {/* Simulated Phone Frame (Authentic Sirkula User App Preview) */}
                <div className="lg:col-span-7 flex justify-center">
                  <div className="w-full max-w-[348px] bg-[#0F172A] p-2.5 rounded-[2.6rem] shadow-[0_24px_60px_-15px_rgba(8,47,73,0.35)] border-[3px] border-slate-700/80 select-none">
                    <div className="bg-[#F4F9FB] rounded-[2.05rem] overflow-hidden flex flex-col text-left border border-slate-200/30">
                      {/* Phone Status Bar + Dynamic Island */}
                      <div className="px-5 pt-2.5 pb-1.5 flex items-center justify-between bg-[#F4F9FB]">
                        <span className="text-[10px] font-bold text-[#082F49] tracking-tight">09:41</span>
                        <div className="w-16 h-3.5 bg-[#0F172A] rounded-full" />
                        <div className="flex items-center gap-1 text-[#082F49]">
                          <div className="flex items-end gap-[1.5px] h-2.5">
                            <span className="w-[2px] h-1 bg-[#082F49] rounded-full" />
                            <span className="w-[2px] h-1.5 bg-[#082F49] rounded-full" />
                            <span className="w-[2px] h-2 bg-[#082F49] rounded-full" />
                            <span className="w-[2px] h-2.5 bg-[#082F49] rounded-full" />
                          </div>
                          <div className="w-4 h-2 border border-[#082F49]/70 rounded-[3px] p-[1px] flex items-center">
                            <div className="w-full h-full bg-[#082F49] rounded-[1px]" />
                          </div>
                        </div>
                      </div>

                      {/* App Screen Content (Matches /app HomePage) */}
                      <div className="px-3.5 pt-2 pb-5 space-y-3">
                        {/* 1. Mobile App Top Greeting */}
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <img
                              src={HERO_PREVIEW_USER.avatarUrl}
                              alt={HERO_PREVIEW_USER.name}
                              className="w-9 h-9 rounded-full border-2 border-[#0472A2]/20 object-cover shrink-0"
                            />
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className="text-xs font-bold text-[#082F49] truncate">
                                  Halo, {HERO_PREVIEW_USER.name.split(' ')[0]}!
                                </span>
                                <span className="text-[9px] font-semibold bg-[#E6F5F8] text-[#0472A2] px-1.5 py-0.5 rounded-full shrink-0">
                                  Member
                                </span>
                              </div>
                              <p className="text-[10px] text-[#5A7184] truncate">
                                Siap memulihkan kemasan hari ini?
                              </p>
                            </div>
                          </div>

                          <div className="w-8 h-8 rounded-full bg-white border border-[#DCE6EC] flex items-center justify-center text-[#5A7184] shadow-2xs shrink-0">
                            <Bell className="w-3.5 h-3.5" />
                          </div>
                        </div>

                        {/* 2. Branded Points Wallet Card */}
                        <div className="bg-gradient-to-br from-[#2E959F] via-[#0472A2] to-[#004DA1] text-white rounded-2xl p-3.5 shadow-sm space-y-2.5">
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] font-medium text-[#D2F4EA] flex items-center gap-1.5">
                              <Coins className="w-3.5 h-3.5 text-[#72D98D]" /> Saldo Poin Sirkula
                            </span>
                            <span className="text-[9px] bg-[#063B5B]/60 text-[#72D98D] px-2 py-0.5 rounded-full font-mono border border-[#72D98D]/25">
                              {HERO_PREVIEW_USER.id}
                            </span>
                          </div>

                          <div className="flex items-baseline gap-1.5">
                            <span className="text-2xl font-black font-mono tracking-tight text-white">
                              {formatNumber(HERO_PREVIEW_USER.pointsBalance)}
                            </span>
                            <span className="text-[11px] font-semibold text-[#D2F4EA]">Poin Aktif</span>
                          </div>

                          <div className="grid grid-cols-2 gap-2 pt-2 border-t border-white/15">
                            <div className="bg-white text-[#063B5B] py-1.5 px-2 rounded-xl text-[10px] font-bold flex items-center justify-center gap-1 shadow-2xs">
                              <Gift className="w-3.5 h-3.5 text-[#0472A2]" />
                              <span>Tukar Reward</span>
                            </div>
                            <div className="bg-[#063B5B]/60 text-white py-1.5 px-2 rounded-xl text-[10px] font-semibold flex items-center justify-center gap-1">
                              <History className="w-3.5 h-3.5" />
                              <span>Riwayat Poin</span>
                            </div>
                          </div>
                        </div>

                        {/* 3. Primary Mobile Action: Setor Kemasan CTA */}
                        <div className="bg-white rounded-2xl p-3 flex items-center justify-between gap-2.5 border border-[#2E959F]/30 shadow-2xs">
                          <div className="space-y-0.5 min-w-0">
                            <span className="text-[9px] font-bold text-[#0472A2] uppercase tracking-wider block">
                              Aksi Penyetoran
                            </span>
                            <div className="text-xs font-bold text-[#082F49]">Setor di Mesin RVM</div>
                            <p className="text-[9.5px] text-[#5A7184] leading-snug">
                              Pindai QR pada layar Smart RVM untuk inisiasi sesi setor botol &amp; kaleng.
                            </p>
                          </div>
                          <div className="bg-[#0472A2] text-white px-2.5 py-2 rounded-xl flex items-center gap-1 text-[10px] font-bold shadow-2xs shrink-0">
                            <QrCode className="w-3.5 h-3.5" />
                            <span>Scan QR</span>
                          </div>
                        </div>

                        {/* 4. Stat Grid: Kontribusi Anda */}
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between px-0.5">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-[#5A7184]">
                              Kontribusi Anda
                            </span>
                            <span className="text-[10px] font-semibold text-[#0472A2] flex items-center gap-0.5">
                              Lihat Dampak <ChevronRight className="w-3 h-3" />
                            </span>
                          </div>

                          <div className="grid grid-cols-3 gap-1.5">
                            <div className="bg-white border border-[#DCE6EC] rounded-xl p-2 text-center shadow-2xs">
                              <span className="text-sm font-black font-mono text-[#082F49] block">
                                {HERO_PREVIEW_USER.totalPetCount}
                              </span>
                              <span className="text-[9.5px] text-[#5A7184] font-medium">Botol PET</span>
                            </div>
                            <div className="bg-white border border-[#DCE6EC] rounded-xl p-2 text-center shadow-2xs">
                              <span className="text-sm font-black font-mono text-[#082F49] block">
                                {HERO_PREVIEW_USER.totalAluCount}
                              </span>
                              <span className="text-[9.5px] text-[#5A7184] font-medium">Kaleng Alu</span>
                            </div>
                            <div className="bg-white border border-[#DCE6EC] rounded-xl p-2 text-center shadow-2xs">
                              <span className="text-sm font-black font-mono text-[#082F49] block">
                                {formatWeightKg(HERO_PREVIEW_USER.totalWeightKg)}
                              </span>
                              <span className="text-[9.5px] text-[#5A7184] font-medium">Total Berat</span>
                            </div>
                          </div>
                        </div>

                        {/* 5. Recent Activity Preview */}
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between px-0.5">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-[#5A7184]">
                              Aktivitas Terakhir
                            </span>
                            <span className="text-[10px] font-semibold text-[#0472A2]">Semua</span>
                          </div>

                          <div className="space-y-1.5">
                            <div className="bg-white border border-[#DCE6EC] rounded-xl p-2.5 flex items-center justify-between gap-2 shadow-2xs">
                              <div className="flex items-center gap-2 min-w-0">
                                <div className="w-8 h-8 rounded-lg bg-[#E6F5F8] text-[#0472A2] flex items-center justify-center font-bold font-mono text-[10px] shrink-0">
                                  PET
                                </div>
                                <div className="min-w-0">
                                  <div className="text-[11px] font-bold text-[#082F49] truncate">
                                    Botol Plastik PET
                                  </div>
                                  <span className="text-[9px] text-[#5A7184] block truncate">
                                    Perpustakaan Pusat UNS · 14 Nov 2026, 18.15
                                  </span>
                                </div>
                              </div>
                              <div className="text-right shrink-0">
                                <span className="text-[11px] font-bold font-mono text-[#0472A2] block">
                                  +10 Poin
                                </span>
                                <span className="text-[9px] text-[#5A7184] flex items-center justify-end gap-0.5">
                                  <CheckCircle2 className="w-2.5 h-2.5 text-[#0472A2]" /> Diterima
                                </span>
                              </div>
                            </div>

                            <div className="bg-white border border-[#DCE6EC] rounded-xl p-2.5 flex items-center justify-between gap-2 shadow-2xs">
                              <div className="flex items-center gap-2 min-w-0">
                                <div className="w-8 h-8 rounded-lg bg-[#E6F5F8] text-[#0472A2] flex items-center justify-center font-bold font-mono text-[10px] shrink-0">
                                  ALU
                                </div>
                                <div className="min-w-0">
                                  <div className="text-[11px] font-bold text-[#082F49] truncate">
                                    Kaleng Aluminium
                                  </div>
                                  <span className="text-[9px] text-[#5A7184] block truncate">
                                    Perpustakaan Pusat UNS · 14 Nov 2026, 18.14
                                  </span>
                                </div>
                              </div>
                              <div className="text-right shrink-0">
                                <span className="text-[11px] font-bold font-mono text-[#0472A2] block">
                                  +20 Poin
                                </span>
                                <span className="text-[9px] text-[#5A7184] flex items-center justify-end gap-0.5">
                                  <CheckCircle2 className="w-2.5 h-2.5 text-[#0472A2]" /> Diterima
                                </span>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Solid Native Mobile Tab Bar (Matches AppLayout BottomNav) */}
                      <div className="bg-white border-t border-[#DCE6EC] px-3 pt-1 pb-2 shadow-[0_-4px_16px_rgba(0,0,0,0.04)]">
                        <div className="flex items-center justify-between h-12">
                          <div className="flex-1 flex flex-col items-center justify-center text-[#0472A2] font-bold">
                            <Home className="w-4 h-4 mb-0.5" />
                            <span className="text-[9px] leading-none">Beranda</span>
                          </div>
                          <div className="flex-1 flex flex-col items-center justify-center text-slate-500">
                            <MapPin className="w-4 h-4 mb-0.5" />
                            <span className="text-[9px] font-medium leading-none">Lokasi</span>
                          </div>
                          <div className="flex-1 flex flex-col items-center justify-center relative">
                            <div className="relative -top-3.5 flex flex-col items-center">
                              <div className="w-11 h-11 rounded-full flex items-center justify-center shadow-md ring-4 ring-white bg-gradient-to-br from-[#2E959F] via-[#0472A2] to-[#004DA1] text-white">
                                <QrCode className="w-5 h-5 stroke-[2.2]" />
                              </div>
                              <span className="text-[9px] font-extrabold tracking-wider mt-0.5 uppercase leading-none text-[#063B5B]">
                                SETOR
                              </span>
                            </div>
                          </div>
                          <div className="flex-1 flex flex-col items-center justify-center text-slate-500">
                            <Gift className="w-4 h-4 mb-0.5" />
                            <span className="text-[9px] font-medium leading-none">Reward</span>
                          </div>
                          <div className="flex-1 flex flex-col items-center justify-center text-slate-500">
                            <User className="w-4 h-4 mb-0.5" />
                            <span className="text-[9px] font-medium leading-none">Akun</span>
                          </div>
                        </div>
                        <div className="flex justify-center pt-1">
                          <div className="w-24 h-1 rounded-full bg-slate-300" />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'machine' && (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 text-left">
                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
                  <div className="w-10 h-10 rounded-xl bg-[#E6F5F8] text-[#0472A2] flex items-center justify-center font-bold">
                    <ShieldCheck className="w-5 h-5" />
                  </div>
                  <h4 className="text-base font-bold text-[#082F49]">Port Inspeksi Cerdas</h4>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Lubang masukan kemasan dilengkapi sensor proximity dan shutter pelindung otomatis. Memastikan kemasan dimasukkan satu per satu secara teratur dan aman.
                  </p>
                </div>

                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
                  <div className="w-10 h-10 rounded-xl bg-[#E6F5F8] text-[#2E959F] flex items-center justify-center font-bold">
                    <Cpu className="w-5 h-5" />
                  </div>
                  <h4 className="text-base font-bold text-[#082F49]">Sensor Multi-Modal</h4>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Pengenalan visual dengan model AI MobileNetV3 dipadukan load cell presisi tinggi untuk memverifikasi bentuk botol dan bobot kosong kemasan secara instan.
                  </p>
                </div>

                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
                  <div className="w-10 h-10 rounded-xl bg-[#EAF8F2] text-[#004DA1] flex items-center justify-center font-bold">
                    <Recycle className="w-5 h-5" />
                  </div>
                  <h4 className="text-base font-bold text-[#082F49]">Servo Pemilah Otomatis</h4>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Diverter bermotor mengarahkan botol plastik PET ke wadah PET, kaleng aluminium ke wadah kaleng, dan mengembalikan objek anomali/berisi air ke pintu keluar.
                  </p>
                </div>
              </div>
            )}

            {activeTab === 'impact' && (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 text-left">
                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
                  <div className="w-10 h-10 rounded-xl bg-[#E6F5F8] text-[#0472A2] flex items-center justify-center font-bold">
                    <TrendingUp className="w-5 h-5" />
                  </div>
                  <h4 className="text-base font-bold text-[#082F49]">Kualitas Daur Ulang Tinggi</h4>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Pemisahan dari sumber menjaga kemurnian material tanpa tercampur minyak atau sampah organik, menghasilkan harga jual kembali material daur ulang yang maksimal.
                  </p>
                </div>

                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
                  <div className="w-10 h-10 rounded-xl bg-[#E6F5F8] text-[#2E959F] flex items-center justify-center font-bold">
                    <Boxes className="w-5 h-5" />
                  </div>
                  <h4 className="text-base font-bold text-[#082F49]">Keterlacakan Rantai Pasok</h4>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Setiap kilogram kemasan yang terkumpul memiliki audit jejak digital lengkap dari titik pengembalian pengguna hingga penyaluran ke industri daur ulang resmi.
                  </p>
                </div>

                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
                  <div className="w-10 h-10 rounded-xl bg-[#EAF8F2] text-[#004DA1] flex items-center justify-center font-bold">
                    <Award className="w-5 h-5" />
                  </div>
                  <h4 className="text-base font-bold text-[#082F49]">Insentif Nyata Bagi Masyarakat</h4>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Mengubah kesadaran lingkungan menjadi kebiasaan harian yang menguntungkan bagi semua orang melalui skema reward yang adil dan transparan.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 5. 4 Pilar Keunggulan Sirkula */}
      <section id="solusi" className="py-16 bg-[#F4F9FB] border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <span className="text-xs font-mono font-bold uppercase tracking-wider text-[#0472A2]">
              Pondasi Solusi
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#082F49]">
              4 Pilar Integritas Sirkula Intelligence
            </h2>
            <p className="text-xs sm:text-sm text-slate-600">
              Menjawab tantangan kegagalan daur ulang konvensional melalui otomasi cerdas dan verifikasi transparan.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-left">
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
              <div className="w-9 h-9 rounded-xl bg-[#E6F5F8] text-[#0472A2] flex items-center justify-center font-mono font-bold text-xs">
                01
              </div>
              <h3 className="text-sm font-bold text-slate-900">Verifikasi Multi-Modal</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Klasifikasi kecerdasan buatan dipadukan dengan pembacaan sensor bobot untuk memastikan jenis kemasan botol PET atau kaleng aluminium secara presisi.
              </p>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
              <div className="w-9 h-9 rounded-xl bg-[#EAF8F2] text-[#2E959F] flex items-center justify-center font-mono font-bold text-xs">
                02
              </div>
              <h3 className="text-sm font-bold text-slate-900">Pencegahan Kontaminasi</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Secara otomatis menolak botol yang masih terisi cairan atau benda asing untuk mencegah pembusukan dan kerusakan mesin di dalam kompartemen penampungan.
              </p>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
              <div className="w-9 h-9 rounded-xl bg-[#E6F5F8] text-[#0472A2] flex items-center justify-center font-mono font-bold text-xs">
                03
              </div>
              <h3 className="text-sm font-bold text-slate-900">Reward Instan &amp; Aman</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Poin digital diterbitkan secara langsung ke akun pengguna dengan sistem pencatatan anti-klaim ganda yang menjamin kepastian perolehan reward.
              </p>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
              <div className="w-9 h-9 rounded-xl bg-[#E8F0FA] text-[#004DA1] flex items-center justify-center font-mono font-bold text-xs">
                04
              </div>
              <h3 className="text-sm font-bold text-slate-900">Keterlacakan Rantai Pasok</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Setiap kemasan tercatat dalam data batch terpadu, memudahkan pelaporan keberlanjutan dan penyaluran langsung ke pabrik daur ulang.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 6. 5 Tahap Alur Penyetoran (Visual Connected Timeline) */}
      <section id="cara-kerja" className="py-20 bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          {/* Header Timeline */}
          <div className="text-center max-w-2xl mx-auto space-y-2.5">
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-[#082F49] tracking-tight">
              Timeline 5 Langkah Menyetor di Smart RVM
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 max-w-xl mx-auto leading-relaxed">
              Dari pemindaian awal hingga poin cair ke dompet digital—proses instan, higienis, dan terverifikasi otomatis dalam tempo kurang dari 30 detik.
            </p>
          </div>

          {/* Desktop Connected Horizontal Timeline (>= lg screens) */}
          <div className="hidden lg:block relative pt-4 pb-2">
            {/* Continuous Progress Tracker Line */}
            <div className="absolute top-12 left-16 right-16 h-1 bg-slate-100 rounded-full -z-0">
              <div className="h-full bg-gradient-to-r from-[#72D98D] via-[#2E959F] to-[#004DA1] rounded-full" />
            </div>

            <div className="grid grid-cols-5 gap-4 relative z-10 text-center">
              {[
                {
                  step: '01',
                  time: '~3 dtk',
                  title: 'Pindai QR Sesi',
                  tag: 'Otentikasi ESP32',
                  icon: QrCode,
                  desc: 'Buka scanner pada aplikasi web, lalu pindai kode QR dinamis di layar mesin Smart RVM untuk menghubungkan sesi Anda.',
                  highlight: 'Koneksi MQTT 120ms',
                },
                {
                  step: '02',
                  time: '~5 dtk',
                  title: 'Masukkan Kemasan',
                  tag: 'Feeder Sensor Aktif',
                  icon: Recycle,
                  desc: 'Setelah penutup feeder terbuka otomatis, masukkan botol plastik PET atau kaleng aluminium kosong satu per satu.',
                  highlight: 'Deteksi Optik IR',
                },
                {
                  step: '03',
                  time: '~2 dtk',
                  title: 'Inspeksi AI & Bobot',
                  tag: 'MobileNetV3 + HX711',
                  icon: Cpu,
                  desc: 'Kamera AI memeriksa material kemasan, sementara sensor load cell memastikan botol bebas dari residu cairan.',
                  highlight: 'Akurasi 99.4% & Anti-Cairan',
                },
                {
                  step: '04',
                  time: 'Otomatis',
                  title: 'Pemisahan Otomatis',
                  tag: 'Dual Flap Sorter',
                  icon: Layers,
                  desc: 'Mekanisme diverter servo otomatis mengarahkan kemasan ke wadah material yang sesuai tanpa tercampur.',
                  highlight: 'Sortir Terpilah Bersih',
                },
                {
                  step: '05',
                  time: 'Instan',
                  title: 'Klaim Poin Reward',
                  tag: 'Ledger Atomik',
                  icon: Coins,
                  desc: 'Poin reward langsung diterbitkan ke dompet digital akun Anda secara real-time dan siap ditukarkan dengan beragam voucher.',
                  highlight: '+10 / +20 Poin per Unit',
                },
              ].map((s) => (
                <div key={s.step} className="group flex flex-col items-center">
                  {/* Step Node Pin with Pulse Ring */}
                  <div className="relative">
                    <div className="w-16 h-16 rounded-full bg-white border-2 border-[#2E959F] shadow-md flex items-center justify-center text-[#0472A2] transition-all duration-300 group-hover:scale-110 group-hover:border-[#0472A2] group-hover:shadow-[#2E959F]/25 group-hover:shadow-lg">
                      <s.icon className="w-6 h-6 text-[#0472A2]" />
                    </div>
                    <span className="absolute -top-2 -right-1 px-2 py-0.5 rounded-full bg-[#0472A2] text-white font-mono text-[10px] font-bold shadow-sm">
                      {s.step}
                    </span>
                  </div>

                  {/* Duration Badge */}
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#E6F5F8] text-[#063B5B] text-[10px] font-mono font-bold border border-[#2E959F]/25 mt-3 shadow-2xs">
                    <Clock className="w-2.5 h-2.5 text-[#0472A2]" />
                    {s.time}
                  </span>

                  {/* Step Card Content */}
                  <div className="mt-4 w-full p-4 rounded-2xl bg-[#F4F9FB] border border-slate-200 hover:border-[#2E959F]/60 hover:bg-white hover:shadow-md transition-all duration-200 text-left flex flex-col justify-between h-[215px]">
                    <div>
                      <span className="text-[10px] font-mono uppercase tracking-wider font-bold text-[#0472A2]">
                        {s.tag}
                      </span>
                      <h4 className="text-sm font-bold text-[#082F49] mt-1">{s.title}</h4>
                      <p className="text-[11px] text-slate-600 leading-relaxed mt-2">{s.desc}</p>
                    </div>

                    <div className="pt-2.5 border-t border-slate-200/80 flex items-center gap-1.5 text-[11px] font-semibold text-[#0472A2]">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#2E959F] shrink-0" />
                      <span>{s.highlight}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Mobile & Tablet Vertical Connected Timeline (< lg screens) */}
          <div className="block lg:hidden relative pl-6 sm:pl-8 space-y-6 text-left">
            {/* Vertical Connecting Track Line */}
            <div className="absolute top-4 bottom-4 left-3 sm:left-4 w-0.5 bg-gradient-to-b from-[#72D98D] via-[#2E959F] to-[#004DA1] rounded-full" />

            {[
              {
                step: '01',
                time: '~3 dtk',
                title: 'Pindai QR Sesi',
                tag: 'Otentikasi ESP32',
                icon: QrCode,
                desc: 'Buka scanner pada aplikasi web, lalu pindai kode QR dinamis di layar mesin Smart RVM untuk menghubungkan sesi Anda.',
                highlight: 'Koneksi MQTT 120ms',
              },
              {
                step: '02',
                time: '~5 dtk',
                title: 'Masukkan Kemasan',
                tag: 'Feeder Sensor Aktif',
                icon: Recycle,
                desc: 'Setelah penutup feeder terbuka otomatis, masukkan botol plastik PET atau kaleng aluminium kosong satu per satu.',
                highlight: 'Deteksi Optik IR',
              },
              {
                step: '03',
                time: '~2 dtk',
                title: 'Inspeksi AI & Bobot',
                tag: 'MobileNetV3 + HX711',
                icon: Cpu,
                desc: 'Kamera AI memeriksa material kemasan, sementara sensor load cell memastikan botol bebas dari residu cairan.',
                highlight: 'Akurasi 99.4% & Anti-Cairan',
              },
              {
                step: '04',
                time: 'Otomatis',
                title: 'Pemisahan Otomatis',
                tag: 'Dual Flap Sorter',
                icon: Layers,
                desc: 'Mekanisme diverter servo otomatis mengarahkan kemasan ke wadah material yang sesuai tanpa tercampur.',
                highlight: 'Sortir Terpilah Bersih',
              },
              {
                step: '05',
                time: 'Instan',
                title: 'Klaim Poin Reward',
                tag: 'Ledger Atomik',
                icon: Coins,
                desc: 'Poin reward langsung diterbitkan ke dompet digital akun Anda secara real-time dan siap ditukarkan dengan beragam voucher.',
                highlight: '+10 / +20 Poin per Unit',
              },
            ].map((s) => (
              <div key={s.step} className="relative group">
                {/* Node circle on the vertical line */}
                <div className="absolute -left-[30px] sm:-left-[38px] top-3 w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-white border-2 border-[#2E959F] shadow flex items-center justify-center text-[#0472A2] z-10">
                  <s.icon className="w-4 h-4 text-[#0472A2]" />
                </div>

                {/* Card */}
                <div className="p-4 sm:p-5 rounded-2xl bg-[#F4F9FB] border border-slate-200 hover:bg-white hover:border-[#2E959F]/60 hover:shadow-md transition-all space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-2 py-0.5 rounded-full bg-[#0472A2] text-white font-mono text-[10px] font-bold">
                      LANGKAH {s.step}
                    </span>
                    <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[#063B5B] font-bold bg-[#E6F5F8] px-2 py-0.5 rounded border border-[#2E959F]/25">
                      <Clock className="w-3 h-3 text-[#0472A2]" /> {s.time}
                    </span>
                  </div>

                  <div>
                    <span className="text-[10px] font-mono text-[#0472A2] font-bold uppercase tracking-wider">
                      {s.tag}
                    </span>
                    <h4 className="text-sm font-bold text-[#082F49] mt-0.5">{s.title}</h4>
                  </div>

                  <p className="text-xs text-slate-600 leading-relaxed">{s.desc}</p>

                  <div className="pt-2 border-t border-slate-200/80 flex items-center gap-1.5 text-xs font-semibold text-[#0472A2]">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#2E959F] shrink-0" />
                    <span>{s.highlight}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Timeline Summary & Callout Strip */}
          <div className="rounded-2xl border border-[#2E959F]/30 bg-gradient-to-r from-[#EAF8F2]/80 to-[#E6F5F8]/80 p-4 sm:p-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left shadow-xs">
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#2E959F] to-[#0472A2] text-white flex items-center justify-center shrink-0 shadow-sm">
                <Sparkles className="w-5 h-5 text-[#72D98D]" />
              </div>
              <div>
                <h4 className="text-xs sm:text-sm font-bold text-[#082F49]">
                  Total Siklus Rata-rata Hanya &lt; 30 Detik
                </h4>
                <p className="text-[11px] sm:text-xs text-slate-600">
                  Layanan terbuka untuk umum setiap hari tanpa perlu pemilahan manual di rumah.
                </p>
              </div>
            </div>

            <Link
              href={USER_APP_URL}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0472A2] text-white text-xs font-bold hover:bg-[#004DA1] transition shadow-sm shrink-0"
            >
              <span>Buka Scanner Sesi</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </section>

      {/* 7. MINIMALIST VISUAL MAP & SEBARAN SMART RVM */}
      <section id="lokasi" className="py-20 bg-[#F4F9FB] border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          {/* Section Header - Clean & Minimal */}
          <div className="text-center max-w-2xl mx-auto space-y-2.5">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#082F49] tracking-tight">
              Temukan Smart RVM di Sekitar Anda
            </h2>
            <p className="text-xs sm:text-sm text-slate-600">
              Pantau lokasi dan ketersediaan mesin secara real-time sebelum menyetor kemasan botol dan kaleng Anda.
            </p>
          </div>

          {/* Machine Quick Selection Tabs */}
          <div className="flex flex-wrap items-center justify-center gap-2">
            {liveMachines.map((machine) => {
              const isSelected = selectedMachine?.id === machine.id;
              return (
                <button
                  key={machine.id}
                  onClick={() => handleSelectNode(machine)}
                  className={`px-4 py-2 rounded-xl text-xs font-medium transition-all flex items-center gap-2 ${
                    isSelected
                      ? 'bg-[#063B5B] text-white shadow-sm font-semibold'
                      : 'bg-white text-slate-600 hover:text-slate-900 border border-slate-200/80 hover:border-slate-300 shadow-xs'
                  }`}
                >
                  <span
                    className={`w-2 h-2 rounded-full ${
                      machine.status === 'online'
                        ? 'bg-[#50B799]'
                        : machine.status === 'warning'
                        ? 'bg-amber-500'
                        : 'bg-rose-500'
                    }`}
                  />
                  <span>{machine.name}</span>
                </button>
              );
            })}
          </div>

          {/* Main Visual Map & Selected Machine Card Container */}
          <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden grid grid-cols-1 lg:grid-cols-12">
            {/* Left: Spacious Map Canvas (7 cols on lg) */}
            <div className="lg:col-span-7 relative min-h-[420px] lg:min-h-[460px] bg-slate-100 flex flex-col border-b lg:border-b-0 lg:border-r border-slate-200/80">
              <div ref={mapContainerRef} className="w-full h-full absolute inset-0" />

              {/* Top-Right Floating Reset Control */}
              <div className="absolute top-3 right-12 z-[400]">
                <button
                  onClick={handleResetMap}
                  className="px-3 py-1.5 rounded-xl bg-white/95 backdrop-blur-sm hover:bg-white text-slate-700 text-xs font-medium shadow-sm border border-slate-200/80 flex items-center gap-1.5 transition"
                  title="Pusatkan peta ke seluruh titik"
                >
                  <Compass className="w-3.5 h-3.5 text-[#0472A2]" />
                  <span>Pusatkan Peta</span>
                </button>
              </div>

              {/* Bottom-Left Clean Status Legend */}
              <div className="absolute bottom-3 left-3 z-[400] bg-white/95 backdrop-blur-sm border border-slate-200/80 rounded-xl px-3 py-2 shadow-xs text-[11px] flex items-center gap-3 text-slate-600 font-medium">
                <span className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-[#2E959F]"></span> Siap Setor
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-amber-500"></span> Hampir Penuh
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-rose-500"></span> Maintenance
                </span>
              </div>
            </div>

            {/* Right: Selected Machine Info (5 cols on lg) */}
            <div className="lg:col-span-5 p-6 sm:p-8 flex flex-col justify-between text-left space-y-6">
              {selectedMachine ? (
                <>
                  {/* Header Info */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-mono font-semibold text-slate-400 uppercase tracking-wider">
                        {selectedMachine.id}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full ${
                          selectedMachine.status === 'online'
                            ? 'bg-[#E6F5F8] text-[#0472A2] border border-[#2E959F]/30'
                            : selectedMachine.status === 'warning'
                            ? 'bg-amber-50 text-amber-700 border border-amber-200/60'
                            : 'bg-rose-50 text-rose-700 border border-rose-200/60'
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            selectedMachine.status === 'online'
                              ? 'bg-[#50B799] animate-pulse'
                              : selectedMachine.status === 'warning'
                              ? 'bg-amber-500'
                              : 'bg-rose-500'
                          }`}
                        />
                        {selectedMachine.statusLabel}
                      </span>
                    </div>

                    <div>
                      <h3 className="text-xl font-bold text-[#082F49]">
                        {selectedMachine.name}
                      </h3>
                      <p className="text-xs text-slate-500 mt-1 flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-[#0472A2] shrink-0" />
                        <span>{selectedMachine.location}</span>
                      </p>
                      <p className="text-xs text-slate-400 mt-1 flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>Jam Operasional: {selectedMachine.hours}</span>
                      </p>
                    </div>
                  </div>

                  {/* Minimalist Capacity Meters */}
                  <div className="space-y-3.5 py-4 border-y border-slate-100">
                    <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                      Ketersediaan Tampungan:
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex justify-between text-xs">
                        <span className="text-slate-700 font-medium">Wadah Botol PET</span>
                        <span className="font-semibold text-slate-900">{selectedMachine.petPercent}% Terisi</span>
                      </div>
                      <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${
                            selectedMachine.petPercent > 85 ? 'bg-amber-500' : 'bg-[#0472A2]'
                          }`}
                          style={{ width: `${selectedMachine.petPercent}%` }}
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex justify-between text-xs">
                        <span className="text-slate-700 font-medium">Wadah Kaleng Aluminium</span>
                        <span className="font-semibold text-slate-900">{selectedMachine.aluPercent}% Terisi</span>
                      </div>
                      <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                        <div
                          className="bg-[#50B799] h-full rounded-full transition-all duration-500"
                          style={{ width: `${selectedMachine.aluPercent}%` }}
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex justify-between text-xs">
                        <span className="text-slate-700 font-medium">Wadah Plastik Cup</span>
                        <span className="font-semibold text-slate-900">{selectedMachine.cupPercent}% Terisi</span>
                      </div>
                      <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                        <div
                          className="bg-amber-500 h-full rounded-full transition-all duration-500"
                          style={{ width: `${selectedMachine.cupPercent}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Clean Action Button */}
                  <div>
                    <Link
                      href={`/app/scan?machine=${selectedMachine.code}`}
                      className="w-full bg-[#0472A2] hover:bg-[#004DA1] text-white font-bold py-3.5 px-4 rounded-xl text-xs transition flex items-center justify-center gap-2 shadow-sm text-center"
                    >
                      <QrCode className="w-4 h-4" />
                      <span>Buka Scanner di Mesin Ini</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </>
              ) : (
                <div className="my-auto text-center text-xs text-slate-500 py-12">
                  Memuat data titik Smart RVM dari Supabase...
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 8. FAQ Section */}
      <section id="faq" className="py-16 bg-white border-b border-slate-200">
        <div className="max-w-3xl mx-auto px-4 space-y-6 text-left">
          <div className="text-center space-y-2">
            <span className="text-xs font-mono font-bold uppercase tracking-wider text-[#0472A2]">
              Pertanyaan Umum
            </span>
            <h2 className="text-2xl font-extrabold text-[#082F49]">Seputar Layanan Sirkula</h2>
          </div>

          <div className="space-y-3 text-xs">
            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-1">
              <h4 className="font-bold text-slate-900">
                Kemasan apa saja yang dapat disetorkan ke mesin RVM Sirkula?
              </h4>
              <p className="text-slate-600 leading-relaxed">
                Saat ini mesin menerima botol plastik minuman jenis PET (polyethylene terephthalate) bening/berwarna dan kaleng minuman aluminium dalam kondisi kosong tanpa sisa cairan.
              </p>
            </div>

            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-1">
              <h4 className="font-bold text-slate-900">
                Bagaimana cara menukarkan poin reward yang sudah terkumpul?
              </h4>
              <p className="text-slate-600 leading-relaxed">
                Buka menu Reward pada aplikasi Sirkula di ponsel Anda. Anda dapat memilih berbagai penukaran hadiah seperti pulsa telepon, paket data, saldo e-wallet, atau voucher belanja mitra.
              </p>
            </div>

            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-1">
              <h4 className="font-bold text-slate-900">
                Mengapa kemasan yang masih berisi cairan ditolak oleh mesin?
              </h4>
              <p className="text-slate-600 leading-relaxed">
                Sensor beban akan mendeteksi kelebihan berat dari cairan untuk menjaga kebersihan kompartemen internal mesin dan mencegah kontaminasi pada material daur ulang lainnya.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 9 & 10. Semi-Glassmorphism Call to Action & Footer */}
      <div className="relative overflow-hidden bg-gradient-to-b from-white from-5% via-[#EAF8F2]/65 to-[#DCEFF6]/85 mt-auto">
        {/* Soft Ambient Gradient Orbs for Glassmorphism Depth */}
        <div className="pointer-events-none absolute top-4 -left-24 w-96 h-96 rounded-full bg-[#72D98D]/25 blur-3xl" />
        <div className="pointer-events-none absolute top-1/3 right-0 w-[28rem] h-[28rem] rounded-full bg-[#2E959F]/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-1/3 w-[32rem] h-72 rounded-full bg-[#0472A2]/15 blur-3xl" />

        {/* 9. Semi-Glassmorphism Call to Action */}
        <section className="relative z-10 py-16 sm:py-20">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-white/75 via-[#F4F9FB]/65 to-[#E6F5F8]/55 backdrop-blur-xl border border-white/80 ring-1 ring-[#2E959F]/15 shadow-[0_20px_50px_-15px_rgba(4,114,162,0.16)] px-6 py-10 sm:px-12 sm:py-14 text-center space-y-5">
              <div className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-white to-transparent" />

              <h3 className="text-2xl sm:text-3xl font-black text-[#082F49] tracking-tight max-w-2xl mx-auto leading-snug">
                Siap Menjadi Bagian Dari Gerakan Daur Ulang Bersih?
              </h3>

              <p className="text-xs sm:text-sm text-slate-600 max-w-xl mx-auto leading-relaxed">
                Temukan titik Smart RVM di sekitar Anda, setorkan botol dan kaleng bekas, dan kumpulkan reward digitalnya sekarang juga.
              </p>

              <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
                <Link
                  href={USER_APP_URL}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-gradient-to-r from-[#2E959F] via-[#0472A2] to-[#004DA1] hover:brightness-110 text-white font-extrabold px-7 py-3.5 rounded-2xl text-xs transition shadow-lg shadow-[#0472A2]/25 active:scale-95"
                >
                  <Smartphone className="w-4 h-4" />
                  <span>Buka Aplikasi Sirkula Sekarang</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
                <a
                  href="#lokasi"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-white/75 hover:bg-white text-[#082F49] border border-[#2E959F]/25 font-bold px-6 py-3.5 rounded-2xl text-xs backdrop-blur-md transition shadow-xs"
                >
                  <MapPin className="w-4 h-4 text-[#0472A2]" />
                  <span>Lihat Lokasi Smart RVM</span>
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* 10. Semi-Glassmorphism Footer */}
        <footer className="relative z-10 bg-gradient-to-b from-white/50 via-white/65 to-white/80 backdrop-blur-xl border-t border-white/80 text-slate-600 text-xs">
          <div className="h-px w-full bg-gradient-to-r from-transparent via-[#2E959F]/30 to-transparent" />
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-20 md:pb-8 space-y-6">
            <div className="flex flex-col lg:flex-row items-center justify-between gap-6">
              <div className="flex flex-col sm:flex-row items-center gap-3 text-center sm:text-left">
                <Link href="/" className="shrink-0">
                  <img
                    src="/logo/sirkula-logo-full.svg"
                    alt="Sirkula"
                    className="h-9 w-auto object-contain"
                  />
                </Link>
                <span className="hidden sm:inline text-slate-300">|</span>
                <p className="text-[11px] text-slate-600 max-w-xs sm:max-w-sm leading-relaxed">
                  Material Intelligence Berbasis AIoT untuk Pemulihan &amp; Keterlacakan Kemasan Minuman.
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs font-semibold text-slate-600">
                <a href="#solusi" className="hover:text-[#0472A2] transition">Solusi</a>
                <a href="#fitur" className="hover:text-[#0472A2] transition">Fitur</a>
                <a href="#cara-kerja" className="hover:text-[#0472A2] transition">Cara Kerja</a>
                <a href="#lokasi" className="hover:text-[#0472A2] transition">Live Map RVM</a>
                <a href="#faq" className="hover:text-[#0472A2] transition">FAQ</a>
                <Link
                  href={ADMIN_APP_URL}
                  className="inline-flex items-center gap-1.5 text-[#082F49] hover:text-[#0472A2] transition font-semibold text-[11px] bg-white/75 hover:bg-white border border-[#2E959F]/25 px-3 py-1.5 rounded-xl backdrop-blur-md shadow-2xs"
                >
                  <LayoutDashboard className="w-3.5 h-3.5 text-[#2E959F]" />
                  <span>Demo Admin</span>
                  <ExternalLink className="w-3 h-3 text-slate-400" />
                </Link>
              </div>
            </div>

            <div className="border-t border-[#2E959F]/15 pt-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-center sm:text-left md:pr-40">
              <p className="text-slate-500 text-[11px] font-mono">
                &copy; 2026 Sirkula · Pemulihan &amp; Keterlacakan Kemasan Minuman dalam Ekosistem Ekonomi Sirkular
              </p>
            </div>
          </div>
        </footer>
      </div>

      {/* Floating Demo Admin Button (Pojok Kanan Bawah) */}
      <Link
        href={ADMIN_APP_URL}
        className="fixed bottom-5 right-5 z-50 bg-white/85 hover:bg-white text-[#082F49] border border-[#2E959F]/30 hover:border-[#0472A2]/50 shadow-[0_8px_24px_rgba(4,114,162,0.16)] backdrop-blur-xl px-4 py-2.5 rounded-full text-xs font-semibold flex items-center gap-2 transition-all duration-200 hover:scale-105 active:scale-95 group"
        title="Buka Demo Admin Sirkula"
      >
        <span className="w-2 h-2 rounded-full bg-[#50B799] animate-pulse"></span>
        <LayoutDashboard className="w-3.5 h-3.5 text-[#0472A2] group-hover:text-[#004DA1] transition" />
        <span>Demo Admin</span>
        <ExternalLink className="w-3 h-3 text-slate-400 group-hover:text-[#0472A2] transition" />
      </Link>

      <StartDepositModal
        open={depositModalOpen}
        onClose={() => setDepositModalOpen(false)}
        userAppUrl={USER_APP_URL}
      />
    </div>
  );
};
