'use client';

import React, { useEffect, useRef, useState } from 'react';
import type L from 'leaflet';
import {
  MapPin,
  Wifi,
  Thermometer,
  Activity,
  Navigation,
  ShieldCheck,
  Zap,
  Sliders,
} from 'lucide-react';
import { useAdmin } from './AdminContext';
import { RvmMachine } from '@/lib/sirkula/types';

const MAP_CENTER: [number, number] = [-7.5589, 110.8562];
const SERVER_CENTER: [number, number] = [-7.5592, 110.8558];

export const MapPage: React.FC = () => {
  const { machines, refreshAll } = useAdmin();
  const [selectedMachineId, setSelectedMachineId] = useState<string | null>(null);
  const [showTopology, setShowTopology] = useState(true);

  const selectedMachine =
    (selectedMachineId ? machines.find((m) => m.id === selectedMachineId) : null) ??
    machines[0] ??
    null;

  const setSelectedMachine = (machine: RvmMachine | null) => {
    setSelectedMachineId(machine?.id ?? null);
  };

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markersRef = useRef<{ [id: string]: L.Marker }>({});
  const polylineLayerGroupRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    let cancelled = false;
    let invalidateTimer: ReturnType<typeof setTimeout> | null = null;

    const initOrUpdate = async () => {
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

        polylineLayerGroupRef.current = leaflet.layerGroup().addTo(map);
        mapInstanceRef.current = map;

        const serverIcon = leaflet.divIcon({
          className: 'custom-rvm-server-pin',
          html: `
            <div style="background:#062033; border:2px solid #72D98D; border-radius:50%; width:28px; height:28px; display:flex; align-items:center; justify-content:center; box-shadow:0 0 10px rgba(46,149,159,0.55); color:#72D98D;">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                <rect x="2" y="2" width="20" height="8" rx="2" ry="2"></rect>
                <rect x="2" y="14" width="20" height="8" rx="2" ry="2"></rect>
                <line x1="6" y1="6" x2="6.01" y2="6"></line>
                <line x1="6" y1="18" x2="6.01" y2="18"></line>
              </svg>
            </div>
          `,
          iconSize: [28, 28],
          iconAnchor: [14, 14],
        });

        leaflet
          .marker(SERVER_CENTER, { icon: serverIcon })
          .addTo(map)
          .bindTooltip(
            '<b>Pusat Server & Gateway Broker MQTT</b><br/><span style="font-size:11px;color:#2E959F;">Latensi Ingestion: 18ms</span>'
          );
      }

      const map = mapInstanceRef.current;

      Object.values(markersRef.current).forEach((m) => m.remove());
      markersRef.current = {};

      if (polylineLayerGroupRef.current) {
        polylineLayerGroupRef.current.clearLayers();
      }

      machines.forEach((machine) => {
        const isSelected = selectedMachine && selectedMachine.id === machine.id;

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
                ? '#F59E0B'
                : '#EF4444'
            }">● ${machine.statusLabel}</span>`,
            { direction: 'top', offset: [0, -14] }
          )
          .on('click', () => {
            setSelectedMachine(machine);
            map.flyTo([machine.lat, machine.lng], 17, { duration: 0.8 });
          });

        markersRef.current[machine.id] = marker;

        if (showTopology && polylineLayerGroupRef.current) {
          const polyline = leaflet.polyline([SERVER_CENTER, [machine.lat, machine.lng]], {
            color:
              machine.status === 'online'
                ? '#2E959F'
                : machine.status === 'warning'
                ? '#f59e0b'
                : '#ef4444',
            weight: 2,
            opacity: 0.55,
            dashArray: '4, 8',
          });
          polylineLayerGroupRef.current.addLayer(polyline);
        }
      });

      invalidateTimer = setTimeout(() => {
        map.invalidateSize();
      }, 200);
    };

    initOrUpdate();

    return () => {
      cancelled = true;
      if (invalidateTimer) clearTimeout(invalidateTimer);
    };
  }, [machines, selectedMachine, showTopology]);

  useEffect(() => {
    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  const handleSelectNode = (m: RvmMachine) => {
    setSelectedMachine(m);
    if (mapInstanceRef.current) {
      mapInstanceRef.current.flyTo([m.lat, m.lng], 17, { duration: 0.8 });
    }
  };

  const handleResetMap = () => {
    if (mapInstanceRef.current) {
      mapInstanceRef.current.flyTo(MAP_CENTER, 16, { duration: 0.8 });
    }
  };

  const onlineCount = machines.filter((m) => m.status === 'online').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E6F5F8] px-2.5 py-0.5 text-xs font-semibold text-[#0472A2] dark:bg-[#0B2A38] dark:text-[#72D98D]">
              <span className="h-2 w-2 rounded-full bg-[#50B799] animate-pulse" />
              Live Telemetry Stream · IoT Spatial Sensors
            </span>
          </div>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Peta Sebaran &amp; Kondisi Langsung Smart RVM
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Visualisasi spasial interaktif terhubung langsung ke transmisi mikrokontroler ESP32-S3 di setiap unit.
          </p>
        </div>

        <div className="flex items-center gap-4 rounded-xl border border-[#143D59] bg-[#062033] px-4 py-2.5 text-white shadow-sm">
          <div>
            <div className="flex items-center gap-1.5 text-xs text-slate-300">
              <span className="h-2 w-2 rounded-full bg-[#72D98D] animate-pulse" />
              Status Jaringan
            </div>
            <div className="mt-0.5 font-mono text-sm font-bold text-[#72D98D]">
              {onlineCount}/{machines.length} Node Terhubung
            </div>
          </div>
          <div className="h-8 w-px bg-slate-800" />
          <div>
            <div className="text-[11px] text-slate-400">Transmisi Ingestion</div>
            <div className="mt-0.5 font-mono text-xs font-semibold text-slate-200">
              18ms · MQTT QoS 1
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8 flex flex-col rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/80 px-4 py-2.5 dark:border-slate-800 dark:bg-slate-800/40">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowTopology(!showTopology)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition ${
                  showTopology
                    ? 'bg-[#0472A2] text-white shadow-sm'
                    : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-300'
                }`}
              >
                Topologi Jaringan ({showTopology ? 'Aktif' : 'Nonaktif'})
              </button>
              <button
                type="button"
                onClick={handleResetMap}
                className="flex items-center gap-1 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-sm hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
              >
                <Navigation className="h-3 w-3" />
                Pusatkan Peta
              </button>
            </div>

            <div className="hidden sm:flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
              <span className="flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-[#2E959F]" /> Online Siap
              </span>
              <span className="flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-amber-500" /> Penuh &gt;80%
              </span>
              <span className="flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-rose-500" /> Pemeliharaan
              </span>
            </div>
          </div>

          <div className="relative h-[520px] w-full">
            <div ref={mapContainerRef} className="h-full w-full z-0" />

            <div className="absolute bottom-3 left-3 z-10 flex items-center gap-3 rounded-lg border border-slate-200/90 bg-white/95 px-3 py-1.5 text-[11px] shadow-sm backdrop-blur dark:border-slate-700 dark:bg-slate-900/95 dark:text-slate-300">
              <span className="flex items-center gap-1 font-mono text-[10px] text-slate-400">
                <Activity className="h-3 w-3 text-[#2E959F] animate-pulse" />
                ESP32-S3 MQTT Ingestion
              </span>
              <span className="text-slate-300 dark:text-slate-700">|</span>
              <span className="font-mono text-[#0472A2] dark:text-[#72D98D]">Latency: 18ms</span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-4 flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          {selectedMachine ? (
            <div className="space-y-5">
              <div>
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-semibold text-slate-500 dark:text-slate-400">
                    {selectedMachine.id}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold ${
                      selectedMachine.status === 'online'
                        ? 'bg-[#E6F5F8] text-[#0472A2] dark:bg-[#0B2A38] dark:text-[#72D98D]'
                        : selectedMachine.status === 'warning'
                        ? 'bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300'
                        : 'bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300'
                    }`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        selectedMachine.status === 'online'
                          ? 'bg-[#50B799]'
                          : selectedMachine.status === 'warning'
                          ? 'bg-amber-500'
                          : 'bg-rose-500'
                      }`}
                    />
                    {selectedMachine.statusLabel}
                  </span>
                </div>
                <h3 className="mt-1.5 text-lg font-bold text-slate-900 dark:text-white">
                  {selectedMachine.name}
                </h3>
                <p className="flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                  <MapPin className="h-3.5 w-3.5 text-slate-400" />
                  {selectedMachine.zone}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-lg border border-slate-100 bg-slate-50/70 p-2.5 dark:border-slate-800 dark:bg-slate-800/40">
                  <div className="flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                    <Thermometer className="h-3.5 w-3.5 text-slate-400" />
                    Suhu Mesin
                  </div>
                  <div className="mt-1 font-mono text-base font-bold text-slate-900 dark:text-white">
                    {selectedMachine.tempC}°C
                  </div>
                  <div className="text-[10px] text-[#2E959F] dark:text-[#72D98D]">Suhu Normal</div>
                </div>

                <div className="rounded-lg border border-slate-100 bg-slate-50/70 p-2.5 dark:border-slate-800 dark:bg-slate-800/40">
                  <div className="flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                    <Wifi className="h-3.5 w-3.5 text-slate-400" />
                    Sinyal Wi-Fi
                  </div>
                  <div className="mt-1 font-mono text-base font-bold text-slate-900 dark:text-white">
                    {selectedMachine.wifiRssi}
                  </div>
                  <div className="text-[10px] text-[#2E959F] dark:text-[#72D98D]">Sangat Baik</div>
                </div>

                <div className="rounded-lg border border-slate-100 bg-slate-50/70 p-2.5 dark:border-slate-800 dark:bg-slate-800/40">
                  <div className="flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                    <Sliders className="h-3.5 w-3.5 text-slate-400" />
                    Load Cell
                  </div>
                  <div className="mt-1 font-mono text-xs font-bold text-slate-900 dark:text-white">
                    HX711 Kalibrasi
                  </div>
                  <div className="text-[10px] text-[#2E959F] dark:text-[#72D98D]">
                    Presisi 0.1g Aktif
                  </div>
                </div>

                <div className="rounded-lg border border-slate-100 bg-slate-50/70 p-2.5 dark:border-slate-800 dark:bg-slate-800/40">
                  <div className="flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                    <ShieldCheck className="h-3.5 w-3.5 text-slate-400" />
                    Visi AI (Kamera)
                  </div>
                  <div className="mt-1 font-mono text-xs font-bold text-slate-900 dark:text-white">
                    MobileNetV3
                  </div>
                  <div className="text-[10px] text-[#2E959F] dark:text-[#72D98D]">
                    Uptime: {selectedMachine.uptimePct}%
                  </div>
                </div>
              </div>

              <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/50 p-3.5 dark:border-slate-800 dark:bg-slate-800/20">
                <div className="text-xs font-semibold text-slate-900 dark:text-white">
                  Kapasitas Wadah Terkini:
                </div>

                <div>
                  <div className="flex justify-between text-xs font-medium">
                    <span className="text-slate-700 dark:text-slate-300">Wadah Botol PET</span>
                    <span className="font-mono text-slate-600 dark:text-slate-400">
                      {selectedMachine.petCount}/{selectedMachine.petCap} unit (
                      {Math.round((selectedMachine.petCount / selectedMachine.petCap) * 100)}%)
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                    <div
                      className="h-full bg-[#0472A2] transition-all"
                      style={{
                        width: `${Math.min(
                          100,
                          (selectedMachine.petCount / selectedMachine.petCap) * 100
                        )}%`,
                      }}
                    />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-xs font-medium">
                    <span className="text-slate-700 dark:text-slate-300">
                      Wadah Kaleng Aluminium
                    </span>
                    <span className="font-mono text-slate-600 dark:text-slate-400">
                      {selectedMachine.aluCount}/{selectedMachine.aluCap} unit (
                      {Math.round((selectedMachine.aluCount / selectedMachine.aluCap) * 100)}%)
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                    <div
                      className="h-full bg-[#50B799] transition-all"
                      style={{
                        width: `${Math.min(
                          100,
                          (selectedMachine.aluCount / selectedMachine.aluCap) * 100
                        )}%`,
                      }}
                    />
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                <span>Transaksi Terakhir di Unit Ini:</span>
                <span className="font-mono font-medium text-slate-900 dark:text-white">
                  {selectedMachine.todayTx} tx hari ini
                </span>
              </div>
            </div>
          ) : (
            <div className="text-center py-12 text-sm text-slate-500">
              Pilih salah satu pin mesin di peta untuk melihat telemetri.
            </div>
          )}

          <div className="mt-5 border-t border-slate-100 pt-4 dark:border-slate-800">
            <button
              type="button"
              onClick={() => void refreshAll()}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#0472A2] px-4 py-2.5 text-xs font-semibold text-white shadow transition hover:bg-[#004DA1]"
            >
              <Zap className="h-4 w-4" />
              <span>Muat Ulang Telemetri Live</span>
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {machines.map((machine) => {
          const isSelected = selectedMachine && selectedMachine.id === machine.id;
          const petPct = Math.round((machine.petCount / machine.petCap) * 100);

          return (
            <button
              key={machine.id}
              type="button"
              onClick={() => handleSelectNode(machine)}
              className={`flex flex-col items-start rounded-xl border p-3.5 text-left transition-all ${
                isSelected
                  ? 'border-[#2E959F] bg-[#E6F5F8]/50 shadow-sm ring-1 ring-[#2E959F]/25 dark:border-[#72D98D] dark:bg-[#0B2A38]/40'
                  : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700'
              }`}
            >
              <div className="flex w-full items-center justify-between">
                <span className="font-mono text-xs font-bold text-slate-900 dark:text-white">
                  {machine.id}
                </span>
                <span
                  className={`h-2 w-2 rounded-full ${
                    machine.status === 'online'
                      ? 'bg-[#50B799]'
                      : machine.status === 'warning'
                      ? 'bg-amber-500'
                      : 'bg-rose-500'
                  }`}
                />
              </div>
              <div className="mt-1 text-xs font-semibold text-slate-800 line-clamp-1 dark:text-slate-200">
                {machine.name}
              </div>
              <div className="mt-2 flex w-full items-center justify-between text-[11px] text-slate-500">
                <span>PET: {petPct}%</span>
                <span className="font-semibold text-[#0472A2] dark:text-[#72D98D]">
                  Pilih &gt;
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
