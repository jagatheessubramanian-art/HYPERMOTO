import React from 'react';
import { ShieldCheck, Database, Volume2, Sliders, Layers, Calendar, BarChart2, Eye, Zap, Sparkles, User, LogOut } from 'lucide-react';

export function Navbar({
  selectedBike,
  dbStatus,
  onOpenCatalog,
  onOpenCompare,
  onOpenCustomizer,
  onOpenSoundSim,
  onOpenBooking,
  onOpenAdmin,
  currentUser,
  onOpenAuth,
  onOpenGarage,
  onLogout,
  activeView,
  setActiveView
}) {
  const getDbBadgeInfo = () => {
    if (dbStatus.status === 'online') {
      return { text: 'SQL DB ONLINE', className: 'db-badge online' };
    }
    if (dbStatus.status === 'offline') {
      return { text: 'SQL DB OFFLINE', className: 'db-badge offline' };
    }
    return { text: 'SQL DB CONNECTING', className: 'db-badge connecting' };
  };

  const badgeInfo = getDbBadgeInfo();

  return (
    <nav className="showroom-navbar">
      <div className="nav-brand">
        <div className="logo-icon">
          <div className="logo-pulse"></div>
          <Zap size={20} color="#00f3ff" />
        </div>
        <div className="logo-text">
          <span className="brand-title">HYPER<span className="neon-text">MOTO</span> 3D</span>
          <span className="brand-sub">ULTIMATE 3D SHOWROOM</span>
        </div>
      </div>

      <div className="nav-center-menu" role="navigation" aria-label="Showroom navigation">
        <button
          className={`nav-link ${activeView === 'showroom' ? 'active' : ''}`}
          onClick={() => setActiveView('showroom')}
        >
          <Eye size={16} /> 3D Stage
        </button>

        <button className="nav-link" onClick={onOpenCatalog}>
          <Layers size={16} /> Bike Catalog
        </button>

        <button className="nav-link" onClick={onOpenCompare}>
          <BarChart2 size={16} /> Compare Specs
        </button>

        <button className="nav-link" onClick={onOpenCustomizer}>
          <Sliders size={16} /> 3D Customizer
        </button>

        <button className="nav-link sound" onClick={onOpenSoundSim}>
          <Volume2 size={16} /> Engine Sound
        </button>

        <button className="nav-link" onClick={onOpenGarage} title="My Personal 3D Garage">
          <Sparkles size={16} color="var(--accent-cyan)" /> My Garage
        </button>
      </div>

      <div className="nav-right-actions">
        {/* User Account / Auth Chip */}
        {currentUser ? (
          <div className="flex-row nav-user-group">
            <button className="btn-action secondary nav-user-btn" onClick={onOpenGarage} style={{ gap: '6px' }}>
              <User size={14} color="var(--accent-cyan)" /> <span className="nav-user-name">{currentUser.username}</span>
            </button>
            <button className="btn-action secondary icon-only" title="Logout" aria-label="Logout" onClick={onLogout}>
              <LogOut size={16} />
            </button>
          </div>
        ) : (
          <button className="btn-action primary nav-signin-btn" onClick={onOpenAuth}>
            <User size={16} /> <span className="nav-signin-text">Sign In</span>
          </button>
        )}

        <button
          className="btn-action secondary icon-only"
          title="Showroom Admin Bookings Manager"
          aria-label="Showroom Admin Bookings Manager"
          onClick={onOpenAdmin}
        >
          <ShieldCheck size={18} />
        </button>
      </div>
    </nav>
  );
}
