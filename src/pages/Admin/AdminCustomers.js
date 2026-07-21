import React, { useState, useEffect, useCallback } from 'react';
import { supabase } from '../../lib/supabaseClient';
import toast from 'react-hot-toast';

const AdminCustomers = () => {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [editModal, setEditModal] = useState(null);   // customer object being edited
  const [viewModal, setViewModal] = useState(null);   // customer object for detail view
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(null); // customer to confirm delete

  const [form, setForm] = useState({ full_name: '', phone: '', address: '' });

  // ─── Fetch all customers ───────────────────────────────────────────────
  const fetchCustomers = useCallback(async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('role', 'customer')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setCustomers(data || []);
    } catch (err) {
      toast.error('Failed to load customers.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchCustomers(); }, [fetchCustomers]);

  // ─── Search filter ─────────────────────────────────────────────────────
  const filtered = customers.filter(c => {
    const q = search.toLowerCase();
    return (
      (c.full_name || '').toLowerCase().includes(q) ||
      (c.phone || '').toLowerCase().includes(q) ||
      (c.address || '').toLowerCase().includes(q)
    );
  });

  // ─── Open edit modal ───────────────────────────────────────────────────
  const openEdit = (customer) => {
    setForm({ full_name: customer.full_name || '', phone: customer.phone || '', address: customer.address || '' });
    setEditModal(customer);
  };

  // ─── Save edit ─────────────────────────────────────────────────────────
  const handleSave = async () => {
    if (!form.full_name.trim()) return toast.error('Name is required.');
    setSaving(true);
    try {
      const { error } = await supabase
        .from('profiles')
        .update({
          full_name: form.full_name.trim(),
          phone: form.phone.trim(),
          address: form.address.trim(),
          updated_at: new Date().toISOString(),
        })
        .eq('id', editModal.id);

      if (error) throw error;
      toast.success('Customer updated successfully!');
      setEditModal(null);
      fetchCustomers();
    } catch (err) {
      toast.error(err.message || 'Failed to update customer.');
    } finally {
      setSaving(false);
    }
  };

  // ─── Delete customer ───────────────────────────────────────────────────
  const handleDelete = async () => {
    if (!confirmDelete) return;
    setDeleting(true);
    try {
      // Delete from auth (cascades to profiles via FK)
      const { error } = await supabase.auth.admin.deleteUser(confirmDelete.id);
      if (error) throw error;
      toast.success('Customer account deleted.');
      setConfirmDelete(null);
      fetchCustomers();
    } catch (err) {
      toast.error(err.message || 'Failed to delete customer.');
    } finally {
      setDeleting(false);
    }
  };

  const initials = (name) => (name || 'U').split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  const avatarColor = (id = '') => {
    const colors = ['#3F8CFF','#10B981','#F59E0B','#8B5CF6','#EC4899','#06B6D4','#EF4444'];
    const idx = id.charCodeAt(0) % colors.length;
    return colors[idx];
  };

  return (
    <>
      <style>{`
        .customers-page { animation: fadeIn 0.3s ease; }
        @keyframes fadeIn { from { opacity:0; transform:translateY(8px); } to { opacity:1; transform:translateY(0); } }

        /* Header */
        .customers-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 24px; flex-wrap: wrap; gap: 12px; }
        .customers-header-left h1 { font-size: 24px; font-weight: 800; color: var(--text-primary); letter-spacing: -0.6px; }
        .customers-header-left p { font-size: 13px; color: var(--text-secondary); margin-top: 3px; font-weight: 500; }

        /* Stats row */
        .stats-row { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; margin-bottom: 24px; }
        .stat-card { background: var(--bg-card); border: 1px solid var(--border); border-radius: 16px; padding: 20px 22px; display: flex; align-items: center; gap: 16px; box-shadow: var(--shadow-sm); transition: background 0.3s, border-color 0.3s; }
        .stat-icon { width: 48px; height: 48px; border-radius: 14px; display: flex; align-items: center; justify-content: center; font-size: 22px; flex-shrink: 0; }
        .stat-label { font-size: 12px; font-weight: 700; color: var(--text-secondary); text-transform: uppercase; letter-spacing: 0.5px; }
        .stat-value { font-size: 28px; font-weight: 800; color: var(--text-primary); letter-spacing: -0.8px; margin-top: 2px; }

        /* Search bar */
        .search-bar { background: var(--bg-card); border: 1px solid var(--border); border-radius: 16px; padding: 18px 22px; margin-bottom: 20px; display: flex; align-items: center; gap: 14px; box-shadow: var(--shadow-sm); transition: background 0.3s, border-color 0.3s; }
        .search-input-wrap { flex: 1; display: flex; align-items: center; gap: 10px; }
        .search-input-wrap i { font-size: 20px; color: var(--text-secondary); }
        .search-input { flex: 1; border: none; outline: none; font-size: 14px; font-weight: 500; color: var(--text-primary); background: transparent; font-family: inherit; }
        .search-input::placeholder { color: var(--text-secondary); }
        .search-count { font-size: 12px; font-weight: 700; color: var(--text-secondary); background: var(--bg-section); padding: 4px 12px; border-radius: 99px; border: 1px solid var(--border); white-space: nowrap; }

        /* Customer grid */
        .customer-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(320px, 1fr)); gap: 16px; }

        /* Customer card */
        .customer-card { background: var(--bg-card); border: 1px solid var(--border); border-radius: 18px; padding: 22px; box-shadow: var(--shadow-sm); transition: all 0.2s ease; position: relative; overflow: hidden; }
        .customer-card:hover { transform: translateY(-2px); box-shadow: var(--shadow-md); border-color: #3F8CFF40; }
        .customer-card-top { display: flex; align-items: flex-start; gap: 14px; margin-bottom: 16px; }
        .cust-avatar { width: 48px; height: 48px; border-radius: 14px; display: flex; align-items: center; justify-content: center; font-size: 16px; font-weight: 800; color: white; flex-shrink: 0; }
        .cust-info { flex: 1; min-width: 0; }
        .cust-name { font-size: 16px; font-weight: 800; color: var(--text-primary); letter-spacing: -0.3px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .cust-joined { font-size: 11px; color: var(--text-secondary); font-weight: 600; margin-top: 3px; }
        .customer-badge { font-size: 10px; font-weight: 800; padding: 4px 10px; border-radius: 99px; background: #EBF3FF; color: #3F8CFF; border: 1px solid #BFDBFE; text-transform: uppercase; letter-spacing: 0.5px; }

        /* Detail rows inside card */
        .cust-detail-row { display: flex; align-items: center; gap: 10px; padding: 8px 0; border-top: 1px solid var(--border); }
        .cust-detail-row:first-child { border-top: none; }
        .cust-detail-icon { width: 28px; height: 28px; border-radius: 8px; background: var(--bg-section); display: flex; align-items: center; justify-content: center; font-size: 14px; color: var(--text-secondary); flex-shrink: 0; }
        .cust-detail-text { font-size: 13px; font-weight: 600; color: var(--text-primary); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .cust-detail-empty { color: var(--text-secondary); font-style: italic; font-weight: 400; }

        /* Card actions */
        .customer-card-actions { display: flex; gap: 8px; margin-top: 16px; padding-top: 14px; border-top: 1px solid var(--border); }
        .card-btn { flex: 1; padding: 10px 14px; border-radius: 10px; border: 1.5px solid var(--border); background: var(--bg-section); font-size: 13px; font-weight: 700; cursor: pointer; font-family: inherit; display: flex; align-items: center; justify-content: center; gap: 6px; transition: all 0.2s; color: var(--text-primary); }
        .card-btn:hover { background: var(--bg-hover); }
        .card-btn.edit { color: #3F8CFF; border-color: #BFDBFE; background: #EBF3FF; }
        .card-btn.edit:hover { background: #DBEAFE; }
        .card-btn.view { color: #10B981; border-color: #A7F3D0; background: #ECFDF5; }
        .card-btn.view:hover { background: #D1FAE5; }
        .card-btn.delete { color: #FF5A5F; border-color: #FFD1D2; background: #FFEFEF; }
        .card-btn.delete:hover { background: #FFE0E0; }

        /* Empty state */
        .empty-state { text-align: center; padding: 60px 40px; background: var(--bg-card); border-radius: 18px; border: 1px solid var(--border); }
        .empty-icon { font-size: 48px; color: var(--text-secondary); margin-bottom: 12px; }
        .empty-title { font-size: 18px; font-weight: 800; color: var(--text-primary); margin-bottom: 6px; }
        .empty-desc { font-size: 14px; color: var(--text-secondary); }

        /* Modal overlay */
        .modal-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.5); backdrop-filter: blur(4px); z-index: 999; display: flex; align-items: center; justify-content: center; padding: 20px; animation: fadeOverlay 0.2s ease; }
        @keyframes fadeOverlay { from { opacity: 0; } to { opacity: 1; } }
        .modal-box { background: var(--bg-card); border-radius: 20px; padding: 32px; width: 100%; max-width: 480px; box-shadow: 0 24px 80px rgba(0,0,0,0.25); animation: slideModal 0.25s ease; border: 1px solid var(--border); }
        @keyframes slideModal { from { opacity:0; transform: translateY(16px) scale(0.97); } to { opacity:1; transform: translateY(0) scale(1); } }
        .modal-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 24px; }
        .modal-title { font-size: 18px; font-weight: 800; color: var(--text-primary); letter-spacing: -0.3px; }
        .modal-close { width: 32px; height: 32px; border-radius: 8px; border: 1px solid var(--border); background: var(--bg-section); display: flex; align-items: center; justify-content: center; cursor: pointer; color: var(--text-secondary); font-size: 18px; transition: all 0.2s; }
        .modal-close:hover { background: var(--bg-hover); color: var(--text-primary); }
        .modal-field { margin-bottom: 16px; }
        .modal-label { display: block; font-size: 12px; font-weight: 700; color: var(--text-secondary); margin-bottom: 6px; text-transform: uppercase; letter-spacing: 0.5px; }
        .modal-input { width: 100%; padding: 12px 16px; border: 1.5px solid var(--border); border-radius: 12px; font-size: 14px; font-weight: 500; color: var(--text-primary); font-family: inherit; transition: all 0.2s; outline: none; background: var(--bg-input); }
        .modal-input:focus { border-color: var(--blue); box-shadow: 0 0 0 4px rgba(63,140,255,0.1); }
        .modal-textarea { resize: vertical; min-height: 90px; }
        .modal-actions { display: flex; gap: 10px; margin-top: 24px; }
        .modal-btn { flex: 1; padding: 13px 20px; border-radius: 12px; font-size: 14px; font-weight: 700; cursor: pointer; font-family: inherit; transition: all 0.2s; display: flex; align-items: center; justify-content: center; gap: 8px; border: none; }
        .modal-btn.primary { background: linear-gradient(135deg, #3F8CFF 0%, #1A73E8 100%); color: white; box-shadow: 0 4px 14px rgba(63,140,255,0.3); }
        .modal-btn.primary:hover:not(:disabled) { transform: translateY(-1px); box-shadow: 0 6px 20px rgba(63,140,255,0.4); }
        .modal-btn.primary:disabled { opacity: 0.6; cursor: not-allowed; }
        .modal-btn.secondary { background: var(--bg-section); color: var(--text-secondary); border: 1.5px solid var(--border); }
        .modal-btn.secondary:hover { background: var(--bg-hover); }
        .modal-btn.danger { background: linear-gradient(135deg, #FF5A5F, #E03034); color: white; box-shadow: 0 4px 14px rgba(255,90,95,0.3); }
        .modal-btn.danger:hover:not(:disabled) { transform: translateY(-1px); box-shadow: 0 6px 20px rgba(255,90,95,0.4); }
        .modal-btn.danger:disabled { opacity: 0.6; cursor: not-allowed; }

        /* View detail rows in modal */
        .view-detail { display: flex; align-items: center; gap: 14px; padding: 14px 0; border-bottom: 1px solid var(--border); }
        .view-detail:last-child { border-bottom: none; }
        .view-detail-icon { width: 40px; height: 40px; border-radius: 12px; display: flex; align-items: center; justify-content: center; font-size: 18px; flex-shrink: 0; }
        .view-detail-label { font-size: 11px; font-weight: 700; color: var(--text-secondary); text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 2px; }
        .view-detail-value { font-size: 14px; font-weight: 600; color: var(--text-primary); }

        /* Skeleton */
        .cust-skeleton { background: var(--bg-card); border: 1px solid var(--border); border-radius: 18px; padding: 22px; }
        .skel-line { height: 14px; border-radius: 7px; background: linear-gradient(90deg, var(--border) 25%, var(--bg-hover) 50%, var(--border) 75%); background-size: 200% 100%; animation: shimmer 1.5s infinite; margin-bottom: 10px; }
        @keyframes shimmer { from { background-position: 200% 0; } to { background-position: -200% 0; } }

        /* Warning box in delete modal */
        .delete-warning { background: #FFEFEF; border: 1px solid #FFD1D2; border-radius: 12px; padding: 16px; margin-bottom: 20px; display: flex; align-items: flex-start; gap: 12px; }
        .delete-warning i { font-size: 22px; color: #FF5A5F; flex-shrink: 0; margin-top: 1px; }
        .delete-warning-text { font-size: 14px; color: #C0383B; line-height: 1.6; font-weight: 500; }
        .delete-warning-text strong { font-weight: 800; }

        @media (max-width: 768px) {
          .stats-row { grid-template-columns: 1fr; }
          .customer-grid { grid-template-columns: 1fr; }
        }
      `}</style>

      <div className="customers-page">
        {/* ─── Header ─────────────────────────────────────────────────── */}
        <div className="customers-header">
          <div className="customers-header-left">
            <h1>Customer Management</h1>
            <p>View and edit all registered customer accounts.</p>
          </div>
        </div>

        {/* ─── Stats ──────────────────────────────────────────────────── */}
        <div className="stats-row">
          <div className="stat-card">
            <div className="stat-icon" style={{ background: '#EBF3FF' }}>
              <i className="bx bx-group" style={{ color: '#3F8CFF' }} />
            </div>
            <div>
              <div className="stat-label">Total Customers</div>
              <div className="stat-value">{loading ? '—' : customers.length}</div>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon" style={{ background: '#ECFDF5' }}>
              <i className="bx bx-check-shield" style={{ color: '#10B981' }} />
            </div>
            <div>
              <div className="stat-label">With Phone</div>
              <div className="stat-value">{loading ? '—' : customers.filter(c => c.phone).length}</div>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon" style={{ background: '#FFF7ED' }}>
              <i className="bx bx-map-pin" style={{ color: '#F59E0B' }} />
            </div>
            <div>
              <div className="stat-label">With Address</div>
              <div className="stat-value">{loading ? '—' : customers.filter(c => c.address).length}</div>
            </div>
          </div>
        </div>

        {/* ─── Search ─────────────────────────────────────────────────── */}
        <div className="search-bar">
          <div className="search-input-wrap">
            <i className="bx bx-search" />
            <input
              className="search-input"
              placeholder="Search by name, phone or address..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
            {search && (
              <button
                onClick={() => setSearch('')}
                style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', fontSize: 18, display: 'flex' }}
              >
                <i className="bx bx-x" />
              </button>
            )}
          </div>
          <div className="search-count">
            {filtered.length} of {customers.length} customers
          </div>
        </div>

        {/* ─── Grid ───────────────────────────────────────────────────── */}
        {loading ? (
          <div className="customer-grid">
            {[1,2,3,4,5,6].map(i => (
              <div key={i} className="cust-skeleton">
                <div className="skel-line" style={{ width: '60%', height: 18, marginBottom: 14 }} />
                <div className="skel-line" style={{ width: '40%' }} />
                <div className="skel-line" style={{ width: '80%' }} />
                <div className="skel-line" style={{ width: '55%' }} />
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon"><i className="bx bx-user-x" /></div>
            <div className="empty-title">{search ? 'No customers found' : 'No customers yet'}</div>
            <div className="empty-desc">{search ? `No results for "${search}"` : 'Customer accounts will appear here once they sign up.'}</div>
          </div>
        ) : (
          <div className="customer-grid">
            {filtered.map(c => (
              <div key={c.id} className="customer-card">
                <div className="customer-card-top">
                  <div className="cust-avatar" style={{ background: avatarColor(c.id) }}>
                    {initials(c.full_name)}
                  </div>
                  <div className="cust-info">
                    <div className="cust-name">{c.full_name || 'Unnamed Customer'}</div>
                    <div className="cust-joined">Joined {new Date(c.created_at).toLocaleDateString('en-LK', { month: 'short', day: 'numeric', year: 'numeric' })}</div>
                  </div>
                  <span className="customer-badge">Customer</span>
                </div>

                <div className="cust-detail-row">
                  <div className="cust-detail-icon"><i className="bx bx-phone" /></div>
                  <div className="cust-detail-text">{c.phone || <span className="cust-detail-empty">No phone</span>}</div>
                </div>
                <div className="cust-detail-row">
                  <div className="cust-detail-icon"><i className="bx bx-map-pin" /></div>
                  <div className="cust-detail-text">{c.address || <span className="cust-detail-empty">No address</span>}</div>
                </div>
                <div className="cust-detail-row">
                  <div className="cust-detail-icon"><i className="bx bx-id-card" /></div>
                  <div className="cust-detail-text" style={{ fontSize: 11, fontFamily: 'monospace', letterSpacing: 0 }}>{c.id.slice(0, 20)}...</div>
                </div>

                <div className="customer-card-actions">
                  <button className="card-btn view" onClick={() => setViewModal(c)}>
                    <i className="bx bx-show" /> View
                  </button>
                  <button className="card-btn edit" onClick={() => openEdit(c)}>
                    <i className="bx bx-edit" /> Edit
                  </button>
                  <button className="card-btn delete" onClick={() => setConfirmDelete(c)}>
                    <i className="bx bx-trash" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ─── VIEW MODAL ─────────────────────────────────────────────────── */}
      {viewModal && (
        <div className="modal-overlay" onClick={() => setViewModal(null)}>
          <div className="modal-box" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">Customer Details</div>
              <button className="modal-close" onClick={() => setViewModal(null)}><i className="bx bx-x" /></button>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 20 }}>
              <div className="cust-avatar" style={{ width: 60, height: 60, borderRadius: 18, fontSize: 22, background: avatarColor(viewModal.id) }}>
                {initials(viewModal.full_name)}
              </div>
              <div>
                <div style={{ fontSize: 20, fontWeight: 800, color: 'var(--text-primary)', letterSpacing: '-0.4px' }}>{viewModal.full_name || 'Unnamed'}</div>
                <div style={{ fontSize: 12, color: 'var(--text-secondary)', fontWeight: 600, marginTop: 3 }}>Customer Account</div>
              </div>
            </div>

            <div className="view-detail">
              <div className="view-detail-icon" style={{ background: '#EBF3FF' }}><i className="bx bx-phone" style={{ color: '#3F8CFF' }} /></div>
              <div>
                <div className="view-detail-label">Phone Number</div>
                <div className="view-detail-value">{viewModal.phone || '—'}</div>
              </div>
            </div>
            <div className="view-detail">
              <div className="view-detail-icon" style={{ background: '#FFF7ED' }}><i className="bx bx-map-pin" style={{ color: '#F59E0B' }} /></div>
              <div>
                <div className="view-detail-label">Address</div>
                <div className="view-detail-value">{viewModal.address || '—'}</div>
              </div>
            </div>
            <div className="view-detail">
              <div className="view-detail-icon" style={{ background: '#ECFDF5' }}><i className="bx bx-calendar" style={{ color: '#10B981' }} /></div>
              <div>
                <div className="view-detail-label">Joined</div>
                <div className="view-detail-value">{new Date(viewModal.created_at).toLocaleDateString('en-LK', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</div>
              </div>
            </div>
            <div className="view-detail">
              <div className="view-detail-icon" style={{ background: 'var(--bg-section)' }}><i className="bx bx-time" style={{ color: 'var(--text-secondary)' }} /></div>
              <div>
                <div className="view-detail-label">Last Updated</div>
                <div className="view-detail-value">{new Date(viewModal.updated_at).toLocaleDateString('en-LK', { year: 'numeric', month: 'short', day: 'numeric' })}</div>
              </div>
            </div>
            <div className="view-detail">
              <div className="view-detail-icon" style={{ background: 'var(--bg-section)' }}><i className="bx bx-id-card" style={{ color: 'var(--text-secondary)' }} /></div>
              <div>
                <div className="view-detail-label">Account ID</div>
                <div className="view-detail-value" style={{ fontFamily: 'monospace', fontSize: 12 }}>{viewModal.id}</div>
              </div>
            </div>

            <div className="modal-actions">
              <button className="modal-btn primary" onClick={() => { setViewModal(null); openEdit(viewModal); }}>
                <i className="bx bx-edit" /> Edit Details
              </button>
              <button className="modal-btn secondary" onClick={() => setViewModal(null)}>Close</button>
            </div>
          </div>
        </div>
      )}

      {/* ─── EDIT MODAL ─────────────────────────────────────────────────── */}
      {editModal && (
        <div className="modal-overlay" onClick={() => setEditModal(null)}>
          <div className="modal-box" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div className="cust-avatar" style={{ width: 40, height: 40, borderRadius: 12, fontSize: 14, background: avatarColor(editModal.id) }}>
                  {initials(editModal.full_name)}
                </div>
                <div className="modal-title">Edit Customer</div>
              </div>
              <button className="modal-close" onClick={() => setEditModal(null)}><i className="bx bx-x" /></button>
            </div>

            <div className="modal-field">
              <label className="modal-label">Full Name <span style={{ color: '#FF5A5F' }}>*</span></label>
              <input
                className="modal-input"
                placeholder="e.g. John Perera"
                value={form.full_name}
                onChange={e => setForm(f => ({ ...f, full_name: e.target.value }))}
              />
            </div>
            <div className="modal-field">
              <label className="modal-label">Phone Number</label>
              <input
                className="modal-input"
                placeholder="e.g. +94771234567"
                value={form.phone}
                onChange={e => setForm(f => ({ ...f, phone: e.target.value }))}
              />
            </div>
            <div className="modal-field">
              <label className="modal-label">Delivery Address</label>
              <textarea
                className="modal-input modal-textarea"
                placeholder="e.g. 12/A, Galle Road, Colombo 03"
                value={form.address}
                onChange={e => setForm(f => ({ ...f, address: e.target.value }))}
              />
            </div>

            <div className="modal-actions">
              <button className="modal-btn primary" onClick={handleSave} disabled={saving}>
                {saving ? <><i className="bx bx-loader-alt bx-spin" /> Saving...</> : <><i className="bx bx-check" /> Save Changes</>}
              </button>
              <button className="modal-btn secondary" onClick={() => setEditModal(null)} disabled={saving}>Cancel</button>
            </div>
          </div>
        </div>
      )}

      {/* ─── DELETE CONFIRM MODAL ────────────────────────────────────────── */}
      {confirmDelete && (
        <div className="modal-overlay" onClick={() => setConfirmDelete(null)}>
          <div className="modal-box" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title" style={{ color: '#FF5A5F' }}>
                <i className="bx bx-error-circle" style={{ marginRight: 8, verticalAlign: 'middle' }} />
                Delete Customer
              </div>
              <button className="modal-close" onClick={() => setConfirmDelete(null)}><i className="bx bx-x" /></button>
            </div>

            <div className="delete-warning">
              <i className="bx bx-error-alt" />
              <div className="delete-warning-text">
                You are about to permanently delete <strong>{confirmDelete.full_name || 'this customer'}'s</strong> account.
                This will remove all their data including orders and payment history. <strong>This action cannot be undone.</strong>
              </div>
            </div>

            <div className="modal-actions">
              <button className="modal-btn danger" onClick={handleDelete} disabled={deleting}>
                {deleting ? <><i className="bx bx-loader-alt bx-spin" /> Deleting...</> : <><i className="bx bx-trash" /> Delete Permanently</>}
              </button>
              <button className="modal-btn secondary" onClick={() => setConfirmDelete(null)} disabled={deleting}>Cancel</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default AdminCustomers;
