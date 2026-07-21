import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../../context/AuthContext';
import { supabase } from '../../lib/supabaseClient';
import PaymentModal from '../../components/PaymentModal';
import toast from 'react-hot-toast';

const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const fmtLKR = (v) => `LKR ${parseFloat(v || 0).toLocaleString('en-LK', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const CustomerDashboard = () => {
  const { user, profile } = useAuth();
  const [reports, setReports] = useState([]);
  const [purchases, setPurchases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState(null);
  const [payModal, setPayModal] = useState(null); // report to pay

  const firstName = (profile?.full_name || user?.user_metadata?.full_name || 'there').split(' ')[0];
  const greeting = (() => { const h = new Date().getHours(); return h < 12 ? 'Good Morning' : h < 17 ? 'Good Afternoon' : 'Good Evening'; })();

  const fetchReportsAndPurchases = useCallback(async () => {
    setLoading(true);
    try {
      const [{ data: reportsData, error: reportsError }, { data: purchasesData, error: purchasesError }] = await Promise.all([
        supabase
          .from('monthly_reports')
          .select('*')
          .eq('customer_id', user.id)
          .order('year', { ascending: false })
          .order('month', { ascending: false }),
        supabase
          .from('orders')
          .select('*, products(name, size_litres)')
          .eq('customer_id', user.id)
          .order('created_at', { ascending: false })
      ]);

      if (reportsError) throw reportsError;
      if (purchasesError) throw purchasesError;

      // AUTO-RECONCILE: For any monthly report marked 'unpaid', check if all
      // its underlying orders are already 'paid'. If they are, the report is
      // stale — silently fix it in the DB so the UI reflects reality.
      const unpaidReports = (reportsData || []).filter(r => r.payment_status === 'unpaid');
      const fixPromises = unpaidReports.map(async (report) => {
        const startDate = new Date(Date.UTC(report.year, report.month - 1, 1));
        const endDate   = new Date(Date.UTC(report.year, report.month, 1));
        const ordersInMonth = (purchasesData || []).filter(o => {
          const d = new Date(o.created_at);
          return d >= startDate && d < endDate;
        });
        const allPaid = ordersInMonth.length > 0 &&
          ordersInMonth.every(o => o.payment_status === 'paid');
        if (allPaid) {
          await supabase
            .from('monthly_reports')
            .update({ payment_status: 'paid' })
            .eq('id', report.id);
          // Mutate local data so the UI updates immediately without a second fetch
          report.payment_status = 'paid';
        }
      });
      await Promise.all(fixPromises);

      setReports(reportsData || []);
      setPurchases(purchasesData || []);
    } catch (err) {
      console.error(err);
      toast.error('Failed to load dashboard data.');
    } finally {
      setLoading(false);
    }
  }, [user.id]);

  useEffect(() => { fetchReportsAndPurchases(); }, [fetchReportsAndPurchases]);

  // Monthly report-based stats
  const outstanding = reports.filter(r => r.payment_status === 'unpaid');
  const latestOutstanding = outstanding[0];
  const totalReportsDue = outstanding.reduce((a, r) => a + parseFloat(r.total_amount_due || 0), 0);
  const totalPaid = reports.filter(r => r.payment_status === 'paid').reduce((a, r) => a + parseFloat(r.total_amount_due || 0), 0);

  // Build a set of year-month keys that are already covered by a monthly report
  // so we don't double-count those orders as outstanding at the order level.
  const reportedMonthKeys = new Set(reports.map(r => `${r.year}-${r.month}`));

  // Order-based stats — only count orders NOT already covered by a monthly report
  const allPendingOrders = purchases.filter(p => p.payment_status === 'pending');
  const pendingOrders = allPendingOrders.filter(p => {
    const d = new Date(p.created_at);
    const key = `${d.getFullYear()}-${d.getMonth() + 1}`;
    return !reportedMonthKeys.has(key); // exclude orders whose month has a report
  });
  const pendingOrdersTotal = pendingOrders.reduce((a, p) => a + parseFloat(p.total_price || 0), 0);
  const paidOrdersTotal = purchases.filter(p => p.payment_status === 'paid').reduce((a, p) => a + parseFloat(p.total_price || 0), 0);

  // Source of truth: prefer monthly report totals; fall back to unreported pending orders
  const totalDue = totalReportsDue > 0 ? totalReportsDue : pendingOrdersTotal;
  const displayPaid = totalPaid > 0 ? totalPaid : paidOrdersTotal;
  const totalBottles = purchases.reduce((a, p) => a + p.quantity, 0);

  // Bottle tracking stats
  const totalBottlesGiven = purchases.reduce((a, p) => a + (p.quantity || 0), 0);
  const totalBottlesReturned = purchases.reduce((a, p) => a + (p.empty_bottles_returned || 0), 0);
  const bottlesWithCustomer = totalBottlesGiven - totalBottlesReturned;

  return (
    <>
      <style>{`
        .dash-page { animation: fadeIn 0.3s ease; }
        @keyframes fadeIn { from { opacity:0; transform:translateY(8px); } to { opacity:1; transform:translateY(0); } }
        .dash-greeting { margin-bottom: 28px; }
        .dash-greeting h1 { font-size: 26px; font-weight: 800; color: var(--text-primary); letter-spacing: -0.6px; }
        .dash-greeting p { font-size: 14px; color: var(--text-secondary); font-weight: 500; margin-top: 4px; }

        /* Stat Cards */
        .dash-stats { display: grid; grid-template-columns: repeat(3, 1fr); gap: 18px; margin-bottom: 28px; }
        .stat-card { background: var(--bg-card); border-radius: 16px; padding: 22px; border: 1px solid var(--border); box-shadow: 0 2px 8px rgba(0,0,0,0.04); display: flex; align-items: center; gap: 16px; transition: all 0.2s ease; }
        .stat-card:hover { box-shadow: 0 4px 16px rgba(0,0,0,0.08); transform: translateY(-1px); }
        .stat-icon { width: 46px; height: 46px; border-radius: 13px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
        .stat-icon i { font-size: 22px; }
        .stat-icon.blue { background: #EBF3FF; color: #3F8CFF; }
        .stat-icon.red { background: #FFEFEF; color: #FF5A5F; }
        .stat-icon.green { background: #EDFAF4; color: #10B981; }
        .stat-label { font-size: 12px; color: var(--text-secondary); font-weight: 600; text-transform: uppercase; letter-spacing: 0.5px; }
        .stat-value { font-size: 20px; font-weight: 800; color: var(--text-primary); letter-spacing: -0.5px; margin-top: 2px; }

        /* Outstanding Banner */
        .outstanding-banner { background: linear-gradient(135deg, #FF5A5F 0%, #FF8C42 100%); border-radius: 18px; padding: 24px 28px; display: flex; align-items: center; justify-content: space-between; margin-bottom: 28px; box-shadow: 0 8px 24px rgba(255,90,95,0.25); }
        .ob-left { display: flex; align-items: center; gap: 16px; }
        .ob-icon { width: 48px; height: 48px; background: rgba(255,255,255,0.2); border-radius: 14px; display: flex; align-items: center; justify-content: center; }
        .ob-icon i { font-size: 24px; color: white; }
        .ob-label { font-size: 12px; color: rgba(255,255,255,0.8); font-weight: 600; text-transform: uppercase; letter-spacing: 0.5px; }
        .ob-period { font-size: 16px; font-weight: 800; color: white; margin-top: 2px; }
        .ob-amount { font-size: 28px; font-weight: 800; color: white; letter-spacing: -1px; }
        .ob-amount-label { font-size: 12px; color: rgba(255,255,255,0.75); margin-top: 2px; text-align: right; }
        .pay-now-btn { background: white; color: #FF5A5F; border: none; padding: 12px 24px; border-radius: 12px; font-size: 14px; font-weight: 800; cursor: pointer; font-family: inherit; transition: all 0.2s ease; box-shadow: 0 4px 12px rgba(0,0,0,0.15); display: flex; align-items: center; gap: 8px; white-space: nowrap; }
        .pay-now-btn:hover { transform: translateY(-1px); box-shadow: 0 6px 18px rgba(0,0,0,0.2); }

        /* Reports List */
        .section-title { font-size: 18px; font-weight: 800; color: var(--text-primary); letter-spacing: -0.4px; margin-bottom: 16px; }
        .reports-list { display: flex; flex-direction: column; gap: 12px; }
        .report-card { background: var(--bg-card); border-radius: 16px; border: 1px solid var(--border); overflow: hidden; box-shadow: 0 2px 8px rgba(0,0,0,0.04); transition: all 0.2s ease; }
        .report-card:hover { box-shadow: 0 4px 16px rgba(0,0,0,0.08); }
        .report-header { display: flex; align-items: center; justify-content: space-between; padding: 18px 22px; cursor: pointer; }
        .report-header-left { display: flex; align-items: center; gap: 14px; }
        .report-month-icon { width: 42px; height: 42px; border-radius: 12px; background: linear-gradient(135deg, #3F8CFF 0%, #1A73E8 100%); display: flex; align-items: center; justify-content: center; flex-direction: column; }
        .report-month-icon span:first-child { font-size: 9px; font-weight: 700; color: rgba(255,255,255,0.8); text-transform: uppercase; }
        .report-month-icon span:last-child { font-size: 14px; font-weight: 800; color: white; line-height: 1; }
        .report-info-title { font-size: 15px; font-weight: 700; color: var(--text-primary); }
        .report-info-sub { font-size: 12px; color: var(--text-secondary); font-weight: 500; margin-top: 2px; }
        .report-header-right { display: flex; align-items: center; gap: 16px; }
        .report-amount { font-size: 18px; font-weight: 800; color: var(--text-primary); letter-spacing: -0.5px; }
        .badge { padding: 5px 12px; border-radius: 99px; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; }
        .badge.paid { background: #EDFAF4; color: #10B981; border: 1px solid #A7F3D0; }
        .badge.unpaid { background: #FFEFEF; color: #FF5A5F; border: 1px solid #FFD1D2; }
        .expand-arrow { font-size: 18px; color: var(--text-secondary); transition: transform 0.2s ease; }
        .expand-arrow.open { transform: rotate(180deg); }

        /* Accordion body */
        .report-body { border-top: 1px solid var(--border); padding: 18px 22px; background: var(--bg-section); }
        .report-body-title { font-size: 12px; font-weight: 700; color: var(--text-secondary); text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 12px; }
        .report-line-items { display: flex; flex-direction: column; gap: 8px; }
        .line-item { display: flex; align-items: center; justify-content: space-between; padding: 10px 14px; background: var(--bg-card); border-radius: 10px; border: 1px solid var(--border); }
        .li-left { display: flex; align-items: center; gap: 10px; }
        .li-icon { width: 30px; height: 30px; background: #EBF3FF; border-radius: 8px; display: flex; align-items: center; justify-content: center; }
        .li-icon i { font-size: 15px; color: #3F8CFF; }
        .li-name { font-size: 13px; font-weight: 600; color: var(--text-primary); }
        .li-qty { font-size: 11px; color: var(--text-secondary); font-weight: 500; margin-top: 1px; }
        .li-amount { font-size: 14px; font-weight: 700; color: var(--text-primary); }
        .report-body-total { display: flex; justify-content: space-between; align-items: center; margin-top: 14px; padding-top: 14px; border-top: 1px dashed var(--border); }
        .report-body-total span { font-size: 13px; font-weight: 700; color: var(--text-secondary); }
        .report-body-total strong { font-size: 18px; font-weight: 800; color: var(--text-primary); }
        .report-pay-btn { margin-top: 14px; width: 100%; padding: 13px; background: #3F8CFF; color: white; border: none; border-radius: 12px; font-size: 14px; font-weight: 700; cursor: pointer; font-family: inherit; transition: all 0.2s ease; box-shadow: 0 4px 14px rgba(63,140,255,0.3); display: flex; align-items: center; justify-content: center; gap: 8px; }
        .report-pay-btn:hover { background: #1A73E8; transform: translateY(-1px); }

        .empty-state { background: var(--bg-card); border-radius: 16px; border: 1px solid var(--border); padding: 48px 24px; text-align: center; }
        .empty-icon { font-size: 48px; color: #D1D5DB; margin-bottom: 12px; }
        .empty-title { font-size: 16px; font-weight: 700; color: var(--text-primary); }
        .empty-sub { font-size: 13px; color: var(--text-secondary); font-weight: 500; margin-top: 4px; }

        .skeleton { background: linear-gradient(90deg, #F0F0F0 25%, #E8E8E8 50%, #F0F0F0 75%); background-size: 200% 100%; animation: shimmer 1.5s infinite; border-radius: 8px; }
        @keyframes shimmer { from { background-position: 200% 0; } to { background-position: -200% 0; } }

        @media (max-width: 768px) {
          .dash-stats { grid-template-columns: 1fr; }
          .outstanding-banner { flex-direction: column; gap: 16px; align-items: flex-start; }
          .ob-amount { font-size: 22px; }
        }
      `}</style>

      <div className="dash-page">
        {/* Greeting */}
        <div className="dash-greeting">
          <h1><i className="bx bx-happy-alt" style={{ marginRight: 8, color: '#F59E0B', fontSize: '28px', verticalAlign: 'middle' }} />{greeting}, {firstName}!</h1>
          <p>Here's your water delivery billing overview for this month.</p>
        </div>

        {/* Stats */}
        <div className="dash-stats">
          <div className="stat-card">
            <div className="stat-icon blue"><i className="bx bx-package" /></div>
            <div>
              <div className="stat-label">Total Bottles</div>
              <div className="stat-value">{loading ? '—' : totalBottles}</div>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon red"><i className="bx bx-time-five" /></div>
            <div>
              <div className="stat-label">Outstanding</div>
              <div className="stat-value">{loading ? '—' : fmtLKR(totalDue)}</div>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon green"><i className="bx bx-check-circle" /></div>
            <div>
              <div className="stat-label">Total Paid</div>
              <div className="stat-value">{loading ? '—' : fmtLKR(displayPaid)}</div>
            </div>
          </div>
        </div>

        {/* Outstanding Banner — Monthly Report */}
        {!loading && latestOutstanding && (
          <div className="outstanding-banner">
            <div className="ob-left">
              <div className="ob-icon"><i className="bx bx-error-circle" /></div>
              <div>
                <div className="ob-label">Payment Due</div>
                <div className="ob-period">{MONTH_NAMES[latestOutstanding.month - 1]} {latestOutstanding.year} Report</div>
              </div>
            </div>
            <div>
              <div className="ob-amount">{fmtLKR(latestOutstanding.total_amount_due)}</div>
              <div className="ob-amount-label">{latestOutstanding.total_bottles_purchased} bottles purchased</div>
            </div>
            <button className="pay-now-btn" onClick={() => setPayModal({ ...latestOutstanding, _type: 'report' })}>
              <i className="bx bx-credit-card" /> Pay Now
            </button>
          </div>
        )}

        {/* Outstanding Banner — Pending Orders (when no monthly reports yet) */}
        {!loading && !latestOutstanding && pendingOrders.length > 0 && (
          <div className="outstanding-banner">
            <div className="ob-left">
              <div className="ob-icon"><i className="bx bx-package" /></div>
              <div>
                <div className="ob-label">Pending Payment</div>
                <div className="ob-period">{pendingOrders.length} order{pendingOrders.length > 1 ? 's' : ''} awaiting payment</div>
              </div>
            </div>
            <div>
              <div className="ob-amount">{fmtLKR(pendingOrdersTotal)}</div>
              <div className="ob-amount-label">Total outstanding amount</div>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', alignItems: 'flex-end' }}>
              <span style={{ fontSize: '11px', color: 'rgba(255,255,255,0.8)', fontWeight: 600 }}>Pay individual orders below ↓</span>
            </div>
          </div>
        )}

        {/* Bottle Status Card */}
        {!loading && totalBottlesGiven > 0 && (
          <div style={{
            background: 'linear-gradient(135deg, var(--text-primary) 0%, #2D3748 100%)',
            borderRadius: 18, padding: '22px 28px', marginBottom: 28,
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            boxShadow: '0 8px 24px rgba(0,0,0,0.15)', flexWrap: 'wrap', gap: 16
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
              <div style={{ width: 52, height: 52, background: 'rgba(63,140,255,0.2)', borderRadius: 14, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <i className="bx bx-water" style={{ fontSize: 26, color: '#3F8CFF' }} />
              </div>
              <div>
                <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.6)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px' }}>Bottle Status</div>
                <div style={{ fontSize: 16, fontWeight: 800, color: 'white', marginTop: 2 }}>Your water bottle balance</div>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 28, flexWrap: 'wrap' }}>
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: 28, fontWeight: 800, color: '#3F8CFF', letterSpacing: -1 }}>{totalBottlesGiven}</div>
                <div style={{ fontSize: 11, fontWeight: 700, color: 'rgba(255,255,255,0.5)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Received</div>
              </div>
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: 28, fontWeight: 800, color: '#10B981', letterSpacing: -1 }}>{totalBottlesReturned}</div>
                <div style={{ fontSize: 11, fontWeight: 700, color: 'rgba(255,255,255,0.5)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Returned</div>
              </div>
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: 28, fontWeight: 800, color: bottlesWithCustomer > 0 ? '#FF5A5F' : '#10B981', letterSpacing: -1 }}>{bottlesWithCustomer}</div>
                <div style={{ fontSize: 11, fontWeight: 700, color: 'rgba(255,255,255,0.5)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>With You</div>
              </div>
            </div>
            {bottlesWithCustomer > 0 && (
              <div style={{ background: 'rgba(255,90,95,0.15)', border: '1px solid rgba(255,90,95,0.3)', borderRadius: 12, padding: '10px 16px', display: 'flex', alignItems: 'center', gap: 8 }}>
                <i className="bx bx-info-circle" style={{ color: '#FF5A5F', fontSize: 16 }} />
                <span style={{ fontSize: 12, color: '#FF9CA0', fontWeight: 600 }}>Please return {bottlesWithCustomer} empty bottle{bottlesWithCustomer > 1 ? 's' : ''} on next delivery</span>
              </div>
            )}
          </div>
        )}

        {/* Reports List */}
        <div className="section-title">
          <i className="bx bx-bar-chart-alt-2" style={{ marginRight: 8, color: '#3F8CFF', verticalAlign: 'middle' }} />
          Monthly Reports
        </div>

        {loading ? (
          <div className="reports-list">
            {[1, 2, 3].map(i => (
              <div key={i} className="skeleton" style={{ height: 80 }} />
            ))}
          </div>
        ) : reports.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon"><i className="bx bx-file" /></div>
            <div className="empty-title">No Monthly Reports Yet</div>
            <div className="empty-sub">Reports are generated at the end of each month based on your purchases.</div>
          </div>
        ) : (
          <div className="reports-list">
            {reports.map(report => {
              const isOpen = expandedId === report.id;
              const lineItems = Array.isArray(report.report_data) ? report.report_data : (report.report_data?.items || []);

              return (
                <div key={report.id} className="report-card">
                  <div className="report-header" onClick={() => setExpandedId(isOpen ? null : report.id)}>
                    <div className="report-header-left">
                      <div className="report-month-icon">
                        <span>{MONTH_SHORT[report.month - 1]}</span>
                        <span>{report.year}</span>
                      </div>
                      <div>
                        <div className="report-info-title">{MONTH_NAMES[report.month - 1]} {report.year}</div>
                        <div className="report-info-sub">{report.total_bottles_purchased} bottles · {report.total_empty_bottles_returned} returned</div>
                      </div>
                    </div>
                    <div className="report-header-right">
                      <div className="report-amount">{fmtLKR(report.total_amount_due)}</div>
                      <span className={`badge ${report.payment_status}`}>{report.payment_status}</span>
                      <i className={`bx bx-chevron-down expand-arrow${isOpen ? ' open' : ''}`} />
                    </div>
                  </div>

                  {isOpen && (
                    <div className="report-body">
                      <div className="report-body-title">Line Item Breakdown</div>
                      {lineItems.length > 0 ? (
                        <div className="report-line-items">
                          {lineItems.map((item, idx) => (
                            <div key={idx} className="line-item">
                              <div className="li-left">
                                <div className="li-icon"><i className="bx bx-water" /></div>
                                <div>
                                  <div className="li-name">{item.product_name || item.name || 'Water Product'}</div>
                                  <div className="li-qty">Qty: {item.quantity} × {fmtLKR(item.unit_price)}</div>
                                </div>
                              </div>
                              <div className="li-amount">{fmtLKR(item.total_price || item.amount)}</div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p style={{ fontSize: 13, color: 'var(--text-secondary)', fontWeight: 500 }}>No line items recorded for this report.</p>
                      )}
                      <div className="report-body-total">
                        <span>Total Amount Due</span>
                        <strong>{fmtLKR(report.total_amount_due)}</strong>
                      </div>
                      {report.payment_status === 'unpaid' && (
                        <button className="report-pay-btn" onClick={() => setPayModal(report)}>
                          <i className="bx bx-credit-card" /> Pay Now — {fmtLKR(report.total_amount_due)}
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Purchased Products History Section */}
        <div className="section-title" style={{ marginTop: '40px' }}>
          <i className="bx bx-package" style={{ marginRight: 8, color: '#3F8CFF', verticalAlign: 'middle' }} />
          Purchased Products History
        </div>
        {loading ? (
          <div className="skeleton" style={{ height: 120, borderRadius: 16 }} />
        ) : purchases.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon"><i className="bx bx-package" /></div>
            <div className="empty-title">No Purchased Products Yet</div>
            <div className="empty-sub">Your order purchase history will appear here once recorded.</div>
          </div>
        ) : (
          <div className="table-panel" style={{ background: 'var(--bg-card)', borderRadius: '18px', border: '1px solid var(--border)', overflow: 'hidden', boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ background: 'var(--bg-hover)', borderBottom: '1.5px solid var(--border)' }}>
                  <th style={{ padding: '13px 18px', textAlign: 'left', fontSize: '11px', fontWeight: '700', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Date</th>
                  <th style={{ padding: '13px 18px', textAlign: 'left', fontSize: '11px', fontWeight: '700', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Product</th>
                  <th style={{ padding: '13px 18px', textAlign: 'left', fontSize: '11px', fontWeight: '700', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Qty</th>
                  <th style={{ padding: '13px 18px', textAlign: 'left', fontSize: '11px', fontWeight: '700', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Total</th>
                  <th style={{ padding: '13px 18px', textAlign: 'left', fontSize: '11px', fontWeight: '700', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Status</th>
                  <th style={{ padding: '13px 18px', textAlign: 'left', fontSize: '11px', fontWeight: '700', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {purchases.map(purchase => (
                  <tr key={purchase.id} style={{ borderBottom: '1px solid var(--border)' }}>
                    <td style={{ padding: '14px 18px', fontSize: '14px' }}>
                      {new Date(purchase.created_at).toLocaleDateString('en-LK', { year: 'numeric', month: 'short', day: 'numeric' })}
                    </td>
                    <td style={{ padding: '14px 18px', fontSize: '14px', fontWeight: 700 }}>
                      {purchase.products?.name || 'Water Bottle'} ({purchase.products?.size_litres}L)
                    </td>
                    <td style={{ padding: '14px 18px', fontSize: '14px', fontWeight: 600, color: 'var(--text-secondary)' }}>
                      {purchase.quantity} units
                    </td>
                    <td style={{ padding: '14px 18px', fontSize: '14px', fontWeight: 700 }}>
                      {fmtLKR(purchase.total_price)}
                    </td>
                    <td style={{ padding: '14px 18px', fontSize: '14px' }}>
                      <span className={`badge ${purchase.payment_status === 'paid' ? 'paid' : 'unpaid'}`}>
                        {purchase.payment_status}
                      </span>
                    </td>
                    <td style={{ padding: '14px 18px' }}>
                      {purchase.payment_status === 'pending' ? (
                        <button
                          onClick={() => setPayModal({
                            _type: 'order',
                            id: purchase.id,
                            total_amount_due: purchase.total_price,
                            product_name: purchase.products?.name || 'Water Bottle',
                            quantity: purchase.quantity,
                            created_at: purchase.created_at
                          })}
                          style={{
                            padding: '7px 14px', background: 'linear-gradient(135deg,#3F8CFF,#1A73E8)',
                            color: 'white', border: 'none', borderRadius: '9px', fontSize: '12px',
                            fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit',
                            display: 'flex', alignItems: 'center', gap: '5px', whiteSpace: 'nowrap'
                          }}
                        >
                          <i className="bx bx-credit-card" /> Pay Now
                        </button>
                      ) : (
                        <span style={{ fontSize: '12px', color: '#10B981', fontWeight: 700 }}>
                          <i className="bx bx-check" /> Paid
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Payment Modal */}
      {payModal && (
        <PaymentModal
          report={payModal}
          onClose={() => setPayModal(null)}
          onSuccess={() => { fetchReportsAndPurchases(); setPayModal(null); }}
        />
      )}
    </>
  );
};

export default CustomerDashboard;
