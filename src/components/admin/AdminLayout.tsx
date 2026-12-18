'use client';

import React, { useState, Suspense } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { createBrowserSupabaseClient, isSupabaseBrowserConfigured } from '@/lib/supabase/client';
import {
  LayoutDashboard,
  Cpu,
  ArrowLeftRight,
  BarChart3,
  Coins,
  Truck,
  ShieldAlert,
  LogOut,
  Sun,
  Moon,
  PanelLeft,
  X,
  CheckCircle2,
  AlertTriangle,
  Info,
} from 'lucide-react';
import { useAdmin } from './AdminContext';

interface NavItem {
  id: string;
  title: string;
  path: string;
  icon: React.ComponentType<{ size?: number }>;
  machineCount?: boolean;
  alertCount?: boolean;
}

interface NavGroup {
  label: string;
  items: NavItem[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    label: 'Operasional Utama',
    items: [
      { id: 'dashboard', title: 'Ringkasan', path: '/admin/dashboard', icon: LayoutDashboard },
      {
        id: 'mesin',
        title: 'Monitoring Mesin',
        path: '/admin/mesin',
        icon: Cpu,
        machineCount: true,
      },
      {
        id: 'transaksi',
        title: 'Manajemen Transaksi',
        path: '/admin/transaksi',
        icon: ArrowLeftRight,
      },
      { id: 'analitik', title: 'Analitik Material', path: '/admin/analitik', icon: BarChart3 },
    ],
  },
  {
    label: 'Tata Kelola & Keterlacakan',
    items: [
      { id: 'reward', title: 'Manajemen Reward', path: '/admin/reward', icon: Coins },
      { id: 'pengumpulan', title: 'Pengumpulan & Batch', path: '/admin/pengumpulan', icon: Truck },
      {
        id: 'anomali',
        title: 'Deteksi Anomali',
        path: '/admin/anomali',
        icon: ShieldAlert,
        alertCount: true,
      },
    ],
  },
];

