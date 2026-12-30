import React, { useState, useRef, useEffect } from 'react';
import { Volume2, Sliders, Layers, BarChart2, Eye, Zap, Sparkles, User, LogOut, ChevronDown } from 'lucide-react';

export function Navbar({
  onOpenCatalog,
  onOpenCompare,
  onOpenCustomizer,
  onOpenSoundSim,
  currentUser,
  onOpenAuth,
  onOpenGarage,
  onLogout,
  activeView,
  setActiveView
}) {
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setProfileMenuOpen(false);
      }
    };
    if (profileMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('touchstart', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
    };
  }, [profileMenuOpen]);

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

      {/* Desktop / tablet inline menu (hidden on mobile where bottom tab bar is used) */}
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
        {currentUser ? (
          <div className="profile-menu-anchor" ref={menuRef}>
            <button
              type="button"
              className="btn-action secondary nav-user-btn"
              onClick={() => setProfileMenuOpen((prev) => !prev)}
              aria-expanded={profileMenuOpen}
              aria-haspopup="menu"
              aria-label="Open profile menu"
              style={{ gap: '6px' }}
            >
              <User size={16} color="var(--accent-cyan)" />
              <span className="nav-user-name">{currentUser.username}</span>
              <ChevronDown size={14} className={`nav-user-chevron ${profileMenuOpen ? 'chevron-rotated' : ''}`} />
            </button>

            {profileMenuOpen && (
              <div className="profile-dropdown" role="menu">
                <div className="profile-dropdown-header">
                  <strong>{currentUser.username}</strong>
                  {currentUser.email && <span>{currentUser.email}</span>}
                </div>
                <button
                  type="button"
                  className="profile-dropdown-item"
                  role="menuitem"
                  onClick={() => {
                    setProfileMenuOpen(false);
                    onOpenGarage();
                  }}
                >
                  <Sparkles size={15} color="var(--accent-cyan)" /> My Garage
                </button>
                <button
                  type="button"
                  className="profile-dropdown-item"
                  role="menuitem"
                  onClick={() => {
                    setProfileMenuOpen(false);
                    onOpenSoundSim();
                  }}
                >
                  <Volume2 size={15} color="var(--accent-purple)" /> Engine Sound
                </button>
                <div className="profile-dropdown-divider" />
                <button
                  type="button"
                  className="profile-dropdown-item danger"
                  role="menuitem"
                  onClick={() => {
                    setProfileMenuOpen(false);
                    onLogout();
                  }}
                >
                  <LogOut size={15} /> Logout
                </button>
              </div>
            )}
          </div>
        ) : (
          <button className="btn-action primary nav-signin-btn" onClick={onOpenAuth}>
            <User size={16} /> <span className="nav-signin-text">Sign In</span>
          </button>
        )}
      </div>
    </nav>
  );
}
