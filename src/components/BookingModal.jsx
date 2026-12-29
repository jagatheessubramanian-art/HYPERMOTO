import React, { useState, useEffect } from 'react';
import { X, Calendar, User, Mail, Phone, MapPin, CheckCircle, Database, DollarSign, Calculator } from 'lucide-react';
import confetti from 'canvas-confetti';

export function BookingModal({
  isOpen,
  onClose,
  bikes = [],
  selectedBike,
  onSaveBooking
}) {
  const [formData, setFormData] = useState({
    bike_id: selectedBike?.id || bikes[0]?.id || 'apex-1000-rr',
    bike_name: selectedBike?.name || bikes[0]?.name || 'Apex 1000 RR',
    customer_name: '',
    email: '',
    phone: '',
    preferred_date: new Date(Date.now() + 86400000).toISOString().split('T')[0],
    location: 'Flagship Showroom Studio (Downtown)',
    notes: ''
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [bookingResult, setBookingResult] = useState(null);

  // Financing calculator state
  const [showFinancing, setShowFinancing] = useState(false);
  const [downPayment, setDownPayment] = useState(3000);
  const [termMonths, setTermMonths] = useState(48);

  useEffect(() => {
    if (isOpen && selectedBike) {
      setFormData(prev => ({
        ...prev,
        bike_id: selectedBike.id,
        bike_name: selectedBike.name
      }));
    }
  }, [isOpen, selectedBike]);

  if (!isOpen) return null;

  const currentBikeObj = bikes.find(b => b.id === formData.bike_id) || selectedBike || bikes[0];
  const bikePrice = currentBikeObj ? currentBikeObj.price : 24999;
  const loanPrincipal = Math.max(0, bikePrice - downPayment);
  const annualInterest = 0.069; // 6.9% APR
  const monthlyInterest = annualInterest / 12;
  const monthlyPayment = loanPrincipal > 0
    ? Math.round((loanPrincipal * monthlyInterest * Math.pow(1 + monthlyInterest, termMonths)) / (Math.pow(1 + monthlyInterest, termMonths) - 1))
    : 0;

  const handleBikeChange = (e) => {
    const bId = e.target.value;
    const bObj = bikes.find(b => b.id === bId);
    setFormData({
      ...formData,
      bike_id: bId,
      bike_name: bObj ? bObj.name : 'Superbike'
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const res = await onSaveBooking(formData);
      setIsSubmitting(false);
      setBookingResult(res);
      confetti({ particleCount: 100, spread: 80, origin: { y: 0.5 } });
    } catch (err) {
      console.error('Booking submission error:', err);
      setIsSubmitting(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-container medium" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <div className="flex-row">
            <Calendar className="neon-icon" size={24} />
            <h3>BOOK A TEST RIDE (SQL BACKEND)</h3>
          </div>
          <button className="btn-close" onClick={onClose} aria-label="Close modal">
            <X size={20} />
          </button>
        </div>

        {bookingResult ? (
          <div className="booking-success-box">
            <CheckCircle size={56} className="success-icon" />
            <h4>Test Ride Confirmed!</h4>
            <p>Your request has been stored directly into the <strong>SQL Database</strong>.</p>
            <div className="summary-card">
              <div><strong>Booking ID:</strong> #{bookingResult.id}</div>
              <div><strong>Motorcycle:</strong> {bookingResult.bike_name}</div>
              <div><strong>Name:</strong> {bookingResult.customer_name}</div>
              <div><strong>Date:</strong> {bookingResult.preferred_date}</div>
              <div><strong>Location:</strong> {bookingResult.location}</div>
            </div>
            <button
              className="btn-action primary width-full"
              onClick={() => {
                setBookingResult(null);
                onClose();
              }}
            >
              Done & Return to Showroom
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="booking-form">
            <div className="form-group">
              <label>Select Motorcycle Model</label>
              <select value={formData.bike_id} onChange={handleBikeChange} required>
                {bikes.map(b => (
                  <option key={b.id} value={b.id}>{b.name} - ${b.price.toLocaleString()} ({b.hp} HP)</option>
                ))}
              </select>
            </div>

            {/* FINANCING ESTIMATOR TOGGLE & BOX (Task 17) */}
            <div className="customizer-section" style={{ margin: '4px 0' }}>
              <button
                type="button"
                className={`option-btn toggle ${showFinancing ? 'active' : ''}`}
                onClick={() => setShowFinancing(!showFinancing)}
              >
                <div className="flex-row">
                  <Calculator size={16} />
                  <span>Est. Financing Calculator (6.9% APR)</span>
                </div>
                <span className="badge-price">${monthlyPayment}/mo</span>
              </button>

              {showFinancing && (
                <div className="config-price-card" style={{ flexDirection: 'column', gap: '12px', marginTop: '6px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', alignItems: 'center' }}>
                    <span className="price-label">Estimated Monthly Payment ({termMonths} mos)</span>
                    <span className="price-total">${monthlyPayment} <small style={{ fontSize: '12px', color: 'var(--text-muted)' }}>/month</small></span>
                  </div>
                  <div className="financing-controls-row">
                    <div style={{ flex: 1 }}>
                      <label style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>Down Payment: ${downPayment.toLocaleString()}</label>
                      <input
                        type="range"
                        min="1000"
                        max="15000"
                        step="500"
                        value={downPayment}
                        onChange={e => setDownPayment(Number(e.target.value))}
                        style={{ width: '100%' }}
                      />
                    </div>
                    <div style={{ flex: 1 }}>
                      <label style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>Term Length</label>
                      <div className="category-tabs" style={{ gap: '4px' }}>
                        {[36, 48, 60].map(m => (
                          <button
                            type="button"
                            key={m}
                            className={`tab-btn ${termMonths === m ? 'active' : ''}`}
                            style={{ padding: '4px 8px', fontSize: '11px' }}
                            onClick={() => setTermMonths(m)}
                          >
                            {m}m
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="form-row">
              <div className="form-group">
                <label><User size={14} /> Full Name</label>
                <input
                  type="text"
                  placeholder="e.g. Alex Mercer"
                  value={formData.customer_name}
                  onChange={e => setFormData({ ...formData, customer_name: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label><Mail size={14} /> Email Address</label>
                <input
                  type="email"
                  placeholder="alex@example.com"
                  value={formData.email}
                  onChange={e => setFormData({ ...formData, email: e.target.value })}
                  required
                />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label><Phone size={14} /> Phone Number</label>
                <input
                  type="tel"
                  placeholder="+1 (555) 019-2834"
                  value={formData.phone}
                  onChange={e => setFormData({ ...formData, phone: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label><Calendar size={14} /> Preferred Test Date</label>
                <input
                  type="date"
                  value={formData.preferred_date}
                  onChange={e => setFormData({ ...formData, preferred_date: e.target.value })}
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label><MapPin size={14} /> Showroom Location</label>
              <select
                value={formData.location}
                onChange={e => setFormData({ ...formData, location: e.target.value })}
              >
                <option value="Flagship Showroom Studio (Downtown)">Flagship Showroom Studio (Downtown)</option>
                <option value="High-Speed Track & Test Center">High-Speed Track & Test Center</option>
                <option value="Metropolitan Experience Center">Metropolitan Experience Center</option>
              </select>
            </div>

            <div className="form-group">
              <label>Special Requests or Riding License Notes</label>
              <textarea
                placeholder="e.g. A2 license holder, helmet size L request..."
                rows="2"
                value={formData.notes}
                onChange={e => setFormData({ ...formData, notes: e.target.value })}
              ></textarea>
            </div>

            <div className="form-footer">
              <div className="db-info">
                <Database size={14} /> Submits directly to backend SQL Database table `bookings`
              </div>
              <button type="submit" className="btn-action primary" disabled={isSubmitting}>
                {isSubmitting ? 'Saving to SQL DB...' : 'Confirm Test Ride Booking'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
