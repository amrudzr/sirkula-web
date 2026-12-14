'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import {
  RefreshCw,
  PackageCheck,
  Scale,
  Wallet,
  Cpu,
  ArrowUpRight,
  X,
  QrCode,
  Camera,
  GitBranch,
  Coins,
} from 'lucide-react';
import Chart from 'chart.js/auto';
import { useAdmin } from './AdminContext';

export const DashboardPage: React.FC = () => {
  const { machines, transactions, dashboardData, theme, refreshAll } = useAdmin();

  const [currentTrendMode, setCurrentTrendMode] = useState<'unit' | 'kg'>('unit');
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [selectedTx, setSelectedTx] = useState<any | null>(null);

  const trendCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const splitCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const trendChartInstanceRef = useRef<Chart | null>(null);
  const splitChartInstanceRef = useRef<Chart | null>(null);

  const formatRupiah = (amount: number) => {
    const n = Math.round(Number(amount) || 0);
    return 'Rp' + n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  };

  const formatNumber = (num: number) => {
    const n = Number(num) || 0;
    return n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  };

  const formatKg = (num: number) => {
    return Number(num).toFixed(2).replace('.', ',') + ' kg';
  };

  const petUnits = dashboardData?.totalPetUnits ?? 0;
  const aluUnits = dashboardData?.totalAluUnits ?? 0;
  const cupUnits = dashboardData?.totalCupUnits ?? 0;
  const acceptedUnits = petUnits + aluUnits + cupUnits;
  const rejectedUnits = transactions.filter((t) => t.status === 'REJECTED').length;
  const petKg = dashboardData?.totalPetKg ?? 0;
  const aluKg = dashboardData?.totalAluKg ?? 0;
  const cupKg = dashboardData?.totalCupKg ?? 0;
  const totalKg = petKg + aluKg + cupKg;
  const totalPointsAwarded = transactions
    .filter((t) => t.status === 'ACCEPTED')
    .reduce((sum, t) => sum + (t.rewardPoints || 0), 0);
  const totalRewardRp = totalPointsAwarded * 10;
  const acceptanceRatePct = (dashboardData?.cleanRecyclingRatePct ?? 0).toFixed(1).replace('.', ',');

  const petPct =
    acceptedUnits > 0 ? ((petUnits / acceptedUnits) * 100).toFixed(1).replace('.', ',') : '0,0';
  const aluPct =
    acceptedUnits > 0 ? ((aluUnits / acceptedUnits) * 100).toFixed(1).replace('.', ',') : '0,0';
  const cupPct =
    acceptedUnits > 0 ? ((cupUnits / acceptedUnits) * 100).toFixed(1).replace('.', ',') : '0,0';

  useEffect(() => {
    const isDark = theme === 'dark';
    const palette = {
      textMuted: isDark ? '#8EA8B8' : '#526B7A',
      textPrimary: isDark ? '#F1F7FA' : '#082F49',
      grid: isDark ? 'rgba(255, 255, 255, 0.07)' : 'rgba(8, 47, 73, 0.06)',
      tooltipBg: isDark ? '#0D1B24' : '#ffffff',
      tooltipBorder: isDark ? '#1E3A4C' : '#DCE7EE',
      pet: isDark ? '#38BDF8' : '#0472A2',
      petFill: isDark ? 'rgba(56, 189, 248, 0.16)' : 'rgba(4, 114, 162, 0.12)',
      alu: isDark ? '#72D98D' : '#50B799',
      aluFill: isDark ? 'rgba(114, 217, 141, 0.16)' : 'rgba(80, 183, 153, 0.14)',
    };

    if (trendCanvasRef.current) {
      if (trendChartInstanceRef.current) {
        trendChartInstanceRef.current.destroy();
      }

      const trend = dashboardData?.trend14Days ?? [];
      const labels = trend.map((d) =>
        new Date(d.date).toLocaleDateString('id-ID', { day: '2-digit', month: 'short' })
      );
      const acceptedData = trend.map((d) =>
        currentTrendMode === 'unit' ? d.acceptedCount : Number(d.weightKg.toFixed(2))
      );
      const rejectedData = trend.map((d) =>
        currentTrendMode === 'unit' ? d.rejectedCount : 0
      );

      trendChartInstanceRef.current = new Chart(trendCanvasRef.current, {
        type: 'line',
        data: {
          labels,
          datasets: [
            {
              label: currentTrendMode === 'unit' ? 'Kemasan Diterima (unit)' : 'Berat Terpilah (kg)',
              data: acceptedData,
              borderColor: palette.pet,
              backgroundColor: palette.petFill,
              borderWidth: 2,
              tension: 0.32,
              fill: true,
              pointRadius: 2.5,
              pointHoverRadius: 5,
            },
            {
              label: currentTrendMode === 'unit' ? 'Kemasan Ditolak (unit)' : 'Residu (kg)',
              data: rejectedData,
              borderColor: palette.alu,
              backgroundColor: palette.aluFill,
              borderWidth: 2,
              tension: 0.32,
              fill: true,
              pointRadius: 2.5,
              pointHoverRadius: 5,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          interaction: { mode: 'index', intersect: false },
          plugins: {
            legend: { display: false },
            tooltip: {
              backgroundColor: palette.tooltipBg,
              titleColor: palette.textPrimary,
              bodyColor: palette.textMuted,
              borderColor: palette.tooltipBorder,
              borderWidth: 1,
              padding: 10,
              cornerRadius: 8,
              boxPadding: 4,
            },
          },
          scales: {
            x: {
              grid: { display: false },
              ticks: { color: palette.textMuted, font: { size: 11 } },
            },
            y: {
              beginAtZero: true,
              grid: { color: palette.grid },
              ticks: { color: palette.textMuted, font: { size: 11 } },
            },
          },
        },
      });
    }

    if (splitCanvasRef.current) {
      if (splitChartInstanceRef.current) {
        splitChartInstanceRef.current.destroy();
      }

      splitChartInstanceRef.current = new Chart(splitCanvasRef.current, {
        type: 'doughnut',
        data: {
          labels: ['Botol Plastik PET', 'Kaleng Aluminium', 'Plastik Cup'],
          datasets: [
            {
              data: acceptedUnits > 0 ? [petUnits, aluUnits, cupUnits] : [1, 0, 0],
              backgroundColor: [palette.pet, palette.alu, '#F59E0B'],
              borderColor: palette.tooltipBg,
              borderWidth: 3,
              hoverOffset: 4,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          cutout: '68%',
          plugins: {
            legend: { display: false },
            tooltip: {
              backgroundColor: palette.tooltipBg,
              titleColor: palette.textPrimary,
              bodyColor: palette.textMuted,
              borderColor: palette.tooltipBorder,
              borderWidth: 1,
              padding: 10,
              cornerRadius: 8,
            },
          },
        },
      });
    }

    return () => {
      if (trendChartInstanceRef.current) trendChartInstanceRef.current.destroy();
      if (splitChartInstanceRef.current) splitChartInstanceRef.current.destroy();
    };
  }, [currentTrendMode, theme, petUnits, aluUnits, cupUnits, acceptedUnits, dashboardData]);

  const renderStatusBadge = (status: string, label?: string) => {
    const isAccepted = status === 'ACCEPTED' || status === 'accepted';
    const isPending = status === 'PENDING' || status === 'pending';

    if (isAccepted) {
      return (
        <span className="badge badge-success">
          <span className="badge-dot" />
          {label || 'Diterima'}
        </span>
      );
    }
    if (isPending) {
      return (
        <span className="badge badge-warning">
          <span className="badge-dot" />
          {label || 'Menunggu'}
        </span>
      );
    }
    return (
      <span className="badge badge-destructive">
        <span className="badge-dot" />
        {label || 'Ditolak'}
      </span>
    );
  };

  const renderMaterialBadge = (material: string, label?: string) => {
    if (material === 'PET') return <span className="badge badge-info">PET</span>;
    if (material === 'ALUMINUM' || material === 'ALU')
      return <span className="badge badge-success">Aluminium</span>;
    if (material === 'CUP') return <span className="badge badge-warning">Cup</span>;
    return <span className="badge badge-outline">{label || 'Ditolak'}</span>;
  };

  const recentTransactions = transactions.slice(0, 5);

  return (
    <>
      {/* Page Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">Ringkasan Operasional</h1>
          <p className="page-description">
            Metrik agregat pengumpulan material dan kinerja validasi sensor RVM di Kampus UNS.
          </p>
        </div>
        <div className="page-actions">
          <button
            type="button"
            className="btn btn-primary btn-sm"
            id="btn-refresh-dashboard"
            onClick={() => void refreshAll()}
          >
            <RefreshCw size={14} />
            <span>Refresh Data Live</span>
          </button>
        </div>
      </div>

      {/* 4 KPI Cards */}
      <section className="grid-kpi" id="kpi-container">
        <div className="card kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Kemasan Terverifikasi</span>
            <span className="kpi-icon">
              <PackageCheck size={15} />
            </span>
          </div>
          <div className="kpi-value">
            {formatNumber(acceptedUnits)}{' '}
            <span style={{ fontSize: '0.9rem', fontWeight: 500 }} className="text-muted">
              unit
            </span>
          </div>
          <div className="kpi-sub">
            <span className="text-success font-medium">Live Supabase</span>
            <span>PET + Alu + Cup</span>
          </div>
        </div>

        <div className="card kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Total Berat Terpilah</span>
            <span className="kpi-icon">
              <Scale size={15} />
            </span>
          </div>
          <div className="kpi-value">{formatKg(totalKg)}</div>
          <div className="kpi-sub">
            <span>Material bersih tervalidasi</span>
          </div>
        </div>

        <div className="card kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Saldo Reward Disalurkan</span>
            <span className="kpi-icon">
              <Wallet size={15} />
            </span>
          </div>
          <div className="kpi-value">{formatRupiah(totalRewardRp)}</div>
          <div className="kpi-sub">
            <span>{formatNumber(totalPointsAwarded)} poin diterbitkan</span>
          </div>
        </div>

        <div className="card kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Tingkat Penerimaan</span>
            <span className="kpi-icon">
              <Cpu size={15} />
            </span>
          </div>
          <div className="kpi-value">{acceptanceRatePct}%</div>
          <div className="kpi-sub">
            <span>{formatNumber(rejectedUnits)} unit ditolak</span>
          </div>
        </div>
      </section>

      {/* Row 2: 14-Day Trend + Material Split */}
      <section className="grid-main-aside">
        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Tren Pengumpulan (14 Hari)</h2>
              <p className="card-description">Penerimaan harian kemasan PET dan Aluminium.</p>
            </div>
            <div className="tabs-list" id="trend-mode-tabs">
              <button
                type="button"
                className={`tab-trigger ${currentTrendMode === 'unit' ? 'active' : ''}`}
                onClick={() => setCurrentTrendMode('unit')}
              >
                Unit
              </button>
              <button
                type="button"
                className={`tab-trigger ${currentTrendMode === 'kg' ? 'active' : ''}`}
                onClick={() => setCurrentTrendMode('kg')}
              >
                Berat (kg)
              </button>
            </div>
          </div>
          <div className="card-content">
            <div className="chart-box">
              <canvas ref={trendCanvasRef} />
            </div>
          </div>
          <div className="card-footer">
            <div className="row-gap">
              <span className="row-gap-sm text-xs">
                <span className="legend-dot pet" /> PET (Rp100/unit)
              </span>
              <span className="row-gap-sm text-xs">
                <span className="legend-dot alu" /> Aluminium (Rp300/unit)
              </span>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Proporsi Material</h2>
              <p className="card-description">Komposisi material terpilah.</p>
            </div>
          </div>
          <div className="card-content">
            <div className="chart-box-sm" style={{ height: '190px' }}>
              <canvas ref={splitCanvasRef} />
            </div>
            <div className="kv-list" style={{ marginTop: '0.9rem' }}>
              <div className="kv-row">
                <span className="row-gap-sm">
                  <span className="legend-dot pet" /> Botol PET ({petPct}%)
                </span>
                <span className="kv-val mono">{formatNumber(petUnits)} unit</span>
              </div>
              <div className="kv-row">
                <span className="row-gap-sm">
                  <span className="legend-dot alu" /> Aluminium ({aluPct}%)
                </span>
                <span className="kv-val mono">{formatNumber(aluUnits)} unit</span>
              </div>
              <div className="kv-row">
                <span className="row-gap-sm">
                  <span className="legend-dot" style={{ background: '#F59E0B' }} /> Plastik Cup ({cupPct}%)
                </span>
                <span className="kv-val mono">{formatNumber(cupUnits)} unit</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Row 3: Recent Transactions + Machine Quick Status */}
      <section className="grid-main-aside">
        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Aktivitas Transaksi Terbaru</h2>
              <p className="card-description">
                Log penyetoran kemasan dan hasil verifikasi multi-modal.
              </p>
            </div>
            <Link href="/admin/transaksi" className="btn btn-outline btn-sm">
              <span>Semua Transaksi</span>
              <ArrowUpRight size={14} />
            </Link>
          </div>
          <div className="card-content">
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>ID &amp; Waktu</th>
                    <th>Pengguna</th>
                    <th>Mesin</th>
                    <th>Material</th>
                    <th>Status</th>
                    <th className="text-right">Reward</th>
                  </tr>
                </thead>
                <tbody>
                  {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                  {recentTransactions.map((tx: any) => {
                    const timePart = tx.timestamp.includes(', ')
                      ? tx.timestamp.split(', ')[1]
                      : new Date(tx.timestamp).toLocaleTimeString('id-ID', {
                          hour: '2-digit',
                          minute: '2-digit',
                          second: '2-digit',
                        });

                    const rewardValue =
                      tx.rewardRp || (tx.rewardPoints ? tx.rewardPoints * 10 : 0);

                    return (
                      <tr key={tx.id} className="clickable" onClick={() => setSelectedTx(tx)}>
                        <td>
                          <span className="mono font-medium">{tx.id}</span>
                          <span className="text-xs text-muted" style={{ marginLeft: '0.35rem' }}>
                            {timePart}
                          </span>
                        </td>
                        <td className="font-medium">{tx.user || tx.userName}</td>
                        <td>
                          <span className="text-xs text-muted">
                            {(tx.machineName || '').replace(' UNS', '')}
                          </span>
                        </td>
                        <td>{renderMaterialBadge(tx.material, tx.materialLabel)}</td>
                        <td>{renderStatusBadge(tx.status, tx.statusLabel)}</td>
                        <td className="text-right mono font-semibold">
                          {rewardValue > 0 ? '+' + formatRupiah(rewardValue) : 'Rp0'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Status Unit RVM</h2>
              <p className="card-description">Kapasitas wadah &amp; jaringan mesin.</p>
            </div>
            <Link href="/admin/mesin" className="btn btn-outline btn-sm">
              Detail
            </Link>
          </div>
          <div className="card-content stack" style={{ gap: '0.85rem' }}>
            {machines.map((m) => {
              const totalCount = m.petCount + m.aluCount;
              const totalCap = m.petCap + m.aluCap;
              const totalPct = Math.round((totalCount / totalCap) * 100);

              let badgeClass = 'badge-success';
              if (m.status === 'warning') badgeClass = 'badge-warning';
              if (m.status === 'offline') badgeClass = 'badge-destructive';

              return (
                <div
                  key={m.id}
                  style={{
                    padding: '0.65rem 0.8rem',
                    border: '1px solid hsl(var(--border))',
                    borderRadius: 'var(--radius)',
                    background: 'hsl(var(--card))',
                  }}
                >
                  <div className="row-between">
                    <span className="font-medium text-sm">{m.name}</span>
                    <span className={`badge ${badgeClass}`}>
                      <span className="badge-dot" />
                      {m.statusLabel}
                    </span>
                  </div>
                  <div style={{ marginTop: '0.45rem' }}>
                    <div
                      className="row-between text-xs mono text-muted"
                      style={{ marginBottom: '3px' }}
                    >
                      <span>Kapasitas: {totalPct}%</span>
                      <span>
                        {totalCount}/{totalCap} unit
                      </span>
                    </div>
                    <div className="progress">
                      <div
                        className={`progress-bar ${totalPct >= 80 ? 'warn' : 'primary'}`}
                        style={{ width: `${totalPct}%` }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Slide-over Sheet for Transaction Verification Detail */}
      {selectedTx && (
        <>
          <div
            className="sheet-backdrop open"
            id="tx-sheet-backdrop"
            onClick={() => setSelectedTx(null)}
          />
          <aside className="sheet-panel open" id="tx-sheet-panel" aria-hidden="false">
            <div className="sheet-header">
              <div>
                <div className="row-gap-sm">
                  <h3 className="card-title mono" id="sheet-tx-id">
                    {selectedTx.id}
                  </h3>
                  <span id="sheet-tx-badge">
                    {renderStatusBadge(selectedTx.status, selectedTx.statusLabel)}
                  </span>
                </div>
                <p className="card-description" id="sheet-tx-time">
                  {selectedTx.timestamp} · {selectedTx.machineId} ({selectedTx.machineName})
                </p>
              </div>
              <button
                type="button"
                className="btn btn-ghost btn-icon"
                id="btn-close-sheet"
                aria-label="Tutup panel"
                onClick={() => setSelectedTx(null)}
              >
                <X size={16} />
              </button>
            </div>

            <div className="sheet-body" id="sheet-tx-body">
              <div className="kv-list">
                <div className="kv-row">
                  <span className="kv-key">Pengguna</span>
                  <span className="kv-val">
                    {selectedTx.user || selectedTx.userName}{' '}
                    <span className="mono text-muted">
                      ({selectedTx.userNim || selectedTx.userId || 'M0523041'})
                    </span>
                  </span>
                </div>
                <div className="kv-row">
                  <span className="kv-key">Idempotency Key</span>
                  <span className="kv-val mono text-xs">{selectedTx.idempotencyKey}</span>
                </div>
                <div className="kv-row">
                  <span className="kv-key">Kategori Terdeteksi</span>
                  <span className="kv-val">{selectedTx.materialLabel}</span>
                </div>
                <div className="kv-row">
                  <span className="kv-key">Reward Virtual</span>
                  <span className="kv-val mono font-semibold">
                    {(selectedTx.rewardRp || selectedTx.rewardPoints) > 0
                      ? '+' +
                        formatRupiah(
                          selectedTx.rewardRp ||
                            (selectedTx.rewardPoints ? selectedTx.rewardPoints * 10 : 0)
                        )
                      : 'Rp0 (Tidak diberikan)'}
                  </span>
                </div>
              </div>

              <div>
                <div className="label" style={{ marginBottom: '0.65rem' }}>
                  Alur Verifikasi Material Intelligence
                </div>
                <div className="pipeline-steps">
                  <div className="pipeline-step">
                    <div className="pipeline-dot ok">
                      <QrCode size={14} />
                    </div>
                    <div className="pipeline-info">
                      <div className="pipeline-title">
                        <span>1. Sesi QR Mesin Valid</span>
                        <span className="mono text-xs text-muted">OK</span>
                      </div>
                      <div className="pipeline-desc">
                        Sesi pengguna terhubung dengan unit {selectedTx.machineId}.
                      </div>
                    </div>
                  </div>

                  <div className="pipeline-step">
                    <div
                      className={`pipeline-dot ${
                        selectedTx.material !== 'UNKNOWN' &&
                        (selectedTx.aiConfidence >= 75 || selectedTx.aiConfidence >= 0.75)
                          ? 'ok'
                          : 'fail'
                      }`}
                    >
                      <Camera size={14} />
                    </div>
                    <div className="pipeline-info">
                      <div className="pipeline-title">
                        <span>2. Klasifikasi Computer Vision</span>
                        <span className="mono text-xs">
                          {selectedTx.aiConfidence > 1
                            ? `${selectedTx.aiConfidence}%`
                            : `${Math.round(selectedTx.aiConfidence * 100)}%`}
                        </span>
                      </div>
                      <div className="pipeline-desc">Hasil model: {selectedTx.materialLabel}.</div>
                    </div>
                  </div>

                  <div className="pipeline-step">
                    <div
                      className={`pipeline-dot ${
                        selectedTx.status !== 'REJECTED' && selectedTx.status !== 'rejected'
                          ? 'ok'
                          : 'fail'
                      }`}
                    >
                      <Scale size={14} />
                    </div>
                    <div className="pipeline-info">
                      <div className="pipeline-title">
                        <span>3. Pemeriksaan Fisik Sensor</span>
                        <span className="mono text-xs">
                          {selectedTx.weightGram || selectedTx.weightG} g
                        </span>
                      </div>
                      <div className="pipeline-desc">
                        {selectedTx.sensorCheck ||
                          (selectedTx.status === 'REJECTED' || selectedTx.status === 'rejected'
                            ? 'Gagal (>45 g, indikasi cairan)'
                            : 'Valid (12–45 g, kosong)')}
                      </div>
                    </div>
                  </div>

                  <div className="pipeline-step">
                    <div
                      className={`pipeline-dot ${
                        selectedTx.servoConfirm !== false &&
                        selectedTx.status !== 'REJECTED' &&
                        selectedTx.status !== 'rejected'
                          ? 'ok'
                          : selectedTx.status === 'PENDING'
                          ? 'wait'
                          : 'fail'
                      }`}
                    >
                      <GitBranch size={14} />
                    </div>
                    <div className="pipeline-info">
                      <div className="pipeline-title">
                        <span>4. Aktuator Pemilah &amp; Konfirmasi</span>
                        <span className="mono text-xs">
                          {selectedTx.servoConfirm
                            ? 'ACK'
                            : selectedTx.status === 'PENDING'
                            ? 'WAIT'
                            : 'NACK'}
                        </span>
                      </div>
                      <div className="pipeline-desc">
                        Tujuan mekanik:{' '}
                        {selectedTx.sortingBin ||
                          (selectedTx.material === 'PET'
                            ? 'Wadah PET #A'
                            : selectedTx.material === 'ALUMINUM' || selectedTx.material === 'ALU'
                            ? 'Wadah Aluminium #B'
                            : 'Jalur Tolak / Retur')}
                        .
                      </div>
                    </div>
                  </div>

                  <div className="pipeline-step">
                    <div
                      className={`pipeline-dot ${
                        (selectedTx.rewardRp || selectedTx.rewardPoints) > 0 ? 'ok' : 'fail'
                      }`}
                    >
                      <Coins size={14} />
                    </div>
                    <div className="pipeline-info">
                      <div className="pipeline-title">
                        <span>5. Pencatatan Saldo Virtual</span>
                        <span className="mono text-xs">
                          {(selectedTx.rewardRp || selectedTx.rewardPoints) > 0
                            ? '+' +
                              formatRupiah(
                                selectedTx.rewardRp ||
                                  (selectedTx.rewardPoints ? selectedTx.rewardPoints * 10 : 0)
                              )
                            : 'Rp0'}
                        </span>
                      </div>
                      <div className="pipeline-desc">
                        {selectedTx.note ||
                          ((selectedTx.rewardRp || selectedTx.rewardPoints) > 0
                            ? 'Konfirmasi pemilahan diterima oleh backend, saldo virtual diperbarui.'
                            : 'Tidak ada saldo yang diterbitkan karena transaksi gagal/ditolak.')}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="sheet-footer">
              <Link href="/admin/transaksi" className="btn btn-outline btn-sm">
                Buka Manajemen Transaksi
              </Link>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                id="btn-close-sheet-footer"
                onClick={() => setSelectedTx(null)}
              >
                Tutup
              </button>
            </div>
          </aside>
        </>
      )}
    </>
  );
};
