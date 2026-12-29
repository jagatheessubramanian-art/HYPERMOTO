import React, { useState, useEffect, useRef } from 'react';
import { Volume2, VolumeX, Play, Square, Gauge, Zap, Flame, X } from 'lucide-react';

export function EngineSoundSimulator({ isOpen, onClose, rpm, setRpm, isRevving, setIsRevving }) {
  const [engineStarted, setEngineStarted] = useState(false);
  const audioCtxRef = useRef(null);
  const osc1Ref = useRef(null);
  const osc2Ref = useRef(null);
  const filterRef = useRef(null);
  const gainRef = useRef(null);

  // Stop audio synth helper
  const stopEngineSound = () => {
    if (audioCtxRef.current) {
      try {
        if (osc1Ref.current) osc1Ref.current.stop();
        if (osc2Ref.current) osc2Ref.current.stop();
        audioCtxRef.current.close();
      } catch (e) {}
    }
    setEngineStarted(false);
    setIsRevving(false);
    setRpm(1000);
  };

  // Stop audio synth when modal closes or unmounts
  useEffect(() => {
    if (!isOpen && engineStarted) {
      stopEngineSound();
    }
  }, [isOpen, engineStarted]);

  useEffect(() => {
    return () => {
      stopEngineSound();
    };
  }, []);

  // Initialize Web Audio API synth
  const startEngineSound = () => {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      const ctx = new AudioCtx();
      audioCtxRef.current = ctx;

      // Oscillators for dual cylinder engine tone
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc1.type = 'sawtooth';
      osc2.type = 'square';

      // Base idle frequencies
      const freq = 45 + (rpm / 14000) * 220;
      osc1.frequency.setValueAtTime(freq, ctx.currentTime);
      osc2.frequency.setValueAtTime(freq * 1.5, ctx.currentTime);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(300 + (rpm / 14000) * 3500, ctx.currentTime);
      filter.Q.setValueAtTime(4.0, ctx.currentTime);

      gain.gain.setValueAtTime(0.2, ctx.currentTime);

      osc1.connect(filter);
      osc2.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      osc1.start();
      osc2.start();

      osc1Ref.current = osc1;
      osc2Ref.current = osc2;
      filterRef.current = filter;
      gainRef.current = gain;

      setEngineStarted(true);
      setIsRevving(true);
    } catch (e) {
      console.error('Audio synth error:', e);
    }
  };

  // Update audio synth frequency on RPM change
  useEffect(() => {
    if (engineStarted && audioCtxRef.current && osc1Ref.current && filterRef.current) {
      const ctx = audioCtxRef.current;
      const targetFreq = 45 + (rpm / 14000) * 240;
      const targetFilter = 300 + (rpm / 14000) * 3800;

      osc1Ref.current.frequency.setTargetAtTime(targetFreq, ctx.currentTime, 0.05);
      if (osc2Ref.current) osc2Ref.current.frequency.setTargetAtTime(targetFreq * 1.5, ctx.currentTime, 0.05);
      filterRef.current.frequency.setTargetAtTime(targetFilter, ctx.currentTime, 0.05);
    }
  }, [rpm, engineStarted]);

  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="sound-sim-modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <div className="flex-row">
            <Volume2 className="neon-icon" size={24} />
            <h3>ENGINE AUDIO SYNTH SIMULATOR</h3>
          </div>
          <button className="btn-close" onClick={onClose} aria-label="Close modal"><X size={20} /></button>
        </div>

        <div className="sound-sim-body">
          {/* Digital RPM Tachometer Display */}
          <div className="tachometer-card">
            <div className="tacho-header">
              <span>DIGITAL TACHOMETER</span>
              <span className={`status-pill ${engineStarted ? 'online' : 'offline'}`}>
                {engineStarted ? 'ENGINE RUNNING' : 'ENGINE OFF'}
              </span>
            </div>
            <div className="tacho-display">
              <span className="rpm-value">{rpm.toLocaleString()}</span>
              <span className="rpm-unit">RPM</span>
            </div>
            <div className="tacho-bar">
              <div
                className="tacho-fill"
                style={{
                  width: `${(rpm / 14000) * 100}%`,
                  backgroundColor: rpm > 11000 ? '#ff0044' : rpm > 8000 ? '#ff9500' : '#00f3ff'
                }}
              ></div>
            </div>
            <div className="tacho-labels">
              <span>0</span>
              <span>4K</span>
              <span>8K</span>
              <span>12K</span>
              <span className="redline">14K REDLINE</span>
            </div>
          </div>

          {/* Controls */}
          <div className="sound-controls">
            <div className="engine-toggle-box">
              {!engineStarted ? (
                <button className="btn-engine-start" onClick={startEngineSound}>
                  <Play size={20} /> START ENGINE SOUND
                </button>
              ) : (
                <button className="btn-engine-stop" onClick={stopEngineSound}>
                  <Square size={20} /> KILL SWITCH
                </button>
              )}
            </div>

            <div className="throttle-slider-box">
              <label className="slider-label">
                <Flame size={16} color="#ff7800" /> Throttle Position (RPM Rev Control)
              </label>
              <input
                type="range"
                min="1000"
                max="14000"
                step="100"
                value={rpm}
                disabled={!engineStarted}
                onChange={e => setRpm(Number(e.target.value))}
                className="rpm-slider"
              />
            </div>

            {/* Quick Rev Presets */}
            <div className="rev-presets">
              <button disabled={!engineStarted} onClick={() => setRpm(1200)} className="preset-btn">Idle (1.2K)</button>
              <button disabled={!engineStarted} onClick={() => setRpm(6000)} className="preset-btn">Cruising (6K)</button>
              <button disabled={!engineStarted} onClick={() => setRpm(10500)} className="preset-btn">Powerband (10.5K)</button>
              <button disabled={!engineStarted} onClick={() => setRpm(13800)} className="preset-btn redline">Redline (13.8K)</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
