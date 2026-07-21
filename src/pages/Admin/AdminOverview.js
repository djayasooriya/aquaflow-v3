import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabaseClient';

const fmtLKR = (v) => `LKR ${parseFloat(v || 0).toLocaleString('en-LK', { minimumFractionDigits: 2 })}`;

const AdminOverview = () => {
  const navigate = useNavigate();
  const [stats, setStats] = useState({ revenue: 0, orders: 0, customers: 0, products: 0 });
  const [recentOrders, setRecentOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchStats = useCallback(async () => {
    setLoading(true);
    try {
      const [{ data: payments }, { count: orderCount }, { count: custCount }, { count: prodCount }, { data: orders }] = await Promise.all([
        supabase.from('payments').select('amount').eq('status', 'completed'),
        supabase.from('orders').select('id', { count: 'exact', head: true }),
        supabase.from('profiles').select('id', { count: 'exact', head: true }).eq('role', 'customer'),
        supabase.from('products').select('id', { count: 'exact', head: true }).eq('is_active', true),
        supabase.from('orders').select('*, profiles!orders_customer_id_fkey(full_name, phone), products(name, size_litres)').order('created_at', { ascending: false }).limit(5),
      ]);
      const totalRevenue = (payments || []).reduce((a, p) => a + parseFloat(p.amount || 0), 0);
      setStats({ revenue: totalRevenue, orders: orderCount || 0, customers: custCount || 0, products: prodCount || 0 });
      setRecentOrders(orders || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchStats(); }, [fetchStats]);

  const statCards = [
    { label: 'Total Revenue', value: fmtLKR(stats.revenue), icon: 'bx bx-dollar-circle', color: 'blue', action: () => navigate('/admin/revenue') },
    { label: 'Total Orders', value: stats.orders, icon: 'bx bx-transfer-alt', color: 'purple', action: () => navigate('/admin/sell') },
    { label: 'Customers', value: stats.customers, icon: 'bx bx-group', color: 'green', action: null },
    { label: 'Active Products', value: stats.products, icon: 'bx bx-package', color: 'orange', action: () => navigate('/admin/products') },
  ];

  const quickActions = [
    { label: 'Record In-Shop Sale', icon: 'bx bx-store-alt', desc: 'Log a cash sale for a customer', path: '/admin/sell', color: '#3F8CFF' },
    { label: 'Manage Products', icon: 'bx bx-package', desc: 'Add or edit water products', path: '/admin/products', color: '#8B5CF6' },
    { label: 'View Revenue', icon: 'bx bx-bar-chart-alt-2', desc: 'Monthly revenue analytics', path: '/admin/revenue', color: '#10B981' },
    { label: 'Monthly Reports', icon: 'bx bx-file-blank', desc: 'Generate & send billing reports', path: '/admin/reports', color: '#F59E0B' },
  ];

  return (
    <>
      <style>{`
        .overview-page { animation: fadeIn 0.3s ease; }
        @keyframes fadeIn { from { opacity:0; transform:translateY(8px); } to { opacity:1; transform:translateY(0); } }
        .overview-greeting { margin-bottom: 28px; }
        .overview-greeting h1 { font-size: 26px; font-weight: 800; color: var(--text-primary); letter-spacing: -0.6px; }
        .overview-greeting p { font-size: 14px; color: var(--text-secondary); font-weight: 500; margin-top: 4px; }

        .stats-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; margin-bottom: 28px; }
        .stat-card { background: var(--bg-card); border-radius: 16px; padding: 20px; border: 1px solid var(--border); box-shadow: 0 2px 8px rgba(0,0,0,0.04); display: flex; align-items: center; gap: 14px; cursor: pointer; transition: all 0.2s ease; }
        .stat-card:hover { box-shadow: 0 6px 20px rgba(0,0,0,0.1); transform: translateY(-2px); }
        .stat-card.no-action { cursor: default; }
        .stat-card.no-action:hover { transform: none; box-shadow: 0 2px 8px rgba(0,0,0,0.04); }
        .stat-icon { width: 46px; height: 46px; border-radius: 13px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
        .stat-icon i { font-size: 22px; }
        .stat-icon.blue { background: #EBF3FF; color: #3F8CFF; }
        .stat-icon.purple { background: #EDE9FE; color: #8B5CF6; }
        .stat-icon.green { background: #EDFAF4; color: #10B981; }
        .stat-icon.orange { background: #FEF3C7; color: #F59E0B; }
        .stat-label { font-size: 11.5px; color: var(--text-secondary); font-weight: 600; text-transform: uppercase; letter-spacing: 0.4px; }
        .stat-value { font-size: 19px; font-weight: 800; color: var(--text-primary); letter-spacing: -0.5px; margin-top: 3px; }

        .two-col { display: grid; grid-template-columns: 1fr 1.4fr; gap: 20px; }

        .panel { background: var(--bg-card); border-radius: 18px; border: 1px solid var(--border); overflow: hidden; box-shadow: 0 2px 8px rgba(0,0,0,0.04); }
        .panel-header { padding: 18px 22px; border-bottom: 1px solid var(--border); display: flex; align-items: center; gap: 10px; }
        .panel-header h3 { font-size: 15px; font-weight: 800; color: var(--text-primary); }
        .panel-header i { font-size: 18px; color: #3F8CFF; }

        /* Quick Actions */
        .quick-actions { display: flex; flex-direction: column; gap: 0; }
        .quick-action-item { display: flex; align-items: center; gap: 14px; padding: 16px 22px; cursor: pointer; transition: background 0.15s ease; border-bottom: 1px solid var(--border); }
        .quick-action-item:last-child { border-bottom: none; }
        .quick-action-item:hover { background: var(--bg-hover); }
        .qa-icon { width: 40px; height: 40px; border-radius: 12px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
        .qa-icon i { font-size: 20px; color: white; }
        .qa-title { font-size: 14px; font-weight: 700; color: var(--text-primary); }
        .qa-desc { font-size: 12px; color: var(--text-secondary); font-weight: 500; margin-top: 1px; }
        .qa-arrow { margin-left: auto; font-size: 18px; color: #D1D5DB; }

        /* Recent Orders */
        .orders-list { }
        .order-row { display: flex; align-items: center; justify-content: space-between; padding: 14px 22px; border-bottom: 1px solid var(--border); transition: background 0.15s; }
        .order-row:last-child { border-bottom: none; }
        .order-row:hover { background: var(--bg-hover); }
        .order-customer { font-size: 14px; font-weight: 700; color: var(--text-primary); }
        .order-product { font-size: 12px; color: var(--text-secondary); font-weight: 500; margin-top: 2px; }
        .order-amount { font-size: 14px; font-weight: 700; color: var(--text-primary); }
        .order-status { font-size: 10px; font-weight: 700; padding: 3px 10px; border-radius: 99px; text-transform: uppercase; margin-top: 3px; text-align: right; }
        .status-paid { background: #EDFAF4; color: #10B981; }
        .status-pending { background: #FEF3C7; color: #D97706; }

        .skeleton { background: linear-gradient(90deg, #F0F0F0 25%, #E8E8E8 50%, #F0F0F0 75%); background-size: 200% 100%; animation: shimmer 1.5s infinite; border-radius: 8px; }
        @keyframes shimmer { from { background-position: 200% 0; } to { background-position: -200% 0; } }

        @media (max-width: 1100px) { .stats-grid { grid-template-columns: repeat(2, 1fr); } }
        @media (max-width: 768px) { .two-col { grid-template-columns: 1fr; } .stats-grid { grid-template-columns: 1fr; } }
      `}</style>

      <div className="overview-page">
        <div className="overview-greeting">
          <h1><i className="bx bx-shield-quarter" style={{ marginRight: 8, color: '#3F8CFF', verticalAlign: 'middle' }} />Admin Overview</h1>
          <p>Welcome back — here's your shop performance at a glance.</p>
        </div>

        {/* Stats */}
        <div className="stats-grid">
          {loading ? [1,2,3,4].map(i => <div key={i} className="skeleton" style={{ height: 86 }} />) :
            statCards.map((c, i) => (
              <div key={i} className={`stat-card${!c.action ? ' no-action' : ''}`} onClick={c.action || undefined}>
                <div className={`stat-icon ${c.color}`}><i className={c.icon} /></div>
                <div>
                  <div className="stat-label">{c.label}</div>
                  <div className="stat-value">{c.value}</div>
                </div>
              </div>
            ))
          }
        </div>

        <div className="two-col">
          {/* Quick Actions */}
          <div className="panel">
            <div className="panel-header"><i className="bx bx-zap" /><h3>Quick Actions</h3></div>
            <div className="quick-actions">
              {quickActions.map((qa, i) => (
                <div key={i} className="quick-action-item" onClick={() => navigate(qa.path)}>
                  <div className="qa-icon" style={{ background: qa.color }}><i className={qa.icon} /></div>
                  <div>
                    <div className="qa-title">{qa.label}</div>
                    <div className="qa-desc">{qa.desc}</div>
                  </div>
                  <i className="bx bx-chevron-right qa-arrow" />
                </div>
              ))}
            </div>
          </div>

          {/* Recent Orders */}
          <div className="panel">
            <div className="panel-header"><i className="bx bx-transfer-alt" /><h3>Recent Orders</h3></div>
            {loading ? (
              <div style={{ padding: '16px 22px', display: 'flex', flexDirection: 'column', gap: 12 }}>
                {[1,2,3].map(i => <div key={i} className="skeleton" style={{ height: 56 }} />)}
              </div>
            ) : recentOrders.length === 0 ? (
              <div style={{ padding: '32px 22px', textAlign: 'center', color: 'var(--text-secondary)', fontSize: 13, fontWeight: 600 }}>
                <i className="bx bx-transfer-alt" style={{ fontSize: 32, color: '#D1D5DB', display: 'block', marginBottom: 8 }} />
                No orders yet
              </div>
            ) : (
              <div className="orders-list">
                {recentOrders.map(order => (
                  <div key={order.id} className="order-row">
                    <div>
                      <div className="order-customer">{order.profiles?.full_name || 'Customer'}</div>
                      <div className="order-product">{order.products?.name || 'Product'} · Qty {order.quantity}</div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div className="order-amount">{fmtLKR(order.total_price)}</div>
                      <div className={`order-status ${order.payment_status === 'paid' ? 'status-paid' : 'status-pending'}`}>{order.payment_status}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
};

export default AdminOverview;
