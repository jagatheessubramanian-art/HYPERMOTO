import React, { useState, useEffect } from 'react';
import { X, BarChart2, ArrowRight } from 'lucide-react';
import { formatPrice } from '../lib/currency';

export function CompareModal({ isOpen, onClose, bikes = [], currentBike, onSelectBike }) {
  const [bikeA, setBikeA] = useState(currentBike || bikes[0]);
  const [bikeB, setBikeB] = useState(bikes.find(b => b.id !== (currentBike?.id || bikes[0]?.id)) || bikes[1]);

  useEffect(() => {
    if (isOpen && currentBike) {
      setBikeA(currentBike);
      if (bikes.length >= 2) {
        const other = bikes.find(b => b.id !== currentBike.id) || bikes[1];
        setBikeB(other);
      }
    }
  }, [isOpen, currentBike, bikes]);

  if (!isOpen || !bikes || bikes.length < 2) return null;

  const maxHp = Math.max(...bikes.map(b => b.hp || 0), 100);
  const maxSpeed = Math.max(...bikes.map(b => b.top_speed || 0), 100);
  const maxTorque = Math.max(...bikes.map(b => b.torque || 0), 100);

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-container medium" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <div className="flex-row">
            <BarChart2 className="neon-icon" size={24} />
            <h3>SIDE-BY-SIDE SPECS COMPARISON</h3>
          </div>
          <button className="btn-close" onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        <div className="compare-body">
          {/* Selectors Row */}
          <div className="compare-selectors">
            <div className="select-col model-a">
              <label htmlFor="compare-model-a">
                <span className="select-dot cyan" /> Select Model A
              </label>
              <select
                id="compare-model-a"
                className="compare-select cyan"
                value={bikeA.id}
                onChange={e => setBikeA(bikes.find(b => b.id === e.target.value))}
              >
                {bikes.map(b => (
                  <option key={b.id} value={b.id}>{b.name} ({b.hp} HP)</option>
                ))}
              </select>
            </div>

            <div className="vs-badge">VS</div>

            <div className="select-col model-b">
              <label htmlFor="compare-model-b">
                <span className="select-dot purple" /> Select Model B
              </label>
              <select
                id="compare-model-b"
                className="compare-select purple"
                value={bikeB.id}
                onChange={e => setBikeB(bikes.find(b => b.id === e.target.value))}
              >
                {bikes.map(b => (
                  <option key={b.id} value={b.id}>{b.name} ({b.hp} HP)</option>
                ))}
              </select>
            </div>
          </div>

          {/* Side by Side Comparison Metrics */}
          <div className="metrics-comparison">
            {/* Metric 1: Horsepower */}
            <div className="metric-row">
              <div className="metric-header">
                <span className="val-a">{bikeA.hp} HP</span>
                <span className="metric-name">Horsepower (HP)</span>
                <span className="val-b">{bikeB.hp} HP</span>
              </div>
              <div className="metric-bars">
                <div className="bar-wrapper left">
                  <div className="bar-fill cyan" style={{ width: `${(bikeA.hp / maxHp) * 100}%` }}></div>
                </div>
                <div className="bar-wrapper right">
                  <div className="bar-fill purple" style={{ width: `${(bikeB.hp / maxHp) * 100}%` }}></div>
                </div>
              </div>
            </div>

            {/* Metric 2: Top Speed */}
            <div className="metric-row">
              <div className="metric-header">
                <span className="val-a">{bikeA.top_speed} km/h</span>
                <span className="metric-name">Top Speed</span>
                <span className="val-b">{bikeB.top_speed} km/h</span>
              </div>
              <div className="metric-bars">
                <div className="bar-wrapper left">
                  <div className="bar-fill cyan" style={{ width: `${(bikeA.top_speed / maxSpeed) * 100}%` }}></div>
                </div>
                <div className="bar-wrapper right">
                  <div className="bar-fill purple" style={{ width: `${(bikeB.top_speed / maxSpeed) * 100}%` }}></div>
                </div>
              </div>
            </div>

            {/* Metric 3: Torque */}
            <div className="metric-row">
              <div className="metric-header">
                <span className="val-a">{bikeA.torque} Nm</span>
                <span className="metric-name">Peak Torque</span>
                <span className="val-b">{bikeB.torque} Nm</span>
              </div>
              <div className="metric-bars">
                <div className="bar-wrapper left">
                  <div className="bar-fill cyan" style={{ width: `${(bikeA.torque / maxTorque) * 100}%` }}></div>
                </div>
                <div className="bar-wrapper right">
                  <div className="bar-fill purple" style={{ width: `${(bikeB.torque / maxTorque) * 100}%` }}></div>
                </div>
              </div>
            </div>

            {/* Engine & Price Cards */}
            <div className="spec-table-row">
              <div className="table-col left">
                <div className="compare-card-head">
                  <h5>{bikeA.name}</h5>
                  <span className="compare-card-price cyan">{formatPrice(bikeA.price)}</span>
                </div>
                <div className="compare-card-specs">
                  <p><strong>Engine:</strong> {bikeA.engine}</p>
                  <p><strong>Displacement:</strong> {bikeA.displacement}</p>
                  <p><strong>Weight:</strong> {bikeA.weight} kg</p>
                </div>
                <button
                  className="btn-select-3d cyan"
                  onClick={() => {
                    onSelectBike(bikeA);
                    onClose();
                  }}
                >
                  Inspect {bikeA.name} in 3D <ArrowRight size={14} />
                </button>
              </div>

              <div className="table-col right">
                <div className="compare-card-head">
                  <h5>{bikeB.name}</h5>
                  <span className="compare-card-price purple">{formatPrice(bikeB.price)}</span>
                </div>
                <div className="compare-card-specs">
                  <p><strong>Engine:</strong> {bikeB.engine}</p>
                  <p><strong>Displacement:</strong> {bikeB.displacement}</p>
                  <p><strong>Weight:</strong> {bikeB.weight} kg</p>
                </div>
                <button
                  className="btn-select-3d purple"
                  onClick={() => {
                    onSelectBike(bikeB);
                    onClose();
                  }}
                >
                  Inspect {bikeB.name} in 3D <ArrowRight size={14} />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
