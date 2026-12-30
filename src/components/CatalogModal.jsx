import React, { useState } from 'react';
import { X, Search, Zap, Gauge, Flame, Shield, ArrowRight } from 'lucide-react';
import { formatPrice } from '../lib/currency';

export function CatalogModal({
  isOpen,
  onClose,
  bikes,
  selectedBike,
  onSelectBike,
  onOpenBooking,
  onOpenCompare
}) {
  const [activeCategory, setActiveCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

  if (!isOpen) return null;

  const categories = ['All', 'Sportbike', 'Electric Sport', 'Cruiser', 'Adventure'];

  const filteredBikes = (bikes || []).filter(b => {
    const matchesCat = activeCategory === 'All' || b.category === activeCategory;
    const nameStr = (b.name || '').toLowerCase();
    const engineStr = (b.engine || '').toLowerCase();
    const q = searchQuery.toLowerCase();
    const matchesSearch = nameStr.includes(q) || engineStr.includes(q);
    return matchesCat && matchesSearch;
  });

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-container large" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <div className="flex-row">
            <Zap className="neon-icon" size={24} />
            <h3>FLAGSHIP MOTORCYCLE CATALOG</h3>
          </div>
          <button className="btn-close" onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        <div className="catalog-toolbar">
          {/* Category Tabs */}
          <div className="category-tabs">
            {categories.map(cat => (
              <button
                key={cat}
                className={`tab-btn ${activeCategory === cat ? 'active' : ''}`}
                onClick={() => setActiveCategory(cat)}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Search Box */}
          <div className="search-box">
            <Search size={16} className="search-icon" />
            <input
              type="text"
              placeholder="Search by model or engine..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
            />
          </div>
        </div>

        {/* Bike Grid */}
        <div className="catalog-grid">
          {filteredBikes.map(b => (
            <div
              key={b.id}
              className={`catalog-card ${selectedBike?.id === b.id ? 'active' : ''}`}
            >
              <div className="card-top">
                <span className="category-tag">{b.category}</span>
                <span className="price-tag">{formatPrice(b.price)}</span>
              </div>

              <h4 className="bike-title">{b.name}</h4>
              <p className="bike-tagline">{b.tagline}</p>

              {/* Specs Pills */}
              <div className="specs-row">
                <div className="spec-pill">
                  <Flame size={14} color="#ff7800" />
                  <span>{b.hp} HP</span>
                </div>
                <div className="spec-pill">
                  <Gauge size={14} color="#00f3ff" />
                  <span>{b.top_speed} km/h</span>
                </div>
                <div className="spec-pill">
                  <Zap size={14} color="#a855f7" />
                  <span>{b.torque} Nm</span>
                </div>
              </div>

              <div className="engine-desc">
                <strong>Engine:</strong> {b.engine} ({b.displacement})
              </div>

              {/* Action buttons */}
              <div className="card-actions">
                <button
                  className="btn-card primary"
                  onClick={() => {
                    onSelectBike(b);
                    onClose();
                  }}
                >
                  Load in 3D <ArrowRight size={14} />
                </button>
                <button
                  className="btn-card secondary"
                  onClick={() => {
                    onSelectBike(b);
                    onOpenBooking();
                  }}
                >
                  Test Ride
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
