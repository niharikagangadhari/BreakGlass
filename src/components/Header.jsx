import React, { useState, useEffect } from 'react';
import { Menu, Shield, AlertTriangle, LogOut, Wifi, WifiOff, Database, HardDrive } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { getRoleBadgeColor, getRoleDisplayName } from '../utils/permissions';
import { useEmergencyRequests } from '../hooks/useEmergencyRequests';
import { useNavigate } from 'react-router-dom';
import { isConfigured } from '../services/supabase';

export function Header({ onToggleSidebar }) {
  const { user, profile, role, logout } = useAuth();
  const { activeSessions } = useEmergencyRequests();
  const navigate = useNavigate();
  const [utcTime, setUtcTime] = useState('');
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setUtcTime(now.toISOString().substring(11, 19) + ' UTC');
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 w-full items-center justify-between gap-2 border-b border-slate-800/80 bg-slate-950/80 px-4 sm:px-6 backdrop-blur-md">
      {/* Left section: Hamburger, Breadcrumb & Mode Badge */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          onClick={onToggleSidebar}
          className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-white lg:hidden border border-slate-800 shrink-0"
          aria-label="Toggle navigation"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="hidden xl:flex items-center gap-2 text-xs text-slate-400">
          <Shield className="h-4 w-4 text-slate-500" />
          <span className="font-semibold text-slate-300">SECURITY AUDIT DOMAIN</span>
          <span className="text-slate-600">/</span>
          <span className="font-mono text-slate-400">{utcTime}</span>
        </div>

        {/* Persistent Mode & Connectivity Status */}
        <div
          className="flex items-center gap-2 rounded-lg border border-slate-800 bg-[#0B132B] px-2.5 py-1 text-[10px] font-mono font-bold uppercase tracking-wider shrink-0"
          title={
            isConfigured
              ? 'Connected mode: uses configured Supabase backend with no silent local fallback.'
              : 'Offline Mode: stores data locally on this device only. No automatic cross-device sync.'
          }
        >
          <span
            className={`inline-flex items-center gap-1 ${
              isConfigured ? 'text-blue-300' : 'text-amber-300'
            }`}
          >
            {isConfigured ? (
              <Database className="h-3 w-3 shrink-0" />
            ) : (
              <HardDrive className="h-3 w-3 shrink-0" />
            )}
            <span className="hidden sm:inline">
              {isConfigured ? 'Online · Supabase' : 'Offline Mode · Local'}
            </span>
            <span className="sm:hidden">
              {isConfigured ? 'Supabase' : 'Local'}
            </span>
          </span>

          <span className="h-3 w-px bg-slate-700" aria-hidden="true" />

          <span
            className={`inline-flex items-center gap-1 ${
              isOnline ? 'text-emerald-400' : 'text-red-400'
            }`}
            aria-live="polite"
          >
            {isOnline ? (
              <Wifi className="h-3 w-3 shrink-0" />
            ) : (
              <WifiOff className="h-3 w-3 shrink-0" />
            )}
            <span>{isOnline ? 'Online' : 'Offline'}</span>
          </span>
        </div>
      </div>

      {/* Center banner if user has an active emergency session */}
      {activeSessions.length > 0 && (
        <div
          onClick={() => navigate('/active-sessions')}
          className="cursor-pointer hidden md:flex items-center gap-2 rounded-full border border-red-500/40 bg-red-500/10 px-3 py-1 text-xs font-semibold text-red-400 hover:bg-red-500/20 transition-colors animate-pulse shrink-0"
        >
          <AlertTriangle className="h-3.5 w-3.5" />
          <span className="hidden lg:inline">{activeSessions.length} ACTIVE EMERGENCY ACCESS SESSION</span>
          <span className="lg:hidden">{activeSessions.length} ACTIVE</span>
        </div>
      )}

      {/* Right section: Identity & Actions */}
      <div className="flex items-center gap-3 shrink-0">
        <div className="flex items-center gap-2 text-right">
          <div className="hidden sm:block">
            <p className="text-xs font-semibold text-white">
              {profile?.full_name || user?.email?.split('@')[0]}
            </p>
            <p className="text-[10px] text-slate-400">
              {getRoleDisplayName(role)}
            </p>
          </div>
          <span
            className={`rounded px-2 py-0.5 text-[10px] font-mono font-bold uppercase border ${getRoleBadgeColor(
              role
            )}`}
          >
            {role}
          </span>
        </div>

        <button
          onClick={handleLogout}
          title="Sign out of system"
          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-red-400 transition-colors border border-slate-800"
        >
          <LogOut className="h-4 w-4" />
        </button>
      </div>
    </header>
  );
}
