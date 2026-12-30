import React, { useState, useEffect, useRef } from 'react';
import { ShowroomStage } from './components/3d/ShowroomStage';
import { Navbar } from './components/Navbar';
import { Customizer } from './components/Customizer';
import { EngineSoundSimulator } from './components/EngineSoundSimulator';
import { CatalogModal } from './components/CatalogModal';
import { CompareModal } from './components/CompareModal';
import { BookingModal } from './components/BookingModal';
import { AuthModal } from './components/AuthModal';
import { GarageModal } from './components/GarageModal';
import { MinimalistSilhouetteLoader } from './components/MinimalistSilhouetteLoader';
import { API_BASE_URL } from './lib/api';
import { formatPrice } from './lib/currency';
import {
  Sun,
  Zap,
  Moon,
  Flame,
  Gauge,
  Sliders,
  Camera,
  Layers,
  Calendar,
  Volume2,
  Cog,
  Disc,
  AlertTriangle,
  Sparkles,
  Palette,
  LogOut,
  X,
  BarChart2,
  Eye,
  ScanEye,
  RotateCw,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ChevronDown
} from 'lucide-react';

class WebGLErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('WebGL 3D Render Error:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="empty-state" style={{ height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
          <AlertTriangle size={50} color="var(--accent-red)" />
          <h3 style={{ marginTop: '16px' }}>3D Graphics Initialization Warning</h3>
          <p style={{ maxWidth: '400px', marginTop: '8px' }}>Your browser or device may not support WebGL 3D acceleration. You can still browse motorcycle specs and catalog options.</p>
          {this.state.error?.message && (
            <p style={{ maxWidth: '420px', marginTop: '8px', fontSize: '12px', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
              {this.state.error.message}
            </p>
          )}
          <button className="btn-action primary" style={{ marginTop: '16px' }} onClick={() => this.setState({ hasError: false, error: null })}>
            Retry 3D Stage
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

const HOLOGRAM_PALETTE = [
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

const FALLBACK_BIKES = [
  {
    id: 'apex-1000-rr',
    name: 'Apex 1000 RR',
    category: 'Sportbike',
    price: 24999,
    hp: 215,
    top_speed: 312,
    torque: 113.5,
    engine: 'Inline 4-Cylinder DOHC Titanium Valves',
    displacement: '999 cc',
    weight: 193,
    accent_color: '#ff2d55',
    primary_color: '#ff2d55',
    tagline: 'Pure Track Dominance & Aerodynamic Perfection',
    description: 'The flagship supersport engineered with carbon winglets, launch control, dual-clutch transmission, and telemetry recording. Designed for riders seeking razor-sharp track handling.',
    features: ['Titanium Akrapovič Exhaust', 'Carbon Fiber Aero Fairings', 'Brembo Stylema Calipers', 'Ohlins Semi-Active Suspension']
  },
  {
    id: 'volt-hyperion-e',
    name: 'Volt Hyperion E',
    category: 'Electric Sport',
    price: 28500,
    hp: 190,
    top_speed: 280,
    torque: 220,
    engine: 'Direct-Drive Liquid Cooled Flux Motor',
    displacement: '22.5 kWh Battery',
    weight: 210,
    accent_color: '#00f3ff',
    primary_color: '#00f3ff',
    tagline: 'Silent Thunder & Instant 220Nm Torque',
    description: 'The future of high-performance riding. 0 to 100 km/h in 2.2 seconds with regenerative braking and fast DC charging in 20 minutes.',
    features: ['220Nm Instant Torque', '20-Min Fast DC Charging', '7" TFT Digital Cockpit']
  },
  {
    id: 'valkyrie-1800',
    name: 'Valkyrie 1800 GT',
    category: 'Cruiser',
    price: 22900,
    hp: 126,
    top_speed: 210,
    torque: 170,
    engine: 'Big-Bore Boxer 6-Cylinder',
    displacement: '1833 cc',
    weight: 365,
    accent_color: '#ff9500',
    primary_color: '#ff9500',
    tagline: 'Ultimate Long-Haul Comfort & Endless Torque',
    description: 'A heavyweight luxury cruiser with heated grips, electric windshield, shaft drive, audio surround speakers, and massive low-end torque.',
    features: ['Shaft Drive System', 'Infotainment & Bluetooth Audio', 'Heated Seats & Grips']
  },
  {
    id: 'terra-cross-850',
    name: 'Terra Cross 850 ADV',
    category: 'Adventure',
    price: 18700,
    hp: 95,
    top_speed: 225,
    torque: 92,
    engine: 'Parallel Twin 270° Crank',
    displacement: '853 cc',
    weight: 228,
    accent_color: '#30d158',
    primary_color: '#30d158',
    tagline: 'Conquer Uncharted Terrain Without Limits',
    description: 'Built for high-altitude desert rallies and cross-country adventures. Long travel suspension, spoked wheels, and aluminum crash bars.',
    features: ['21" Front Spoked Wheel', 'Long Travel Suspension (230mm)', 'Aluminum Luggage Panniers']
  },
  {
    id: 'ktm-duke-390',
    name: 'KTM Duke 390',
    category: 'Sportbike',
    price: 3800,
    hp: 45,
    top_speed: 167,
    torque: 39,
    engine: 'Single-Cylinder 4-Stroke LC4c',
    displacement: '399 cc',
    weight: 168,
    accent_color: '#f97316',
    primary_color: '#f97316',
    tagline: 'The Corner Rocket — Raw Streetfighter Agility',
    description: 'Lightweight trellis chassis with aggressive streetfighter ergonomics, cornering ABS, quickshifter+, and WP APEX adjustable suspension.',
    features: ['Quickshifter+ & Ride Modes', '5" TFT Display', 'WP APEX Suspension']
  },
  {
    id: 'ktm-rc-390',
    name: 'KTM RC 390',
    category: 'Sportbike',
    price: 3900,
    hp: 44,
    top_speed: 179,
    torque: 37,
    engine: 'Single-Cylinder DOHC Liquid-Cooled',
    displacement: '373 cc',
    weight: 172,
    accent_color: '#ff5a00',
    primary_color: '#ff5a00',
    tagline: 'MotoGP-Inspired Track Weapon for the Street',
    description: 'Aerodynamic full-fairing supersport with MotoGP-style chassis geometry, lean-angle sensitive traction control, and supermoto ABS.',
    features: ['Full Aero Fairing', 'Cornering Traction Control', 'ByBre Radial Brake']
  },
  {
    id: 'bajaj-pulsar-ns200',
    name: 'Bajaj Pulsar NS200',
    category: 'Sportbike',
    price: 1900,
    hp: 25,
    top_speed: 136,
    torque: 18.7,
    engine: 'Triple-Spark DTS-i Liquid-Cooled',
    displacement: '199.5 cc',
    weight: 158,
    accent_color: '#38bdf8',
    primary_color: '#38bdf8',
    tagline: 'Iconic Naked Street Performance & Value',
    description: 'India’s favorite streetfighter with a perimeter frame, USD front forks, dual-channel ABS, and punchy high-revving 200cc power.',
    features: ['Perimeter Frame', 'USD Front Forks', 'Dual-Channel ABS']
  },
  {
    id: 'hero-splendor-plus',
    name: 'Hero Splendor Plus',
    category: 'Cruiser',
    price: 950,
    hp: 8,
    top_speed: 87,
    torque: 8.1,
    engine: 'Air-Cooled 4-Stroke Single-Cylinder OHC',
    displacement: '97.2 cc',
    weight: 112,
    accent_color: '#e2e8f0',
    primary_color: '#e2e8f0',
    tagline: 'India’s Most Trusted Everyday Legend',
    description: 'Unmatched fuel efficiency, rock-solid reliability, i3S idle stop-start tech, and effortless city maneuverability.',
    features: ['i3S Idle Start-Stop', '70+ km/l Mileage', 'Tubeless Tires']
  },
  {
    id: 'yamaha-r15-v4',
    name: 'Yamaha R15 V4',
    category: 'Sportbike',
    price: 2250,
    hp: 18,
    top_speed: 140,
    torque: 14.2,
    engine: 'VVA Liquid-Cooled 4-Valve SOHC',
    displacement: '155 cc',
    weight: 141,
    accent_color: '#3b82f6',
    primary_color: '#3b82f6',
    tagline: 'Born on the Racetrack — R-Series DNA',
    description: 'Variable Valve Actuation, traction control, Deltabox frame, and aggressive M1-inspired aerodynamic bodywork.',
    features: ['Deltabox Frame', 'Variable Valve Actuation', 'Traction Control']
  },
  {
    id: 're-classic-350',
    name: 'Royal Enfield Classic 350',
    category: 'Cruiser',
    price: 2350,
    hp: 20,
    top_speed: 114,
    torque: 27,
    engine: 'J-Series Air-Oil Cooled Single-Cylinder',
    displacement: '349 cc',
    weight: 195,
    accent_color: '#10b981',
    primary_color: '#10b981',
    tagline: 'Timeless Thump & Pure Touring Soul',
    description: 'Classic British-inspired styling paired with a smooth counterbalanced 350cc J-series engine and commanding highway posture.',
    features: ['J-Series 350cc Engine', 'Dual-Channel ABS', 'Tripper Navigation']
  },
  {
    id: 'tvs-apache-rtr-200',
    name: 'TVS Apache RTR 200 4V',
    category: 'Sportbike',
    price: 1800,
    hp: 21,
    top_speed: 127,
    torque: 17.3,
    engine: 'Oil-Cooled 4-Valve Fuel-Injected',
    displacement: '197.75 cc',
    weight: 152,
    accent_color: '#ff2d55',
    primary_color: '#ff2d55',
    tagline: 'Track-Tuned Street Precision with Riding Modes',
    description: 'Segment-first riding modes (Sport, Urban, Rain), slipper clutch, adjustable levers, and SmartXonnect telemetry.',
    features: ['3 Riding Modes', 'Glide Through Technology', 'SmartXonnect']
  },
  {
    id: 'honda-shine-125',
    name: 'Honda Shine 125',
    category: 'Cruiser',
    price: 1000,
    hp: 11,
    top_speed: 102,
    torque: 11,
    engine: 'eSP 4-Stroke SI Engine',
    displacement: '123.94 cc',
    weight: 114,
    accent_color: '#a855f7',
    primary_color: '#a855f7',
    tagline: 'Silent Start, Smooth Commute & Efficiency',
    description: 'Refined 5-speed gearbox, ACG silent starter, Combi-Brake System, and exceptional everyday riding comfort.',
    features: ['ACG Silent Start', '5-Speed Gearbox', 'Enhanced Smart Power']
  }
];

export default function App() {
  const [bikes, setBikes] = useState(FALLBACK_BIKES);
  const [selectedBike, setSelectedBike] = useState(FALLBACK_BIKES[0]);
  const [dbStatus, setDbStatus] = useState({ status: 'connecting', db_type: 'Checking backend SQL...' });

  // Auth & User Garage State
  const [currentUser, setCurrentUser] = useState(() => {
    try {
      const saved = localStorage.getItem('hypermoto_user');
      return saved ? JSON.parse(saved) : null;
    } catch (e) {
      return null;
    }
  });

  // 3D Canvas Controls State
  const [environmentMode, setEnvironmentMode] = useState('studio'); // studio, neon, sunset, stealth
  const [viewMode, setViewMode] = useState('showroom'); // showroom, cockpit, engine, brakes, exhaust
  const [activeHotspot, setActiveHotspot] = useState(null);
  const [showHotspots, setShowHotspots] = useState(true);
  const [xrayMode, setXrayMode] = useState(false);
  const [stagePopover, setStagePopover] = useState(null); // null | 'lighting' | 'camera'
  const [showRotateHint, setShowRotateHint] = useState(true);
  const [hasRotatedOnce, setHasRotatedOnce] = useState(false);
  const [lightingPanelOpen, setLightingPanelOpen] = useState(true);
  const [cameraPanelOpen, setCameraPanelOpen] = useState(true);
  const carouselRef = useRef(null);

  const scrollCarousel = (dir) => {
    if (!carouselRef.current) return;
    carouselRef.current.scrollBy({ left: dir * 220, behavior: 'smooth' });
  };

  // 3D Bike Customizer State (restores from shareable URL if present)
  const [customConfig, setCustomConfig] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return {
      primaryColor: params.get('color') || '#ff2d55',
      finish: params.get('finish') || 'gloss',
      wheelFinish: params.get('wheels') || 'anodized-gold',
      exhaustStyle: 'titanium',
      carbonPkg: false
    };
  });

  useEffect(() => {
    const bikeParam = new URLSearchParams(window.location.search).get('bike');
    if (bikeParam && bikes.length > 0) {
      const matched = bikes.find(b => b.id === bikeParam);
      if (matched) setSelectedBike(matched);
    }
  }, [bikes]);

  // Sound Synth State
  const [rpm, setRpm] = useState(1000);
  const [isRevving, setIsRevving] = useState(false);

  // Modals state
  const [catalogOpen, setCatalogOpen] = useState(false);
  const [compareOpen, setCompareOpen] = useState(false);
  const [customizerOpen, setCustomizerOpen] = useState(false);
  const [soundSimOpen, setSoundSimOpen] = useState(false);
  const [bookingOpen, setBookingOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [garageOpen, setGarageOpen] = useState(false);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);

  // Fetch backend data & check database status
  useEffect(() => {
    const initApp = async () => {
      try {
        const resHealth = await fetch(`${API_BASE_URL}/api/health`);
        const dataHealth = await resHealth.json();
        setDbStatus(dataHealth);

        const resBikes = await fetch(`${API_BASE_URL}/api/bikes`);
        const dataBikes = await resBikes.json();
        if (dataBikes.success && dataBikes.data.length > 0) {
          const existingIds = new Set(dataBikes.data.map(b => b.id));
          const extraRealBikes = FALLBACK_BIKES.filter(b => !existingIds.has(b.id));
          const mergedBikes = [...dataBikes.data, ...extraRealBikes];
          setBikes(mergedBikes);
          setSelectedBike(dataBikes.data[0]);
          setCustomConfig(prev => ({
            ...prev,
            primaryColor: dataBikes.data[0].accent_color || prev.primaryColor
          }));
        }
      } catch (err) {
        // Offline fallback mode when Express server is not running
        setDbStatus({ status: 'offline', db_type: 'Local Mock Store' });
      }
    };
    initApp();
  }, []);

  // Update custom color whenever bike changes
  const handleSelectBike = (bike) => {
    setSelectedBike(bike);
    setCustomConfig(prev => ({
      ...prev,
      primaryColor: bike.accent_color || prev.primaryColor
    }));
    setViewMode('showroom');
    setActiveHotspot(null);
  };

  // Keyboard navigation shortcuts
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setCatalogOpen(false);
        setCompareOpen(false);
        setCustomizerOpen(false);
        setSoundSimOpen(false);
        setBookingOpen(false);
        setAuthOpen(false);
        setGarageOpen(false);
        setLogoutConfirmOpen(false);
      } else if (!catalogOpen && !compareOpen && !customizerOpen && !soundSimOpen && !bookingOpen && !authOpen && !garageOpen && !logoutConfirmOpen) {
        if (e.key === 'ArrowRight') {
          const currentIndex = bikes.findIndex(b => b.id === selectedBike.id);
          const nextIndex = (currentIndex + 1) % bikes.length;
          handleSelectBike(bikes[nextIndex]);
        } else if (e.key === 'ArrowLeft') {
          const currentIndex = bikes.findIndex(b => b.id === selectedBike.id);
          const prevIndex = (currentIndex - 1 + bikes.length) % bikes.length;
          handleSelectBike(bikes[prevIndex]);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [bikes, selectedBike, catalogOpen, compareOpen, customizerOpen, soundSimOpen, bookingOpen, authOpen, garageOpen, logoutConfirmOpen]);

  // Load custom saved build from My Garage into 3D stage
  const handleLoadCustomBuild = (garageItem) => {
    const targetBike = bikes.find(b => b.id === garageItem.bike_id) || selectedBike;
    setSelectedBike(targetBike);
    setCustomConfig({
      primaryColor: garageItem.primary_color,
      finish: garageItem.finish,
      wheelFinish: garageItem.wheel_finish,
      exhaustStyle: garageItem.exhaust_style,
      carbonPkg: !!garageItem.carbon_pkg
    });
    setViewMode('showroom');
  };

  // 3D Hotspot Click Handler
  const handleSelectHotspot = (hotspotKey) => {
    setActiveHotspot(hotspotKey);
    setViewMode(hotspotKey);
  };

  // API Call to save booking to SQL DB
  const handleSaveBooking = async (bookingPayload) => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/bookings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(bookingPayload)
      });
      const data = await res.json();
      return data.data || bookingPayload;
    } catch (e) {
      console.warn('API error, saving mock booking:', e);
      return bookingPayload;
    }
  };

  // API Call to save customization to SQL DB
  const handleSaveCustomization = async (customPayload) => {
    try {
      await fetch(`${API_BASE_URL}/api/customizations`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(customPayload)
      });
    } catch (e) {
      console.warn('API save customization error:', e);
    }
  };

  // API Call to save item to User Garage
  const handleSaveToGarage = async (customPayload) => {
    const token = localStorage.getItem('hypermoto_token');
    if (!token) return;
    try {
      await fetch(`${API_BASE_URL}/api/garage`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(customPayload)
      });
    } catch (e) {
      console.error('Error saving to garage:', e);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('hypermoto_token');
    localStorage.removeItem('hypermoto_user');
    setCurrentUser(null);
    setLogoutConfirmOpen(false);
  };

  // Cycle through multiple hologram colors with one click
  const handleCycleColor = () => {
    const currentHex = (customConfig.primaryColor || '').toLowerCase();
    const idx = HOLOGRAM_PALETTE.findIndex(c => c.hex.toLowerCase() === currentHex);
    const nextColor = HOLOGRAM_PALETTE[(idx + 1) % HOLOGRAM_PALETTE.length];
    setCustomConfig(prev => ({ ...prev, primaryColor: nextColor.hex }));
  };

  const activeColorLabel =
    HOLOGRAM_PALETTE.find(c => c.hex.toLowerCase() === (customConfig.primaryColor || '').toLowerCase())?.name ||
    'Custom';

  const [isAppLoading, setIsAppLoading] = useState(true);

  // Auto-hide "Swipe to rotate" hint 6 seconds after loading completes
  useEffect(() => {
    if (isAppLoading || hasRotatedOnce) return;
    const t = setTimeout(() => setShowRotateHint(false), 6000);
    return () => clearTimeout(t);
  }, [isAppLoading, hasRotatedOnce]);

  const handleFirstInteract = () => {
    setHasRotatedOnce(true);
    setShowRotateHint(false);
  };

  return (
    <div className="showroom-app">
      {/* MINIMALIST SILHOUETTE LOADER */}
      {isAppLoading && (
        <MinimalistSilhouetteLoader
          isLoading={isAppLoading}
          onFinish={() => setIsAppLoading(false)}
        />
      )}

      {/* GLASSMORPHIC TOP NAVBAR */}
      <Navbar
        selectedBike={selectedBike}
        dbStatus={dbStatus}
        onOpenCatalog={() => setCatalogOpen(true)}
        onOpenCompare={() => setCompareOpen(true)}
        onOpenCustomizer={() => setCustomizerOpen(true)}
        onOpenSoundSim={() => setSoundSimOpen(true)}
        onOpenBooking={() => setBookingOpen(true)}
        currentUser={currentUser}
        onOpenAuth={() => setAuthOpen(true)}
        onOpenGarage={() => setGarageOpen(true)}
        onLogout={() => setLogoutConfirmOpen(true)}
        activeView={viewMode}
        setActiveView={setViewMode}
      />

      {/* MAIN 3D SHOWROOM CANVAS */}
      <main className="showroom-main">
        <WebGLErrorBoundary>
          <ShowroomStage
            primaryColor={customConfig.primaryColor}
            finish={customConfig.finish}
            wheelFinish={customConfig.wheelFinish}
            exhaustStyle={customConfig.exhaustStyle}
            carbonPkg={customConfig.carbonPkg}
            xrayMode={xrayMode}
            rpm={rpm}
            isRevving={isRevving}
            activeHotspot={activeHotspot}
            onSelectHotspot={handleSelectHotspot}
            showHotspots={showHotspots}
            environmentMode={environmentMode}
            viewMode={viewMode}
            onFirstInteract={handleFirstInteract}
          />
        </WebGLErrorBoundary>

        {/* FIRST-LOAD "SWIPE TO ROTATE" HINT */}
        {!isAppLoading && showRotateHint && !hasRotatedOnce && (
          <div className="rotate-hint-pill" aria-live="polite">
            <RotateCw size={14} className="rotate-hint-icon" />
            <span>Swipe to rotate 360°</span>
          </div>
        )}

        {/* MOBILE FLOATING STAGE ICONS (LIGHTING & CAMERA POPOVERS) */}
        <div className="mobile-floating-stage-controls">
          <button
            type="button"
            className={`floating-stage-icon ${stagePopover === 'lighting' ? 'active' : ''}`}
            onClick={() => setStagePopover(prev => prev === 'lighting' ? null : 'lighting')}
            aria-label="Open lighting presets"
            title="Lighting"
          >
            <Sun size={18} />
          </button>
          <button
            type="button"
            className={`floating-stage-icon ${stagePopover === 'camera' ? 'active' : ''}`}
            onClick={() => setStagePopover(prev => prev === 'camera' ? null : 'camera')}
            aria-label="Open camera and view options"
            title="Camera & X-ray"
          >
            <Camera size={18} />
          </button>
        </div>

        {stagePopover && (
          <div className="floating-popover-card" role="dialog" aria-label={stagePopover === 'lighting' ? 'Lighting presets' : 'Camera presets'}>
            <div className="floating-popover-header">
              <span>{stagePopover === 'lighting' ? 'LIGHTING' : 'CAMERA & VIEW'}</span>
              <button
                type="button"
                className="btn-close"
                onClick={() => setStagePopover(null)}
                aria-label="Close options"
              >
                <X size={15} />
              </button>
            </div>
            {stagePopover === 'lighting' ? (
              <div className="env-buttons">
                <button className={`env-btn ${environmentMode === 'studio' ? 'active' : ''}`} onClick={() => { setEnvironmentMode('studio'); setStagePopover(null); }}>
                  <Sun size={14} /> Studio
                </button>
                <button className={`env-btn ${environmentMode === 'neon' ? 'active' : ''}`} onClick={() => { setEnvironmentMode('neon'); setStagePopover(null); }}>
                  <Zap size={14} /> Cyber Neon
                </button>
                <button className={`env-btn ${environmentMode === 'sunset' ? 'active' : ''}`} onClick={() => { setEnvironmentMode('sunset'); setStagePopover(null); }}>
                  <Flame size={14} /> Sunset
                </button>
                <button className={`env-btn ${environmentMode === 'stealth' ? 'active' : ''}`} onClick={() => { setEnvironmentMode('stealth'); setStagePopover(null); }}>
                  <Moon size={14} /> Dark Stealth
                </button>
              </div>
            ) : (
              <div className="view-buttons">
                <button className={`view-btn ${viewMode === 'showroom' ? 'active' : ''}`} onClick={() => { setViewMode('showroom'); setStagePopover(null); }}>
                  <Camera size={14} /> 360° Showroom
                </button>
                <button className={`view-btn ${viewMode === 'cockpit' ? 'active' : ''}`} onClick={() => { setViewMode('cockpit'); setStagePopover(null); }}>
                  <Gauge size={14} /> Cockpit View
                </button>
                <button className={`view-btn ${viewMode === 'engine' ? 'active' : ''}`} onClick={() => { setViewMode('engine'); setStagePopover(null); }}>
                  <Cog size={14} /> Engine Close-up
                </button>
                <button className={`view-btn ${viewMode === 'brakes' ? 'active' : ''}`} onClick={() => { setViewMode('brakes'); setStagePopover(null); }}>
                  <Disc size={14} /> Brembo Brakes
                </button>
                <button className={`view-btn ${viewMode === 'exhaust' ? 'active' : ''}`} onClick={() => { setViewMode('exhaust'); setStagePopover(null); }}>
                  <Flame size={14} /> Rear Exhaust
                </button>
                <button className={`view-btn ${xrayMode ? 'active' : ''}`} onClick={() => { setXrayMode(prev => !prev); setStagePopover(null); }}>
                  <ScanEye size={14} /> X-ray View: {xrayMode ? 'ON' : 'OFF'}
                </button>
                <button className={`view-btn ${showHotspots ? 'active' : ''}`} onClick={() => { setShowHotspots(prev => !prev); setStagePopover(null); }}>
                  <Sparkles size={14} /> Hotspot Dots: {showHotspots ? 'ON' : 'OFF'}
                </button>
              </div>
            )}
          </div>
        )}

        {/* HUD OVERLAY LEFT: MODEL SELECTOR & SPECS */}
        <div className="hud-overlay top-left">
          <div className="model-badge">
            <span className="category-pill">{selectedBike.category}</span>
            <h1 className="model-name">{selectedBike.name}</h1>
            <p className="model-tagline">{selectedBike.tagline}</p>
          </div>

          <div className="specs-hud-grid">
            <div className="hud-card">
              <Flame size={18} color="#ff7800" />
              <div>
                <span className="hud-val">{selectedBike.hp} <small>HP</small></span>
                <span className="hud-lbl">MAX POWER</span>
              </div>
            </div>

            <div className="hud-card">
              <Gauge size={18} color="#00f3ff" />
              <div>
                <span className="hud-val">{selectedBike.top_speed} <small>km/h</small></span>
                <span className="hud-lbl">TOP SPEED</span>
              </div>
            </div>

            <div className="hud-card">
              <Zap size={18} color="#a855f7" />
              <div>
                <span className="hud-val">{selectedBike.torque} <small>Nm</small></span>
                <span className="hud-lbl">TORQUE</span>
              </div>
            </div>

            <div className="hud-card">
              <div>
                <span className="hud-val">{formatPrice(selectedBike.price)}</span>
                <span className="hud-lbl">STARTING PRICE</span>
              </div>
            </div>
          </div>
        </div>

        {/* HUD OVERLAY RIGHT: COLLAPSIBLE STUDIO LIGHTING & CAMERA CONTROLS */}
        <div className="hud-overlay top-right">
          {/* Studio Lighting Environment Switcher */}
          <div className="hud-panel-box">
            <button
              type="button"
              className="collapsible-panel-header"
              onClick={() => setLightingPanelOpen(prev => !prev)}
              aria-expanded={lightingPanelOpen}
            >
              <span className="panel-title">STUDIO LIGHTING</span>
              {lightingPanelOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            </button>
            {lightingPanelOpen && (
              <div className="env-buttons">
                <button
                  className={`env-btn ${environmentMode === 'studio' ? 'active' : ''}`}
                  onClick={() => setEnvironmentMode('studio')}
                  title="Pure Studio Lighting"
                  aria-label="Switch to Pure Studio Lighting"
                >
                  <Sun size={14} /> Studio
                </button>

                <button
                  className={`env-btn ${environmentMode === 'neon' ? 'active' : ''}`}
                  onClick={() => setEnvironmentMode('neon')}
                  title="Cyberpunk Neon Mode"
                  aria-label="Switch to Cyberpunk Neon Mode"
                >
                  <Zap size={14} /> Cyber Neon
                </button>

                <button
                  className={`env-btn ${environmentMode === 'sunset' ? 'active' : ''}`}
                  onClick={() => setEnvironmentMode('sunset')}
                  title="Golden Hour Sunset"
                  aria-label="Switch to Golden Hour Sunset Mode"
                >
                  <Flame size={14} /> Sunset
                </button>

                <button
                  className={`env-btn ${environmentMode === 'stealth' ? 'active' : ''}`}
                  onClick={() => setEnvironmentMode('stealth')}
                  title="Dark Stealth Mode"
                  aria-label="Switch to Dark Stealth Mode"
                >
                  <Moon size={14} /> Dark Stealth
                </button>
              </div>
            )}
          </div>

          {/* Camera View Angle Presets */}
          <div className="hud-panel-box">
            <button
              type="button"
              className="collapsible-panel-header"
              onClick={() => setCameraPanelOpen(prev => !prev)}
              aria-expanded={cameraPanelOpen}
            >
              <span className="panel-title">CAMERA ANGLE PRESETS</span>
              {cameraPanelOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            </button>
            {cameraPanelOpen && (
              <div className="view-buttons">
                <button
                  className={`view-btn ${viewMode === 'showroom' ? 'active' : ''}`}
                  onClick={() => setViewMode('showroom')}
                  aria-label="Set camera to 360 Showroom view"
                >
                  <Camera size={14} /> 360° Showroom
                </button>
                <button
                  className={`view-btn ${viewMode === 'cockpit' ? 'active' : ''}`}
                  onClick={() => setViewMode('cockpit')}
                  aria-label="Set camera to Cockpit view"
                >
                  <Gauge size={14} /> Cockpit View
                </button>
                <button
                  className={`view-btn ${viewMode === 'engine' ? 'active' : ''}`}
                  onClick={() => setViewMode('engine')}
                  aria-label="Set camera to Engine close-up view"
                >
                  <Cog size={14} /> Engine Close-up
                </button>
                <button
                  className={`view-btn ${viewMode === 'brakes' ? 'active' : ''}`}
                  onClick={() => setViewMode('brakes')}
                  aria-label="Set camera to Brembo Brakes view"
                >
                  <Disc size={14} /> Brembo Brakes
                </button>
                <button
                  className={`view-btn ${viewMode === 'exhaust' ? 'active' : ''}`}
                  onClick={() => setViewMode('exhaust')}
                  aria-label="Set camera to Rear Exhaust view"
                >
                  <Flame size={14} /> Rear Exhaust
                </button>
                <button
                  className={`view-btn ${xrayMode ? 'active' : ''}`}
                  onClick={() => setXrayMode(prev => !prev)}
                  aria-label="Toggle X-ray hologram view"
                  style={{ marginTop: '4px', borderTop: '1px solid var(--border-glass)' }}
                >
                  <ScanEye size={14} color="var(--accent-cyan)" /> X-ray View: {xrayMode ? 'ON' : 'OFF'}
                </button>
                <button
                  className={`view-btn ${showHotspots ? 'active' : ''}`}
                  onClick={() => setShowHotspots(!showHotspots)}
                  aria-label="Toggle 3D hotspot dots"
                >
                  <Sparkles size={14} color="var(--accent-cyan)" /> Hotspot Dots: {showHotspots ? 'ON' : 'OFF'}
                </button>
              </div>
            )}
          </div>
        </div>

        {/* HUD BOTTOM TOOLBAR: QUICK ACTIONS & BIKE SELECTOR CAROUSEL */}
        <div className="hud-overlay bottom-bar">
          <div className="mobile-bike-summary">
            <div className="mobile-bike-header-row">
              <div>
                <span className="category-pill">{selectedBike.category}</span>
                <h2 className="mobile-bike-title">{selectedBike.name}</h2>
              </div>
              <span className="mobile-bike-price">{formatPrice(selectedBike.price)}</span>
            </div>
            <div className="mobile-stat-chips">
              <div className="mobile-stat-chip">
                <span className="stat-chip-num">{selectedBike.hp}</span>
                <span className="stat-chip-unit">HP</span>
              </div>
              <div className="mobile-stat-chip">
                <span className="stat-chip-num">{selectedBike.top_speed}</span>
                <span className="stat-chip-unit">km/h</span>
              </div>
              <div className="mobile-stat-chip">
                <span className="stat-chip-num">{selectedBike.torque}</span>
                <span className="stat-chip-unit">Nm</span>
              </div>
            </div>
          </div>

          <div className="bike-carousel-shell">
            <button
              type="button"
              className="carousel-arrow-btn"
              onClick={() => scrollCarousel(-1)}
              aria-label="Scroll bike list left"
              title="Previous bikes"
            >
              <ChevronLeft size={16} />
            </button>
            <div
              ref={carouselRef}
              className="bike-selector-carousel"
              tabIndex={0}
              aria-label="Motorcycle selector carousel. Use left and right arrow keys to switch models."
            >
              {bikes.map(b => (
                <button
                  key={b.id}
                  className={`bike-select-chip ${selectedBike.id === b.id ? 'active' : ''}`}
                  onClick={() => handleSelectBike(b)}
                  aria-label={`Select ${b.name}`}
                >
                  <span className="chip-color" style={{ backgroundColor: b.accent_color || '#ff2d55' }}></span>
                  <span className="chip-name">{b.name}</span>
                  <span className="chip-hp">{b.hp} HP</span>
                </button>
              ))}
            </div>
            <button
              type="button"
              className="carousel-arrow-btn"
              onClick={() => scrollCarousel(1)}
              aria-label="Scroll bike list right"
              title="Next bikes"
            >
              <ChevronRight size={16} />
            </button>
          </div>

          <div className="hud-actions-group">
            <button
              className="btn-action secondary btn-compact"
              onClick={() => setCustomizerOpen(true)}
              title="Customize color, finish, wheels & exhaust"
              aria-label="Open color and 3D customizer"
            >
              <span
                className="color-cycle-dot"
                style={{ backgroundColor: customConfig.primaryColor || '#38bdf8', boxShadow: `0 0 8px ${customConfig.primaryColor || '#38bdf8'}` }}
              />
              Color
            </button>
            <button
              className="btn-action secondary btn-compact"
              onClick={() => setSoundSimOpen(true)}
              aria-label="Open engine audio simulator"
            >
              <Volume2 size={15} /> Rev Audio
            </button>
            <button
              className="btn-action primary btn-cta-main"
              onClick={() => setBookingOpen(true)}
            >
              <Calendar size={16} /> Book Test Ride
            </button>
          </div>
        </div>

        {/* MOBILE BOTTOM NAVIGATION BAR (Stage, Catalog, Compare, Customize) */}
        <nav className="mobile-bottom-nav" aria-label="Mobile navigation">
          <button
            type="button"
            className={`mobile-tab-btn ${!catalogOpen && !compareOpen && !customizerOpen ? 'active' : ''}`}
            onClick={() => {
              setCatalogOpen(false);
              setCompareOpen(false);
              setCustomizerOpen(false);
              setViewMode('showroom');
            }}
          >
            <Eye size={18} />
            <span>Stage</span>
          </button>
          <button
            type="button"
            className={`mobile-tab-btn ${catalogOpen ? 'active' : ''}`}
            onClick={() => setCatalogOpen(true)}
          >
            <Layers size={18} />
            <span>Catalog</span>
          </button>
          <button
            type="button"
            className={`mobile-tab-btn ${compareOpen ? 'active' : ''}`}
            onClick={() => setCompareOpen(true)}
          >
            <BarChart2 size={18} />
            <span>Compare</span>
          </button>
          <button
            type="button"
            className={`mobile-tab-btn ${customizerOpen ? 'active' : ''}`}
            onClick={() => setCustomizerOpen(true)}
          >
            <Sliders size={18} />
            <span>Customize</span>
          </button>
        </nav>
      </main>

      {/* MODALS & DRAWERS */}
      <CatalogModal
        isOpen={catalogOpen}
        onClose={() => setCatalogOpen(false)}
        bikes={bikes}
        selectedBike={selectedBike}
        onSelectBike={handleSelectBike}
        onOpenBooking={() => {
          setCatalogOpen(false);
          setBookingOpen(true);
        }}
        onOpenCompare={() => {
          setCatalogOpen(false);
          setCompareOpen(true);
        }}
      />

      <CompareModal
        isOpen={compareOpen}
        onClose={() => setCompareOpen(false)}
        bikes={bikes}
        currentBike={selectedBike}
        onSelectBike={handleSelectBike}
      />

      <Customizer
        isOpen={customizerOpen}
        onClose={() => setCustomizerOpen(false)}
        selectedBike={selectedBike}
        customConfig={customConfig}
        setCustomConfig={setCustomConfig}
        onSaveCustomization={handleSaveCustomization}
        currentUser={currentUser}
        onSaveToGarage={handleSaveToGarage}
      />

      <EngineSoundSimulator
        isOpen={soundSimOpen}
        onClose={() => setSoundSimOpen(false)}
        rpm={rpm}
        setRpm={setRpm}
        isRevving={isRevving}
        setIsRevving={setIsRevving}
      />

      <BookingModal
        isOpen={bookingOpen}
        onClose={() => setBookingOpen(false)}
        bikes={bikes}
        selectedBike={selectedBike}
        onSaveBooking={handleSaveBooking}
      />

      <AuthModal
        isOpen={authOpen}
        onClose={() => setAuthOpen(false)}
        onAuthSuccess={(user) => {
          setCurrentUser(user);
          setGarageOpen(true);
        }}
      />

      <GarageModal
        isOpen={garageOpen}
        onClose={() => setGarageOpen(false)}
        currentUser={currentUser}
        bikes={bikes}
        onLoadCustomBuild={handleLoadCustomBuild}
        onOpenAuth={() => setAuthOpen(true)}
      />

      {logoutConfirmOpen && (
        <div className="modal-overlay" onClick={() => setLogoutConfirmOpen(false)}>
          <div
            className="modal-container"
            style={{ width: '420px', maxWidth: '94vw' }}
            onClick={e => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="logout-confirm-title"
          >
            <div className="modal-header">
              <div className="flex-row">
                <LogOut size={20} color="var(--accent-red)" />
                <h3 id="logout-confirm-title">CONFIRM LOGOUT</h3>
              </div>
              <button
                className="btn-close"
                onClick={() => setLogoutConfirmOpen(false)}
                aria-label="Close logout confirmation"
              >
                <X size={20} />
              </button>
            </div>
            <div style={{ padding: '24px', textAlign: 'center', display: 'flex', flexDirection: 'column', gap: '18px' }}>
              <p style={{ color: 'var(--text-muted)', fontSize: '14px', lineHeight: 1.55 }}>
                Are you sure you want to log out
                {currentUser?.username ? <> of <strong style={{ color: 'var(--text-main)' }}>{currentUser.username}</strong></> : ''}?
              </p>
              <div className="flex-row" style={{ gap: '10px', justifyContent: 'center' }}>
                <button
                  type="button"
                  className="btn-action secondary"
                  style={{ flex: 1 }}
                  onClick={() => setLogoutConfirmOpen(false)}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="btn-action highlight"
                  style={{ flex: 1 }}
                  onClick={handleLogout}
                >
                  <LogOut size={16} /> Yes, Logout
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
