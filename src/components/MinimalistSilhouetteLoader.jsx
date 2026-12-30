import React, { useState, useEffect, useRef } from 'react';
import { useProgress } from '@react-three/drei';

const STATUS_MESSAGES = [
  'Loading textures…',
  'Compiling shaders…',
  'Warming up the engine…'
];

export function MinimalistSilhouetteLoader({ onFinish }) {
  const { progress: realProgress, active } = useProgress();
  const [displayProgress, setDisplayProgress] = useState(0);
  const [fadeOut, setFadeOut] = useState(false);
  const [statusIndex, setStatusIndex] = useState(0);
  const mountTimeRef = useRef(Date.now());
  const finishedRef = useRef(false);

  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  // Rotate status text
  useEffect(() => {
    const id = setInterval(() => {
      setStatusIndex((prev) => (prev + 1) % STATUS_MESSAGES.length);
    }, 1100);
    return () => clearInterval(id);
  }, []);

  // Ease displayed number toward realProgress (or 100 once assets are ready)
  useEffect(() => {
    const target = active ? Math.max(realProgress, 10) : 100;

    const raf = requestAnimationFrame(() => {
      setDisplayProgress((prev) => {
        if (prefersReducedMotion) return target;
        const diff = target - prev;
        if (Math.abs(diff) < 0.5) return target;
        return prev + diff * 0.14;
      });
    });

    return () => cancelAnimationFrame(raf);
  }, [realProgress, active, displayProgress, prefersReducedMotion]);

  // Minimum 1.2s display, then snap needle to redline at 100% and fade out over 500ms
  useEffect(() => {
    if (finishedRef.current) return;
    if (displayProgress >= 99.5 && !active) {
      const elapsed = Date.now() - mountTimeRef.current;
      const remaining = Math.max(0, 1200 - elapsed);

      const timer = setTimeout(() => {
        finishedRef.current = true;
        setDisplayProgress(100);
        setTimeout(() => {
          setFadeOut(true);
          setTimeout(() => {
            if (onFinish) onFinish();
          }, 500);
        }, 250);
      }, remaining);

      return () => clearTimeout(timer);
    }
  }, [displayProgress, active, onFinish]);

  const pct = Math.min(100, Math.round(displayProgress));

  // Gauge geometry: 270-degree sweep (-135deg to +135deg)
  const radius = 112;
  const cx = 140;
  const cy = 140;
  const startAngle = -225;
  const sweepAngle = 270;
  const circumference = 2 * Math.PI * radius;
  const arcLength = (sweepAngle / 360) * circumference;
  const dashOffset = arcLength - (pct / 100) * arcLength;
  const needleRotation = -135 + (pct / 100) * 270;

  // 11 ticks from 0% to 100%
  const ticks = Array.from({ length: 11 }, (_, i) => {
    const frac = i / 10;
    const angleDeg = startAngle + frac * sweepAngle;
    const angleRad = (angleDeg * Math.PI) / 180;
    const innerR = radius - 16;
    const outerR = radius - 6;
    const isRedZone = frac >= 0.8;
    const isActive = frac * 100 <= pct;
    return {
      x1: cx + innerR * Math.cos(angleRad),
      y1: cy + innerR * Math.sin(angleRad),
      x2: cx + outerR * Math.cos(angleRad),
      y2: cy + outerR * Math.sin(angleRad),
      color: isRedZone ? '#f43f5e' : isActive ? '#22d3ee' : 'rgba(148, 163, 184, 0.35)'
    };
  });

  const texturesReady = pct >= 30;
  const shadersReady = pct >= 65;
  const modelReady = pct >= 95;

  return (
    <div
      className={`hyper-preloader-screen ${fadeOut ? 'fade-out' : ''}`}
      style={{
        background: '#070b14',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '18px',
        transition: prefersReducedMotion ? 'none' : 'opacity 500ms ease',
        fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
      }}
    >
      {/* BRAND TITLE */}
      <div
        style={{
          letterSpacing: '0.28em',
          fontSize: '0.95rem',
          fontWeight: 700,
          color: '#f8fafc',
          marginBottom: '4px'
        }}
      >
        HYPER<span style={{ color: '#22d3ee' }}>MOTO</span>&nbsp;&nbsp;3D
      </div>

      {/* SPEEDOMETER GAUGE */}
      <div style={{ position: 'relative', width: 280, height: 280 }}>
        <svg width="280" height="280" viewBox="0 0 280 280" aria-label={`Loading ${pct}%`}>
          <defs>
            <filter id="cyanGlow" x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur stdDeviation="4" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          <circle cx={cx} cy={cy} r={134} fill="none" stroke="rgba(148,163,184,0.08)" strokeWidth="1" />
          <circle cx={cx} cy={cy} r={124} fill="none" stroke="rgba(148,163,184,0.12)" strokeWidth="1" />

          {/* Background track */}
          <circle
            cx={cx}
            cy={cy}
            r={radius}
            fill="none"
            stroke="rgba(148, 163, 184, 0.14)"
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={`${arcLength} ${circumference}`}
            transform={`rotate(${startAngle} ${cx} ${cy})`}
          />

          {/* Dim red redline zone (last 20%) */}
          <circle
            cx={cx}
            cy={cy}
            r={radius}
            fill="none"
            stroke="rgba(244, 63, 94, 0.35)"
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={`${arcLength * 0.2} ${circumference}`}
            transform={`rotate(${startAngle + sweepAngle * 0.8} ${cx} ${cy})`}
          />

          {/* Cyan progress arc */}
          <circle
            cx={cx}
            cy={cy}
            r={radius}
            fill="none"
            stroke="#22d3ee"
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={`${arcLength} ${circumference}`}
            strokeDashoffset={dashOffset}
            transform={`rotate(${startAngle} ${cx} ${cy})`}
            filter="url(#cyanGlow)"
            style={{ transition: prefersReducedMotion ? 'none' : 'stroke-dashoffset 80ms linear' }}
          />

          {/* 11 Ticks */}
          {ticks.map((t, idx) => (
            <line
              key={idx}
              x1={t.x1}
              y1={t.y1}
              x2={t.x2}
              y2={t.y2}
              stroke={t.color}
              strokeWidth="2"
              strokeLinecap="round"
            />
          ))}

          {/* Rose needle */}
          <g
            transform={`rotate(${needleRotation} ${cx} ${cy})`}
            style={{ transition: prefersReducedMotion ? 'none' : 'transform 80ms linear' }}
          >
            <line
              x1={cx}
              y1={cy - 10}
              x2={cx}
              y2={cy - 86}
              stroke="#f43f5e"
              strokeWidth="3"
              strokeLinecap="round"
            />
            <circle cx={cx} cy={cy} r="9" fill="#070b14" stroke="#f43f5e" strokeWidth="3" />
          </g>
        </svg>

        {/* Center Percentage & Label */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            paddingTop: '36px',
            pointerEvents: 'none'
          }}
        >
          <div style={{ fontSize: '2.2rem', fontWeight: 800, color: '#ffffff', lineHeight: 1.1 }}>
            {pct}%
          </div>
          <div style={{ fontSize: '0.68rem', letterSpacing: '0.18em', color: '#94a3b8', marginTop: '6px' }}>
            LOADING SHOWROOM
          </div>
        </div>

        <span style={{ position: 'absolute', left: '36px', bottom: '12px', fontSize: '0.75rem', color: '#64748b' }}>
          0
        </span>
        <span style={{ position: 'absolute', right: '30px', bottom: '12px', fontSize: '0.75rem', color: '#f43f5e' }}>
          100
        </span>
      </div>

      {/* Linear Progress Bar */}
      <div className="loader-bar-container" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
        <div
          className="loader-bar-fill"
          style={{ width: `${pct}%` }}
        />
      </div>

      {/* Rotating Status Text */}
      <div style={{ fontSize: '0.9rem', color: '#cbd5e1', marginTop: '-4px' }}>
        {STATUS_MESSAGES[statusIndex]}
      </div>

      {/* Three Step Dots */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '20px', fontSize: '0.8rem', color: '#94a3b8' }}>
        <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <span
            style={{
              width: 7,
              height: 7,
              borderRadius: '50%',
              backgroundColor: texturesReady ? '#10b981' : '#f43f5e'
            }}
          />
          Textures
        </span>
        <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <span
            style={{
              width: 7,
              height: 7,
              borderRadius: '50%',
              backgroundColor: shadersReady ? '#10b981' : '#f43f5e'
            }}
          />
          Shaders
        </span>
        <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <span
            style={{
              width: 7,
              height: 7,
              borderRadius: '50%',
              backgroundColor: modelReady ? '#10b981' : '#f43f5e'
            }}
          />
          3D model
        </span>
      </div>
    </div>
  );
}
