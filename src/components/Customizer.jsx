import React, { useState } from 'react';
import { X, Check, Save, Sparkles, Cpu, CheckCircle, Database, Share2, Palette } from 'lucide-react';
import confetti from 'canvas-confetti';

export function Customizer({
  isOpen,
  onClose,
  selectedBike,
  customConfig,
  setCustomConfig,
  onSaveCustomization,
  currentUser,
  onSaveToGarage
}) {
  const [emailInput, setEmailInput] = useState(currentUser?.email || '');
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const handleShareBuild = async () => {
    const params = new URLSearchParams({
      bike: selectedBike?.id || 'apex-1000',
      color: customConfig.primaryColor,
      finish: customConfig.finish,
      wheels: customConfig.wheelFinish
    });
    const shareUrl = `${window.location.origin}${window.location.pathname}?${params.toString()}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      window.history.replaceState({}, '', `?${params.toString()}`);
    }
  };

  if (!isOpen) return null;

  const hologramColors = [
    { name: 'Cyber Cyan', hex: '#38bdf8' },
    { name: 'Electric Neon', hex: '#00f3ff' },
    { name: 'Crimson Red', hex: '#ff2d55' },
    { name: 'Hyper Violet', hex: '#a855f7' },
    { name: 'Solar Amber', hex: '#f59e0b' },
    { name: 'Emerald Pulse', hex: '#10b981' },
    { name: 'Plasma Pink', hex: '#ec4899' },
    { name: 'Cobalt Blue', hex: '#3b82f6' },
    { name: 'Acid Lime', hex: '#84cc16' },
    { name: 'Lava Orange', hex: '#f97316' },
    { name: 'Magenta Glow', hex: '#e879f9' },
    { name: 'Ice White', hex: '#e2e8f0' }
  ];

  const handleNextColor = () => {
    const currentHex = (customConfig.primaryColor || '').toLowerCase();
    const idx = hologramColors.findIndex(c => c.hex.toLowerCase() === currentHex);
    const next = hologramColors[(idx + 1) % hologramColors.length];
    setCustomConfig({ ...customConfig, primaryColor: next.hex });
  };

  const finishes = [
    { id: 'gloss', label: 'Metallic Gloss Clearcoat', extraPrice: 0 },
    { id: 'matte', label: 'Stealth Satin Matte', extraPrice: 450 },
    { id: 'satin', label: 'Semi-Gloss Satin', extraPrice: 300 },
    { id: 'carbon', label: 'Full Body Exposed Carbon Weave', extraPrice: 1200 }
  ];

  const wheelFinishes = [
    { id: 'anodized-gold', label: 'Anodized Gold Forged Alloy', extraPrice: 0 },
    { id: 'carbon-black', label: 'Carbon Black Multi-Spoke', extraPrice: 350 },
    { id: 'machined-silver', label: 'Machined Diamond Silver', extraPrice: 200 }
  ];

  const exhaustStyles = [
    { id: 'titanium', label: 'Titanium Akrapovič Race Slip-On', extraPrice: 1500 },
    { id: 'race', label: 'Dual Underseat Carbon Exhaust', extraPrice: 1100 },
    { id: 'stock', label: 'Factory Stainless Exhaust', extraPrice: 0 }
  ];

  // Price Calculation
  const basePrice = selectedBike ? selectedBike.price : 24999;
  const finishCost = finishes.find(f => f.id === customConfig.finish)?.extraPrice || 0;
  const wheelCost = wheelFinishes.find(w => w.id === customConfig.wheelFinish)?.extraPrice || 0;
  const exhaustCost = exhaustStyles.find(e => e.id === customConfig.exhaustStyle)?.extraPrice || 0;
  const carbonCost = customConfig.carbonPkg ? 1200 : 0;
  const totalPrice = basePrice + finishCost + wheelCost + exhaustCost + carbonCost;

  const handleSaveToSQL = async (e) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      const payload = {
        bike_id: selectedBike.id,
        bike_name: selectedBike.name,
        primary_color: customConfig.primaryColor,
        finish: customConfig.finish,
        wheel_finish: customConfig.wheelFinish,
        exhaust_style: customConfig.exhaustStyle,
        carbon_pkg: customConfig.carbonPkg,
        total_price: totalPrice,
        customer_email: emailInput
      };

      await onSaveCustomization(payload);

      if (currentUser && onSaveToGarage) {
        await onSaveToGarage(payload);
      }

      setIsSaving(false);
      setSaveSuccess(true);
      confetti({ particleCount: 80, spread: 70, origin: { y: 0.6 } });
      setTimeout(() => setSaveSuccess(false), 4000);
    } catch (err) {
      console.error('Error saving build:', err);
      setIsSaving(false);
    }
  };

  return (
    <div className="customizer-drawer">
      <div className="drawer-header">
        <div className="drawer-title">
          <Sparkles className="neon-icon" size={20} />
          <h3>3D BIKE CUSTOMIZER</h3>
        </div>
        <button className="btn-close" onClick={onClose} aria-label="Close customizer drawer">
          <X size={20} />
        </button>
      </div>

      <div className="drawer-body">
        {/* Bike Name & Live Total Price */}
        <div className="config-price-card">
          <div>
            <span className="price-label">Configuring Model</span>
            <h4 className="price-bike-name">{selectedBike ? selectedBike.name : 'Superbike'}</h4>
          </div>
          <div className="price-total">
            <span className="currency">$</span>
            <span className="amount">{totalPrice.toLocaleString()}</span>
          </div>
        </div>

        {/* 1. Custom Hologram Color Picker */}
        <div className="customizer-section">
          <label className="section-label">1. Hologram Color</label>
          <div className="color-grid">
            {hologramColors.map(c => (
              <button
                key={c.hex}
                className={`color-swatch ${customConfig.primaryColor?.toLowerCase() === c.hex.toLowerCase() ? 'active' : ''}`}
                style={{ backgroundColor: c.hex, boxShadow: `0 0 12px ${c.hex}55` }}
                title={c.name}
                aria-label={`Select ${c.name} hologram color`}
                onClick={() => setCustomConfig({ ...customConfig, primaryColor: c.hex })}
              >
                {customConfig.primaryColor?.toLowerCase() === c.hex.toLowerCase() && (
                  <Check size={16} color={c.hex === '#e2e8f0' || c.hex === '#00f3ff' ? '#0f172a' : '#ffffff'} />
                )}
              </button>
            ))}
          </div>
          <div className="flex-row" style={{ gap: '8px', marginTop: '6px' }}>
            <button
              type="button"
              className="btn-action primary"
              style={{ flex: 1, padding: '10px 12px' }}
              onClick={handleNextColor}
            >
              <Palette size={16} /> Next Color
            </button>
            <label
              className="option-btn"
              style={{ flex: 1, cursor: 'pointer', padding: '8px 12px' }}
              title="Pick any custom hologram color"
            >
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: '12px', color: 'var(--text-muted)' }}>
                {(customConfig.primaryColor || '#38bdf8').toUpperCase()}
              </span>
              <input
                type="color"
                value={customConfig.primaryColor || '#38bdf8'}
                onChange={e => setCustomConfig({ ...customConfig, primaryColor: e.target.value })}
                aria-label="Pick custom hologram color"
                style={{
                  width: '26px',
                  height: '26px',
                  padding: 0,
                  border: '1px solid var(--border-glass)',
                  borderRadius: '6px',
                  background: 'transparent',
                  cursor: 'pointer'
                }}
              />
            </label>
          </div>
        </div>

        {/* 2. Paint Finish Selection */}
        <div className="customizer-section">
          <label className="section-label">2. Body Surface Finish</label>
          <div className="options-stack">
            {finishes.map(f => (
              <button
                key={f.id}
                className={`option-btn ${customConfig.finish === f.id ? 'active' : ''}`}
                onClick={() => setCustomConfig({ ...customConfig, finish: f.id })}
              >
                <span>{f.label}</span>
                <span className="badge-price">{f.extraPrice > 0 ? `+$${f.extraPrice}` : 'Included'}</span>
              </button>
            ))}
          </div>
        </div>

        {/* 3. Wheel Rim Finish */}
        <div className="customizer-section">
          <label className="section-label">3. Wheel Rim Finish</label>
          <div className="options-stack">
            {wheelFinishes.map(w => (
              <button
                key={w.id}
                className={`option-btn ${customConfig.wheelFinish === w.id ? 'active' : ''}`}
                onClick={() => setCustomConfig({ ...customConfig, wheelFinish: w.id })}
              >
                <span>{w.label}</span>
                <span className="badge-price">{w.extraPrice > 0 ? `+$${w.extraPrice}` : 'Included'}</span>
              </button>
            ))}
          </div>
        </div>

        {/* 4. Exhaust System */}
        <div className="customizer-section">
          <label className="section-label">4. High Performance Exhaust</label>
          <div className="options-stack">
            {exhaustStyles.map(e => (
              <button
                key={e.id}
                className={`option-btn ${customConfig.exhaustStyle === e.id ? 'active' : ''}`}
                onClick={() => setCustomConfig({ ...customConfig, exhaustStyle: e.id })}
              >
                <span>{e.label}</span>
                <span className="badge-price">{e.extraPrice > 0 ? `+$${e.extraPrice}` : 'Included'}</span>
              </button>
            ))}
          </div>
        </div>

        {/* 5. Carbon Aero Upgrade */}
        <div className="customizer-section">
          <label className="section-label">5. Aero Package Upgrade</label>
          <button
            className={`option-btn toggle ${customConfig.carbonPkg ? 'active' : ''}`}
            onClick={() => setCustomConfig({ ...customConfig, carbonPkg: !customConfig.carbonPkg })}
          >
            <div className="flex-row">
              <Cpu size={16} />
              <div style={{ textAlign: 'left' }}>
                <div>Aero Winglets & Rear Huggers Package</div>
                <small style={{ fontSize: '10px', color: 'var(--text-muted)' }}>Adds front downforce winglets & lower carbon huggers</small>
              </div>
            </div>
            <span className="badge-price">+$1,200</span>
          </button>
        </div>

        {/* Live Price Total + Quick Save & Share */}
        <div className="customizer-quick-bar">
          <div>
            <div style={{ fontSize: '11px', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
              Live Build Total
            </div>
            <div style={{ fontSize: '1.35rem', fontWeight: 800, color: '#22d3ee' }}>
              ${totalPrice.toLocaleString()}
            </div>
          </div>
          <div className="customizer-quick-actions">
            <button
              type="button"
              onClick={handleShareBuild}
              className="btn-action secondary"
              style={{ padding: '8px 12px', fontSize: '12px', gap: '6px' }}
              title="Copy shareable build link"
            >
              <Share2 size={14} /> {copiedLink ? 'Copied!' : 'Share'}
            </button>
            <button
              type="button"
              onClick={() => onSaveToGarage && onSaveToGarage({
                bike_id: selectedBike?.id,
                bike_name: selectedBike?.name,
                primary_color: customConfig.primaryColor,
                finish: customConfig.finish,
                wheel_finish: customConfig.wheelFinish,
                total_price: totalPrice
              })}
              className="btn-save-db"
              style={{ padding: '8px 12px', fontSize: '12px' }}
            >
              <Save size={14} /> Save to garage
            </button>
          </div>
        </div>

        {/* Save Customization Form to SQL Database */}
        <form onSubmit={handleSaveToSQL} className="save-db-form">
          <label className="section-label">
            {currentUser ? 'Save build to SQL DB & Personal Garage' : 'Save 3D Configuration to Database'}
          </label>
          <div className="input-group">
            <input
              type="email"
              placeholder="Enter your email to save build"
              value={emailInput}
              onChange={e => setEmailInput(e.target.value)}
              required
            />
            <button type="submit" className="btn-save-db" disabled={isSaving}>
              {isSaving ? 'Saving...' : <><Save size={16} /> {currentUser ? 'Save to Garage' : 'Save to SQL'}</>}
            </button>
          </div>
          {saveSuccess && (
            <div className="toast-success" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <CheckCircle size={16} /> Custom 3D build saved to database {currentUser ? '& your personal 3D garage!' : ''}
            </div>
          )}
        </form>
      </div>
    </div>
  );
}
