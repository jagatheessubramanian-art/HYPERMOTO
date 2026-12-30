import React, { useState, useEffect } from 'react';
import { X, Trash2, ArrowRight, Sparkles, Database, Flame, Gauge, Zap } from 'lucide-react';
import { collection, query, where, getDocs, deleteDoc, doc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { formatPrice } from '../lib/currency';

const DEFAULT_GARAGE_IDS = [
  'ktm-duke-390',
  'ktm-rc-390',
  'bajaj-pulsar-ns200',
  'hero-splendor-plus',
  'yamaha-r15-v4',
  're-classic-350',
  'tvs-apache-rtr-200',
  'honda-shine-125'
];

export function GarageModal({
  isOpen,
  onClose,
  currentUser,
  bikes = [],
  onLoadCustomBuild,
  onOpenAuth
}) {
  const [garageItems, setGarageItems] = useState([]);
  const [isLoading, setIsLoading] = useState(false);

  const fetchGarage = async () => {
    const uid = currentUser?.uid || currentUser?.id;
    if (!uid) return;

    setIsLoading(true);
    try {
      const q = query(collection(db, 'garage'), where('uid', '==', uid));
      const snapshot = await getDocs(q);
      const items = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
      setGarageItems(items);
    } catch (err) {
      console.error('Error loading garage items:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen && currentUser) {
      fetchGarage();
    }
  }, [isOpen, currentUser]);

  const handleDeleteItem = async (itemId) => {
    try {
      await deleteDoc(doc(db, 'garage', String(itemId)));
      setGarageItems(prev => prev.filter(item => item.id !== itemId));
    } catch (err) {
      console.error('Error deleting garage item:', err);
    }
  };

  if (!isOpen) return null;

  const realBikes = bikes.filter(b => DEFAULT_GARAGE_IDS.includes(b.id));

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-container large" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <div className="flex-row">
            <Sparkles className="neon-icon" size={24} />
            <h3>MY PERSONAL 3D GARAGE COLLECTION</h3>
          </div>
          <button className="btn-close" onClick={onClose} aria-label="Close garage modal">
            <X size={20} />
          </button>
        </div>

        <div style={{ overflowY: 'auto', maxHeight: '78dvh', padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: '24px' }}>
          {/* Saved Custom Builds (if signed in) */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px', marginBottom: '12px' }}>
              <span className="section-label">My Saved Custom Builds</span>
              {!currentUser && (
                <button className="btn-action primary" style={{ padding: '6px 12px', fontSize: '12px' }} onClick={() => { onClose(); onOpenAuth(); }}>
                  <Database size={14} /> Sign In to Sync Builds
                </button>
              )}
            </div>

            {currentUser && garageItems.length > 0 ? (
              <div className="catalog-grid" style={{ padding: 0 }}>
                {garageItems.map(item => (
                  <div key={item.id} className="catalog-card">
                    <div className="card-top">
                      <div className="color-preview-pill">
                        <span className="color-swatch-sm" style={{ backgroundColor: item.primary_color }}></span>
                        <span style={{ fontSize: '11px', fontFamily: 'var(--font-mono)' }}>{item.finish} finish</span>
                      </div>
                      <span className="price-tag">{formatPrice(item.total_price || 0)}</span>
                    </div>

                    <h4 className="bike-title">{item.bike_name}</h4>

                    <div className="specs-row">
                      <div className="spec-pill">
                        <span>Wheel: {item.wheel_finish}</span>
                      </div>
                      <div className="spec-pill">
                        <span>Exhaust: {item.exhaust_style}</span>
                      </div>
                    </div>

                    <div className="card-actions">
                      <button
                        className="btn-card primary"
                        onClick={() => {
                          onLoadCustomBuild(item);
                          onClose();
                        }}
                      >
                        Load into 3D Stage <ArrowRight size={14} />
                      </button>
                      <button
                        className="btn-card secondary"
                        style={{ flex: '0 0 auto', padding: '10px' }}
                        onClick={() => handleDeleteItem(item.id)}
                        title="Remove from garage"
                      >
                        <Trash2 size={16} color="var(--accent-red)" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="empty-state" style={{ padding: '18px', border: '1px dashed var(--border-glass)', borderRadius: '14px' }}>
                <p style={{ fontSize: '13px' }}>
                  {isLoading
                    ? 'Loading your saved builds...'
                    : currentUser
                      ? 'No custom builds saved yet. Open the 3D Customizer to save your own, or pick a real bike below!'
                      : 'Sign in to save your custom builds. You can still load any real bike below directly into the 3D stage!'}
                </p>
              </div>
            )}
          </div>

          {/* Curated Real Bikes Garage Collection */}
          {realBikes.length > 0 && (
            <div>
              <div style={{ marginBottom: '12px' }}>
                <span className="section-label">Real Bikes Garage Fleet ({realBikes.length})</span>
              </div>

              <div className="catalog-grid" style={{ padding: 0 }}>
                {realBikes.map(bike => (
                  <div key={bike.id} className="catalog-card">
                    <div className="card-top">
                      <div className="color-preview-pill">
                        <span className="color-swatch-sm" style={{ backgroundColor: bike.accent_color, boxShadow: `0 0 8px ${bike.accent_color}` }}></span>
                        <span className="category-tag">{bike.category}</span>
                      </div>
                      <span className="price-tag">{formatPrice(bike.price)}</span>
                    </div>

                    <h4 className="bike-title">{bike.name}</h4>
                    <p className="bike-tagline">{bike.tagline}</p>

                    <div className="specs-row">
                      <div className="spec-pill">
                        <Flame size={13} color="#ff7800" />
                        <span>{bike.hp} HP</span>
                      </div>
                      <div className="spec-pill">
                        <Gauge size={13} color="#00f3ff" />
                        <span>{bike.top_speed} km/h</span>
                      </div>
                      <div className="spec-pill">
                        <Zap size={13} color="#a855f7" />
                        <span>{bike.torque} Nm</span>
                      </div>
                    </div>

                    <div className="engine-desc">
                      <strong>Engine:</strong> {bike.engine} ({bike.displacement})
                    </div>

                    <div className="card-actions">
                      <button
                        className="btn-card primary"
                        onClick={() => {
                          onLoadCustomBuild({
                            bike_id: bike.id,
                            primary_color: bike.accent_color,
                            finish: 'gloss',
                            wheel_finish: 'carbon-black',
                            exhaust_style: 'stock',
                            carbon_pkg: false
                          });
                          onClose();
                        }}
                      >
                        Load into 3D Stage <ArrowRight size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
