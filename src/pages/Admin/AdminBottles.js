import React, { useState, useEffect, useCallback } from 'react';
import { supabase } from '../../lib/supabaseClient';
import toast from 'react-hot-toast';

const AdminBottles = () => {
  const [customers, setCustomers] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [expandedId, setExpandedId] = useState(null);
  const [filterStatus, setFilterStatus] = useState('all'); // 'all' | 'outstanding' | 'settled'

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [{ data: profilesData, error: pErr }, { data: ordersData, error: oErr }] = await Promise.all([
        supabase.from('profiles').select('id, full_name, phone, address').eq('role', 'customer').order('full_name'),
        supabase.from('orders').select('id, customer_id, quantity, empty_bottles_returned, created_at, payment_status, products(name, size_litres)').order('created_at', { ascending: false })
      ]);
      if (pErr) throw pErr;
      if (oErr) throw oErr;
      setCustomers(profilesData || []);
      setOrders(ordersData || []);
    } catch (err) {
      toast.error('Failed to load bottle tracking data.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  // Compute per-customer bottle summary
  const customerSummaries = customers.map(c => {
    const custOrders = orders.filter(o => o.customer_id === c.id);
    const totalGiven = custOrders.reduce((a, o) => a + (o.quantity || 0), 0);
    const totalReturned = custOrders.reduce((a, o) => a + (o.empty_bottles_returned || 0), 0);
    const outstanding = totalGiven - totalReturned;
    return { ...c, totalGiven, totalReturned, outstanding, orders: custOrders };
  });

  // Totals for summary cards
  const grandGiven = customerSummaries.reduce((a, c) => a + c.totalGiven, 0);
  const grandReturned = customerSummaries.reduce((a, c) => a + c.totalReturned, 0);
  const grandOutstanding = customerSummaries.reduce((a, c) => a + c.outstanding, 0);

  // Filter
  const filtered = customerSummaries
    .filter(c => {
      const q = search.toLowerCase();
      return !q || c.full_name?.toLowerCase().includes(q) || c.phone?.includes(q);
    })
    .filter(c => {
      if (filterStatus === 'outstanding') return c.outstanding > 0;
      if (filterStatus === 'settled') return c.outstanding === 0;
      return true;
    });

  const getStatusColor = (outstanding) => {
    if (outstanding === 0) return { bg: '#EDFAF4', color: '#10B981', border: '#A7F3D0', label: 'Settled' };
    if (outstanding <= 5) return { bg: '#FEF3C7', color: '#D97706', border: '#FDE68A', label: 'Low' };
    if (outstanding <= 15) return { bg: '#FFF4E6', color: '#F97316', border: '#FED7AA', label: 'Medium' };
    return { bg: '#FFEFEF', color: '#FF5A5F', border: '#FFD1D2', label: 'High' };
  };

  return (
    <>
      <style>{`
        .bt-page { animation: fadeIn 0.3s ease; }
        @keyframes fadeIn { from { opacity:0; transform:translateY(8px); } to { opacity:1; transform:translateY(0); } }

        /* Header */
        .bt-header { margin-bottom: 28px; }
        .bt-header h1 { font-size: 26px; font-weight: 800; color: var(--text-primary); letter-spacing: -0.6px; display: flex; align-items: center; gap: 10px; }
        .bt-header p { font-size: 14px; color: var(--text-secondary); font-weight: 500; margin-top: 4px; }

        /* Summary Cards */
        .bt-cards { display: grid; grid-template-columns: repeat(3, 1fr); gap: 18px; margin-bottom: 28px; }
        .bt-card { background: var(--bg-card); border-radius: 18px; padding: 22px 24px; border: 1px solid var(--border); box-shadow: 0 2px 8px rgba(0,0,0,0.04); display: flex; align-items: center; gap: 16px; }
        .bt-card-icon { width: 52px; height: 52px; border-radius: 15px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
        .bt-card-icon i { font-size: 24px; }
        .bt-card-icon.blue { background: linear-gradient(135deg, #EBF3FF, #D1E9FF); color: #3F8CFF; }
        .bt-card-icon.green { background: linear-gradient(135deg, #EDFAF4, #D1FAE5); color: #10B981; }
        .bt-card-icon.red { background: linear-gradient(135deg, #FFEFEF, #FFD1D2); color: #FF5A5F; }
        .bt-card-label { font-size: 12px; color: var(--text-secondary); font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; }
        .bt-card-value { font-size: 32px; font-weight: 800; color: var(--text-primary); letter-spacing: -1px; line-height: 1.1; }
        .bt-card-sub { font-size: 12px; color: var(--text-secondary); font-weight: 500; margin-top: 2px; }

        /* Controls */
        .bt-controls { display: flex; align-items: center; gap: 12px; margin-bottom: 20px; flex-wrap: wrap; }
        .bt-search { flex: 1; min-width: 220px; position: relative; }
        .bt-search i { position: absolute; left: 14px; top: 50%; transform: translateY(-50%); font-size: 18px; color: var(--text-secondary); }
        .bt-search input { width: 100%; padding: 11px 14px 11px 42px; border: 1.5px solid var(--border); border-radius: 12px; font-size: 14px; font-weight: 500; color: var(--text-primary); font-family: inherit; background: var(--bg-card); outline: none; transition: all 0.2s ease; }
        .bt-search input:focus { border-color: #3F8CFF; box-shadow: 0 0 0 3px rgba(63,140,255,0.1); }
        .bt-filter-tabs { display: flex; background: #F0F4F8; border-radius: 10px; padding: 3px; gap: 2px; }
        .bt-filter-tab { padding: 7px 16px; border-radius: 8px; font-size: 13px; font-weight: 700; cursor: pointer; border: none; background: transparent; color: var(--text-secondary); font-family: inherit; transition: all 0.2s ease; white-space: nowrap; }
        .bt-filter-tab.active { background: var(--bg-card); color: var(--text-primary); box-shadow: 0 2px 6px rgba(0,0,0,0.08); }
        .bt-refresh { padding: 11px 18px; border-radius: 12px; border: 1.5px solid var(--border); background: var(--bg-card); color: var(--text-secondary); font-size: 14px; font-weight: 600; cursor: pointer; font-family: inherit; display: flex; align-items: center; gap: 7px; transition: all 0.2s ease; }
        .bt-refresh:hover { border-color: #3F8CFF; color: #3F8CFF; background: #F0F7FF; }

        /* Customer list */
        .bt-list { display: flex; flex-direction: column; gap: 10px; }
        .bt-row { background: var(--bg-card); border-radius: 16px; border: 1px solid var(--border); overflow: hidden; box-shadow: 0 2px 8px rgba(0,0,0,0.04); transition: all 0.2s ease; }
        .bt-row:hover { box-shadow: 0 4px 16px rgba(0,0,0,0.08); }
        .bt-row-header { display: flex; align-items: center; justify-content: space-between; padding: 16px 22px; cursor: pointer; gap: 12px; }
        .bt-customer-info { display: flex; align-items: center; gap: 14px; flex: 1; min-width: 0; }
        .bt-avatar { width: 42px; height: 42px; border-radius: 12px; background: linear-gradient(135deg, #3F8CFF, #1A73E8); display: flex; align-items: center; justify-content: center; font-size: 16px; font-weight: 800; color: white; flex-shrink: 0; }
        .bt-name { font-size: 15px; font-weight: 700; color: var(--text-primary); }
        .bt-phone { font-size: 12px; color: var(--text-secondary); font-weight: 500; margin-top: 2px; }
        .bt-metrics { display: flex; align-items: center; gap: 24px; }
        .bt-metric { text-align: center; }
        .bt-metric-val { font-size: 18px; font-weight: 800; color: var(--text-primary); letter-spacing: -0.5px; }
        .bt-metric-label { font-size: 10px; font-weight: 700; color: var(--text-secondary); text-transform: uppercase; letter-spacing: 0.5px; margin-top: 1px; }
        .bt-progress-wrap { display: flex; align-items: center; gap: 10px; min-width: 120px; }
        .bt-progress { flex: 1; height: 6px; background: var(--border); border-radius: 99px; overflow: hidden; }
        .bt-progress-fill { height: 100%; border-radius: 99px; transition: width 0.6s ease; }
        .bt-status-badge { padding: 5px 12px; border-radius: 99px; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; flex-shrink: 0; border: 1px solid; }
        .bt-expand-icon { font-size: 18px; color: var(--text-secondary); transition: transform 0.2s ease; flex-shrink: 0; }
        .bt-expand-icon.open { transform: rotate(180deg); }

        /* Expanded detail */
        .bt-detail { border-top: 1px solid var(--border); background: var(--bg-section); padding: 18px 22px; }
        .bt-detail-title { font-size: 12px; font-weight: 700; color: var(--text-secondary); text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 12px; display: flex; align-items: center; gap: 6px; }
        .bt-order-list { display: flex; flex-direction: column; gap: 8px; }
        .bt-order-item { display: grid; grid-template-columns: 1fr auto auto auto auto; gap: 16px; align-items: center; background: var(--bg-card); border-radius: 10px; border: 1px solid var(--border); padding: 12px 16px; }
        .bt-order-date { font-size: 12px; color: var(--text-secondary); font-weight: 600; }
        .bt-order-product { font-size: 13px; font-weight: 700; color: var(--text-primary); }
        .bt-order-cell { font-size: 13px; font-weight: 700; text-align: center; }
        .bt-order-cell.given { color: #3F8CFF; }
        .bt-order-cell.returned { color: #10B981; }
        .bt-order-cell.pending { color: #FF5A5F; }

        .bt-empty { background: var(--bg-card); border-radius: 16px; border: 1px solid var(--border); padding: 48px 24px; text-align: center; }
        .bt-empty-icon { font-size: 48px; color: #D1D5DB; margin-bottom: 12px; }
        .bt-empty-title { font-size: 16px; font-weight: 700; color: var(--text-primary); }
        .bt-empty-sub { font-size: 13px; color: var(--text-secondary); margin-top: 4px; }

        .skeleton { background: linear-gradient(90deg, #F0F0F0 25%, #E8E8E8 50%, #F0F0F0 75%); background-size: 200% 100%; animation: shimmer 1.5s infinite; border-radius: 8px; }
        @keyframes shimmer { from { background-position: 200% 0; } to { background-position: -200% 0; } }

        @media (max-width: 900px) {
          .bt-cards { grid-template-columns: 1fr; }
          .bt-metrics { gap: 12px; }
          .bt-order-item { grid-template-columns: 1fr 1fr; gap: 8px; }
        }
      `}</style>

      <div className="bt-page">
        {/* Header */}
        <div className="bt-header">
          <h1><i className="bx bx-water" style={{ color: '#3F8CFF' }} /> Bottle Tracker</h1>
          <p>Track water bottles delivered to customers and monitor return status in real-time.</p>
        </div>

        {/* Summary Cards */}
        <div className="bt-cards">
          <div className="bt-card">
            <div className="bt-card-icon blue"><i className="bx bxs-droplet" /></div>
            <div>
              <div className="bt-card-label">Total Delivered</div>
              <div className="bt-card-value">{loading ? '—' : grandGiven}</div>
              <div className="bt-card-sub">Bottles sent to customers</div>
            </div>
          </div>
          <div className="bt-card">
            <div className="bt-card-icon green"><i className="bx bx-revision" /></div>
            <div>
              <div className="bt-card-label">Total Returned</div>
              <div className="bt-card-value">{loading ? '—' : grandReturned}</div>
              <div className="bt-card-sub">Empty bottles recovered</div>
            </div>
          </div>
          <div className="bt-card">
            <div className="bt-card-icon red"><i className="bx bx-error-circle" /></div>
            <div>
              <div className="bt-card-label">Outstanding</div>
              <div className="bt-card-value">{loading ? '—' : grandOutstanding}</div>
              <div className="bt-card-sub">Bottles still with customers</div>
            </div>
          </div>
        </div>

        {/* Controls */}
        <div className="bt-controls">
          <div className="bt-search">
            <i className="bx bx-search" />
            <input
              placeholder="Search by customer name or phone..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
          <div className="bt-filter-tabs">
            {[['all','All'], ['outstanding','Outstanding'], ['settled','Settled']].map(([val, label]) => (
              <button
                key={val}
                className={`bt-filter-tab${filterStatus === val ? ' active' : ''}`}
                onClick={() => setFilterStatus(val)}
              >{label}</button>
            ))}
          </div>
          <button className="bt-refresh" onClick={fetchData}>
            <i className="bx bx-refresh" /> Refresh
          </button>
        </div>

        {/* Customer List */}
        {loading ? (
          <div className="bt-list">
            {[1,2,3,4].map(i => <div key={i} className="skeleton" style={{ height: 76 }} />)}
          </div>
        ) : filtered.length === 0 ? (
          <div className="bt-empty">
            <div className="bt-empty-icon"><i className="bx bx-package" /></div>
            <div className="bt-empty-title">No customers found</div>
            <div className="bt-empty-sub">Try adjusting your search or filter.</div>
          </div>
        ) : (
          <div className="bt-list">
            {filtered.map(c => {
              const isOpen = expandedId === c.id;
              const status = getStatusColor(c.outstanding);
              const initials = (c.full_name || '?').split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
              const returnRate = c.totalGiven > 0 ? Math.round((c.totalReturned / c.totalGiven) * 100) : 0;

              return (
                <div key={c.id} className="bt-row">
                  <div className="bt-row-header" onClick={() => setExpandedId(isOpen ? null : c.id)}>
                    {/* Customer info */}
                    <div className="bt-customer-info">
                      <div className="bt-avatar">{initials}</div>
                      <div>
                        <div className="bt-name">{c.full_name || 'Unknown'}</div>
                        <div className="bt-phone">{c.phone || 'No phone'} · {c.orders.length} order{c.orders.length !== 1 ? 's' : ''}</div>
                      </div>
                    </div>

                    {/* Metrics */}
                    <div className="bt-metrics">
                      <div className="bt-metric">
                        <div className="bt-metric-val" style={{ color: '#3F8CFF' }}>{c.totalGiven}</div>
                        <div className="bt-metric-label">Given</div>
                      </div>
                      <div className="bt-metric">
                        <div className="bt-metric-val" style={{ color: '#10B981' }}>{c.totalReturned}</div>
                        <div className="bt-metric-label">Returned</div>
                      </div>
                      <div className="bt-metric">
                        <div className="bt-metric-val" style={{ color: c.outstanding > 0 ? '#FF5A5F' : '#10B981' }}>{c.outstanding}</div>
                        <div className="bt-metric-label">With Customer</div>
                      </div>

                      {/* Return rate progress */}
                      <div className="bt-progress-wrap" style={{ minWidth: 100 }}>
                        <div style={{ flex: 1 }}>
                          <div style={{ fontSize: '10px', fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.4px', marginBottom: 4 }}>Return Rate</div>
                          <div className="bt-progress">
                            <div
                              className="bt-progress-fill"
                              style={{
                                width: `${returnRate}%`,
                                background: returnRate === 100 ? '#10B981' : returnRate >= 60 ? '#F59E0B' : '#FF5A5F'
                              }}
                            />
                          </div>
                          <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-primary)', marginTop: 3 }}>{returnRate}%</div>
                        </div>
                      </div>

                      <span
                        className="bt-status-badge"
                        style={{ background: status.bg, color: status.color, borderColor: status.border }}
                      >
                        {status.label}
                      </span>
                    </div>

                    <i className={`bx bx-chevron-down bt-expand-icon${isOpen ? ' open' : ''}`} />
                  </div>

                  {/* Expanded order detail */}
                  {isOpen && (
                    <div className="bt-detail">
                      <div className="bt-detail-title">
                        <i className="bx bx-list-ul" /> Order-by-Order Bottle Breakdown
                      </div>
                      {c.orders.length === 0 ? (
                        <div style={{ color: 'var(--text-secondary)', fontSize: 13, fontWeight: 500 }}>No orders yet for this customer.</div>
                      ) : (
                        <div className="bt-order-list">
                          <div style={{ display: 'grid', gridTemplateColumns: '120px 1fr 80px 80px 80px', gap: 16, padding: '0 6px', marginBottom: 6 }}>
                            <div style={{ fontSize: '10px', fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Bottle Took Date</div>
                            <div style={{ fontSize: '10px', fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Product</div>
                            <div style={{ fontSize: '10px', fontWeight: 700, color: '#3F8CFF', textTransform: 'uppercase', letterSpacing: '0.5px', textAlign: 'center' }}>Delivered</div>
                            <div style={{ fontSize: '10px', fontWeight: 700, color: '#10B981', textTransform: 'uppercase', letterSpacing: '0.5px', textAlign: 'center' }}>Returned</div>
                            <div style={{ fontSize: '10px', fontWeight: 700, color: '#FF5A5F', textTransform: 'uppercase', letterSpacing: '0.5px', textAlign: 'center' }}>With Cust.</div>
                          </div>
                          {c.orders.map(o => {
                            const net = (o.quantity || 0) - (o.empty_bottles_returned || 0);
                            return (
                              <div key={o.id} className="bt-order-item" style={{ gridTemplateColumns: '120px 1fr 80px 80px 80px' }}>
                                <div>
                                  <div className="bt-order-date" style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{new Date(o.created_at).toLocaleDateString('en-LK', { month: 'short', day: 'numeric', year: 'numeric' })}</div>
                                  <div style={{ fontSize: '10px', color: 'var(--text-secondary)', fontWeight: 600, marginTop: 2 }}>Bottle Took</div>
                                </div>
                                <div className="bt-order-product">
                                  {o.products?.name || 'Water Bottle'} {o.products?.size_litres ? `(${o.products.size_litres}L)` : ''}
                                </div>
                                <div className="bt-order-cell given">{o.quantity}</div>
                                <div className="bt-order-cell returned">{o.empty_bottles_returned || 0}</div>
                                <div className="bt-order-cell pending">{net > 0 ? net : <span style={{ color: '#10B981' }}>✓</span>}</div>
                              </div>
                            );
                          })}
                          {/* Footer totals */}
                          <div style={{ display: 'grid', gridTemplateColumns: '120px 1fr 80px 80px 80px', gap: 16, padding: '10px 6px 2px', borderTop: '1.5px dashed var(--border)', marginTop: 4 }}>
                            <div />
                            <div style={{ fontSize: '12px', fontWeight: 800, color: 'var(--text-primary)', textTransform: 'uppercase', letterSpacing: '0.3px' }}>TOTAL</div>
                            <div style={{ fontSize: '14px', fontWeight: 800, color: '#3F8CFF', textAlign: 'center' }}>{c.totalGiven}</div>
                            <div style={{ fontSize: '14px', fontWeight: 800, color: '#10B981', textAlign: 'center' }}>{c.totalReturned}</div>
                            <div style={{ fontSize: '14px', fontWeight: 800, color: c.outstanding > 0 ? '#FF5A5F' : '#10B981', textAlign: 'center' }}>{c.outstanding}</div>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
};

export default AdminBottles;