function SidebarNav({
  openAnomalies,
  onlineMachines,
  onNavigate,
}: {
  openAnomalies: number;
  onlineMachines: number;
  onNavigate: () => void;
}) {
  const pathname = usePathname() || '/admin/dashboard';

  return (
    <>
      {NAV_GROUPS.map((group) => (
        <div key={group.label}>
          <div className="nav-group-label">{group.label}</div>
          <ul className="nav-list">
            {group.items.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.path;
              return (
                <li key={item.id}>
                  <Link
                    href={item.path}
                    onClick={onNavigate}
                    className={`nav-link ${isActive ? 'active' : ''}`}
                  >
                    <span className="nav-link-left">
                      <Icon size={16} />
                      <span>{item.title}</span>
                    </span>
                    {item.alertCount && openAnomalies > 0 ? (
                      <span className="nav-count nav-count-danger">{openAnomalies}</span>
                    ) : item.machineCount ? (
                      <span className="nav-count nav-count-success">{onlineMachines}</span>
                    ) : null}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </>
  );
}

function TopbarBreadcrumb() {
  const pathname = usePathname() || '/admin/dashboard';

  const getPageTitle = () => {
    switch (pathname) {
      case '/admin/dashboard':
        return 'Ringkasan Operasional';
      case '/admin/mesin':
        return 'Monitoring Mesin';
      case '/admin/peta':
        return 'Peta Sebaran RVM';
      case '/admin/transaksi':
        return 'Manajemen Transaksi';
      case '/admin/analitik':
        return 'Analitik Material';
      case '/admin/reward':
        return 'Manajemen Reward';
      case '/admin/pengumpulan':
        return 'Pengumpulan & Batch';
      case '/admin/anomali':
        return 'Deteksi Anomali';
      default:
        return 'Ringkasan';
    }
  };

  return (
    <nav className="breadcrumb" aria-label="Breadcrumb">
      <span>Sirkula Admin</span>
      <span className="breadcrumb-sep">/</span>
      <span className="breadcrumb-current">{getPageTitle()}</span>
    </nav>
  );
}

export const AdminLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const router = useRouter();
  const { machines, anomalies, adminIdentity, theme, toggleTheme, toasts, dismissToast } = useAdmin();

  const adminName = adminIdentity?.fullName || 'Operator SIRKULA';
  const adminEmail = adminIdentity?.email || 'operator@sirkula.id';
  const adminInitials = adminName
    .split(' ')
    .map((p) => p[0])
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase() || 'SR';

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);

  const handleLogout = async () => {
    setIsSigningOut(true);
    try {
      if (isSupabaseBrowserConfigured()) {
        const supabase = createBrowserSupabaseClient();
        await supabase.auth.signOut();
      }
    } finally {
      router.refresh();
      router.push('/admin/login');
    }
  };

  const openAnomalies = anomalies.filter(
    (a) => a.status !== 'RESOLVED'
  ).length;

  const onlineMachines = machines.filter((m) => m.status !== 'offline').length;

  return (
    <div className="app-shell">
      {/* Mobile Backdrop Overlay */}
      {mobileMenuOpen && (
        <div
          className="sheet-backdrop open"
          style={{ zIndex: 25 }}
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside className={`app-sidebar ${mobileMenuOpen ? 'open' : ''}`} id="app-sidebar">
        <div className="sidebar-header">
          <img
            src="/logo/sirkula-logo-full.svg"
            alt="Sirkula"
            className="h-9 w-auto object-contain dark:bg-white/95 dark:px-2 dark:py-0.5 dark:rounded-lg"
          />
        </div>

        <div className="sidebar-content">
          <Suspense fallback={null}>
            <SidebarNav
              openAnomalies={openAnomalies}
              onlineMachines={onlineMachines}
              onNavigate={() => setMobileMenuOpen(false)}
            />
          </Suspense>
        </div>

        <div className="sidebar-footer">
          <div className="admin-profile">
            <div className="admin-avatar">{adminInitials}</div>
            <div className="admin-meta">
              <div className="admin-name">{adminName}</div>
              <div className="admin-role">{adminEmail}</div>
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            disabled={isSigningOut}
            className="btn btn-ghost btn-icon"
            title="Keluar dari sesi Admin"
            aria-label="Keluar"
          >
            <LogOut size={16} />
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="app-main">
        {/* Topbar */}
        <header className="app-topbar" id="app-topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="btn btn-ghost btn-icon mobile-menu-btn"
              id="btn-mobile-menu"
              aria-label="Buka navigasi"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            >
              <PanelLeft size={16} />
            </button>
            <Suspense
              fallback={
                <nav className="breadcrumb" aria-label="Breadcrumb">
                  <span>Sirkula Admin</span>
                </nav>
              }
            >
              <TopbarBreadcrumb />
            </Suspense>
          </div>

          <div className="topbar-right">
            <span className="badge badge-outline" title="Terhubung ke Database Supabase SIRKULA">
              <span className="badge-dot" style={{ color: 'hsl(var(--primary))' }} />
              Supabase Live API
            </span>

            <button
              type="button"
              className="btn btn-outline btn-icon"
              id="btn-theme-toggle"
              title="Ganti tema Terang / Gelap"
              aria-label="Ganti tema"
              onClick={toggleTheme}
            >
              {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
            </button>
          </div>
        </header>

        {/* Page Container */}
        <main className="page-container">{children}</main>
      </div>

      {/* Toast Notification Container */}
      {toasts.length > 0 && (
        <div className="toast-container" id="toast-container">
          {toasts.map((toast) => (
            <div
              key={toast.id}
              className="toast"
              onClick={() => dismissToast(toast.id)}
              style={{ cursor: 'pointer' }}
            >
              {toast.type === 'error' ? (
                <X size={18} style={{ color: 'hsl(var(--destructive))' }} />
              ) : toast.type === 'warning' ? (
                <AlertTriangle size={18} style={{ color: 'hsl(var(--warning))' }} />
              ) : toast.type === 'info' ? (
                <Info size={18} style={{ color: 'hsl(var(--info))' }} />
              ) : (
                <CheckCircle2 size={18} style={{ color: 'hsl(var(--primary))' }} />
              )}
              <div>
                <div className="toast-title">{toast.title}</div>
                {toast.description && <div className="toast-desc">{toast.description}</div>}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
