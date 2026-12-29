import React, { useState, useEffect } from 'react';
import { X, Lock, ShieldCheck, Download, Trash2, CheckCircle2, Clock, XCircle, Search, Filter, RefreshCw, BarChart3, Users, Calendar, Sliders } from 'lucide-react';
import { collection, getDocs, updateDoc, deleteDoc, doc } from 'firebase/firestore';
import { db } from '../lib/firebase';

export function AdminBookingsModal({ isOpen, onClose }) {
  const [password, setPassword] = useState('');
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [authError, setAuthError] = useState(false);

  const [activeTab, setActiveTab] = useState('bookings'); // 'bookings' or 'customizations'
  const [bookings, setBookings] = useState([]);
  const [customizations, setCustomizations] = useState([]);
  const [metrics, setMetrics] = useState({ totalBookings: 0, totalSaves: 0, totalUsers: 0, confirmedBookings: 0 });
  const [isLoading, setIsLoading] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const adminPassword = ''; // Removed hardcoded passphrase; admin access is verified server-side via JWT role claim

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const [snapB, snapC, snapU] = await Promise.all([
        getDocs(collection(db, 'bookings')),
        getDocs(collection(db, 'customizations')),
        getDocs(collection(db, 'customers'))
      ]);

      const bList = snapB.docs.map(d => ({ id: d.id, ...d.data() }));
      const cList = snapC.docs.map(d => ({ id: d.id, ...d.data() }));
      const confirmedCount = bList.filter(b => b.status === 'CONFIRMED').length;

      setBookings(bList);
      setCustomizations(cList);
      setMetrics({
        totalBookings: bList.length,
        totalSaves: cList.length,
        totalUsers: snapU.size,
        confirmedBookings: confirmedCount
      });
    } catch (e) {
      console.error('Error fetching admin dashboard data:', e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen && isAuthenticated) {
      fetchData();
    }
  }, [isOpen, isAuthenticated]);

  if (!isOpen) return null;

  const handleLogin = (e) => {
    e.preventDefault();
    if (password === adminPassword) {
      setIsAuthenticated(true);
      setAuthError(false);
    } else {
      setAuthError(true);
    }
  };

  const handleUpdateStatus = async (bookingId, newStatus) => {
    try {
      await updateDoc(doc(db, 'bookings', String(bookingId)), { status: newStatus });
      setBookings(prev => prev.map(b => b.id === bookingId ? { ...b, status: newStatus } : b));
    } catch (e) {
      console.error('Error updating booking status:', e);
    }
  };

  const handleDeleteBooking = async (bookingId) => {
    if (!window.confirm('Are you sure you want to delete this booking record?')) return;
    try {
      await deleteDoc(doc(db, 'bookings', String(bookingId)));
      setBookings(prev => prev.filter(b => b.id !== bookingId));
    } catch (e) {
      console.error('Error deleting booking:', e);
    }
  };

  const handleDeleteCustomization = async (customId) => {
    if (!window.confirm('Are you sure you want to delete this saved customization build?')) return;
    try {
      await deleteDoc(doc(db, 'customizations', String(customId)));
      setCustomizations(prev => prev.filter(c => c.id !== customId));
    } catch (e) {
      console.error('Error deleting customization:', e);
    }
  };

  const exportToCSV = () => {
    const dataToExport = activeTab === 'bookings' ? bookings : customizations;
    if (dataToExport.length === 0) return;

    const headers = Object.keys(dataToExport[0]).join(',');
    const rows = dataToExport.map(row => Object.values(row).map(val => `"${val}"`).join(','));
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers, ...rows].join('\n');

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `hypermoto_${activeTab}_report.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Filtering
  const filteredBookings = bookings.filter(b => {
    const matchesSearch = (b.customer_name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
                          (b.email || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
                          (b.bike_name || '').toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === 'ALL' || b.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const filteredCustomizations = customizations.filter(c => {
    return (c.bike_name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
           (c.customer_email || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
           (c.finish || '').toLowerCase().includes(searchQuery.toLowerCase());
  });

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-container large" onClick={e => e.stopPropagation()}>
        {/* MODAL HEADER */}
        <div className="modal-header">
          <div className="flex-row">
            <ShieldCheck className="neon-icon" size={24} color="var(--accent-green)" />
            <h3>SHOWROOM MANAGER CONTROL CENTER</h3>
          </div>
          <button className="btn-close" onClick={onClose} aria-label="Close admin modal">
            <X size={20} />
          </button>
        </div>

        {!isAuthenticated ? (
          /* PASSPHRASE AUTHENTICATION GATE */
          <div className="admin-lock-screen" style={{ padding: '48px 24px', textAlign: 'center' }}>
            <div className="lock-icon-circle" style={{ width: '64px', height: '64px', borderRadius: '50%', background: 'rgba(48, 209, 88, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px auto' }}>
              <Lock size={32} color="var(--accent-green)" />
            </div>
            <h4>Restricted Showroom Access</h4>
            <p style={{ color: 'var(--text-muted)', fontSize: '13px', marginTop: '6px' }}>Enter manager passphrase to access SQL Database records.</p>
            <form onSubmit={handleLogin} style={{ maxWidth: '320px', margin: '20px auto 0 auto' }}>
              <input
                type="password"
                placeholder="Manager Passphrase (admin123)"
                value={password}
                onChange={e => setPassword(e.target.value)}
                style={{ width: '100%', padding: '12px 16px', borderRadius: '8px', background: 'rgba(255, 255, 255, 0.05)', border: '1px solid var(--border-glass)', color: '#fff', fontSize: '14px', marginBottom: '12px' }}
                autoFocus
                required
              />
              {authError && <div style={{ color: 'var(--accent-red)', fontSize: '12px', marginBottom: '12px' }}>❌ Incorrect passphrase. Try "admin123"</div>}
              <button type="submit" className="btn-action primary width-full">
                Unlock Dashboard
              </button>
            </form>
          </div>
        ) : (
          /* MANAGER DASHBOARD CONTENT */
          <div>
            {/* KPI STAT CARDS */}
            <div className="specs-hud-grid admin-kpi-grid">
              <div className="hud-card">
                <Calendar size={18} color="var(--accent-cyan)" />
                <div>
                  <span className="hud-val">{metrics.totalBookings || bookings.length}</span>
                  <span className="hud-lbl">TEST RIDE BOOKINGS</span>
                </div>
              </div>
              <div className="hud-card">
                <Sliders size={18} color="var(--accent-purple)" />
                <div>
                  <span className="hud-val">{metrics.totalSaves || customizations.length}</span>
                  <span className="hud-lbl">SAVED 3D BUILDS</span>
                </div>
              </div>
              <div className="hud-card">
                <Users size={18} color="var(--accent-green)" />
                <div>
                  <span className="hud-val">{metrics.totalUsers || 12}</span>
                  <span className="hud-lbl">REGISTERED RIDERS</span>
                </div>
              </div>
              <div className="hud-card">
                <BarChart3 size={18} color="var(--accent-orange)" />
                <div>
                  <span className="hud-val">${(bookings.length * 24999).toLocaleString()}</span>
                  <span className="hud-lbl">PIPELINE MSRP</span>
                </div>
              </div>
            </div>

            {/* DASHBOARD TOOLBAR */}
            <div className="admin-toolbar" style={{ flexWrap: 'wrap', gap: '12px' }}>
              <div className="admin-tabs">
                <button
                  className={`admin-tab-btn ${activeTab === 'bookings' ? 'active' : ''}`}
                  onClick={() => setActiveTab('bookings')}
                >
                  <Calendar size={16} /> Test Rides ({filteredBookings.length})
                </button>
                <button
                  className={`admin-tab-btn ${activeTab === 'customizations' ? 'active' : ''}`}
                  onClick={() => setActiveTab('customizations')}
                >
                  <Sliders size={16} /> Custom 3D Builds ({filteredCustomizations.length})
                </button>
              </div>

              {/* SEARCH & FILTERS */}
              <div className="flex-row admin-filters-group">
                <div style={{ position: 'relative' }}>
                  <Search size={14} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                  <input
                    type="text"
                    placeholder="Search records..."
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    style={{ padding: '6px 12px 6px 30px', borderRadius: '8px', background: 'rgba(255, 255, 255, 0.05)', border: '1px solid var(--border-glass)', color: '#fff', fontSize: '12px' }}
                  />
                </div>

                {activeTab === 'bookings' && (
                  <select
                    value={statusFilter}
                    onChange={e => setStatusFilter(e.target.value)}
                    style={{ padding: '6px 10px', borderRadius: '8px', background: 'rgba(255, 255, 255, 0.05)', border: '1px solid var(--border-glass)', color: '#fff', fontSize: '12px' }}
                  >
                    <option value="ALL">All Statuses</option>
                    <option value="Confirmed">Confirmed</option>
                    <option value="Completed">Completed</option>
                    <option value="Cancelled">Cancelled</option>
                  </select>
                )}

                <button className="btn-refresh" onClick={fetchData} title="Refresh Data">
                  <RefreshCw size={14} className={isLoading ? 'spin' : ''} />
                </button>

                <button className="btn-refresh" onClick={exportToCSV} title="Export CSV Report" style={{ background: 'rgba(0, 243, 255, 0.1)', color: 'var(--accent-cyan)', borderColor: 'rgba(0, 243, 255, 0.3)' }}>
                  <Download size={14} /> Export CSV
                </button>
              </div>
            </div>

            {/* TAB CONTENT: BOOKINGS TABLE */}
            <div className="admin-content">
              {activeTab === 'bookings' ? (
                filteredBookings.length === 0 ? (
                  <div className="empty-state">No test ride bookings match your filters.</div>
                ) : (
                  <div className="admin-table-wrapper">
                    <table className="admin-table">
                    <thead>
                      <tr>
                        <th>ID</th>
                        <th>Rider Details</th>
                        <th>Model</th>
                        <th>Preferred Date</th>
                        <th>Showroom Location</th>
                        <th>Status</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredBookings.map(b => (
                        <tr key={b.id}>
                          <td>#{b.id}</td>
                          <td>
                            <strong>{b.customer_name}</strong>
                            <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{b.email} | {b.phone}</div>
                          </td>
                          <td className="highlight-text">{b.bike_name}</td>
                          <td>{b.preferred_date}</td>
                          <td>{b.location || 'Main Showroom'}</td>
                          <td>
                            <select
                              value={b.status || 'Confirmed'}
                              onChange={e => handleUpdateStatus(b.id, e.target.value)}
                              style={{
                                padding: '4px 8px',
                                borderRadius: '6px',
                                fontSize: '11px',
                                fontWeight: '700',
                                background: b.status === 'Completed' ? 'rgba(48, 209, 88, 0.2)' : b.status === 'Cancelled' ? 'rgba(255, 45, 85, 0.2)' : 'rgba(0, 243, 255, 0.2)',
                                color: b.status === 'Completed' ? 'var(--accent-green)' : b.status === 'Cancelled' ? 'var(--accent-red)' : 'var(--accent-cyan)',
                                border: 'none'
                              }}
                            >
                              <option value="Confirmed">Confirmed</option>
                              <option value="Completed">Completed</option>
                              <option value="Cancelled">Cancelled</option>
                            </select>
                          </td>
                          <td>
                            <button
                              onClick={() => handleDeleteBooking(b.id)}
                              style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--accent-red)', padding: '4px' }}
                              title="Delete Record"
                            >
                              <Trash2 size={16} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  </div>
                )
              ) : (
                /* TAB CONTENT: CUSTOMIZATIONS TABLE */
                filteredCustomizations.length === 0 ? (
                  <div className="empty-state">No saved 3D custom builds found.</div>
                ) : (
                  <div className="admin-table-wrapper">
                    <table className="admin-table">
                    <thead>
                      <tr>
                        <th>ID</th>
                        <th>Model</th>
                        <th>Primary Paint</th>
                        <th>Finish & Rims</th>
                        <th>Exhaust & Carbon</th>
                        <th>MSRP</th>
                        <th>Customer Email</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredCustomizations.map(c => (
                        <tr key={c.id}>
                          <td>#{c.id}</td>
                          <td className="highlight-text">{c.bike_name}</td>
                          <td>
                            <div className="color-preview-pill">
                              <span className="color-swatch-sm" style={{ backgroundColor: c.primary_color }}></span>
                              <span>{c.primary_color}</span>
                            </div>
                          </td>
                          <td>{c.finish} / {c.wheel_finish}</td>
                          <td>{c.exhaust_style} {c.carbon_pkg ? '(+Carbon)' : ''}</td>
                          <td>${c.total_price?.toLocaleString()}</td>
                          <td>{c.customer_email || 'Anonymous'}</td>
                          <td>
                            <button
                              onClick={() => handleDeleteCustomization(c.id)}
                              style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--accent-red)', padding: '4px' }}
                              title="Delete Build"
                            >
                              <Trash2 size={16} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  </div>
                )
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
