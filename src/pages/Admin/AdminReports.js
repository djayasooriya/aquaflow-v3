import React, { useState, useEffect, useCallback } from 'react';
import { supabase } from '../../lib/supabaseClient';
import { emailAPI } from '../../lib/emailAPI';
import toast from 'react-hot-toast';

const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const fmtLKR = (v) => `LKR ${parseFloat(v || 0).toLocaleString('en-LK', { minimumFractionDigits: 2 })}`;

const AdminReports = () => {
  const [reports, setReports] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [filterMonth, setFilterMonth] = useState('');
  const [filterYear, setFilterYear] = useState('');
  const [activeTab, setActiveTab] = useState('monthly'); // 'monthly' | 'daily'

  const fetchReports = useCallback(async () => {
    setLoading(true);
    try {
      const [{ data: reportsData, error: reportsError }, { data: ordersData, error: ordersError }] = await Promise.all([
        supabase
          .from('monthly_reports')
          .select('*, profiles(full_name, phone)')
          .order('year', { ascending: false })
          .order('month', { ascending: false }),
        supabase
          .from('orders')
          .select('*, profiles!orders_customer_id_fkey(full_name, phone), products(name, size_litres)')
          .order('created_at', { ascending: false })
      ]);

      if (reportsError) throw reportsError;
      if (ordersError) throw ordersError;

      setReports(reportsData || []);
      setOrders(ordersData || []);
    } catch (err) {
      toast.error('Failed to load reports data.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchReports();
  }, [fetchReports]);

  const handleGenerateReports = async () => {
    setGenerating(true);
    const toastId = toast.loading('Generating monthly billing reports...');
    try {
      // Try invoking the Edge Function first
      const { data, error } = await supabase.functions.invoke('generate-monthly-reports');
      
      if (error) throw error;
      
      toast.success(data?.message || 'Monthly reports successfully generated and sent!', { id: toastId });
      fetchReports();
    } catch (err) {
      console.warn('Edge Function request failed. Falling back to client-side generation...', err);
      
      try {
        const now = new Date();
        let targetYear = filterYear ? parseInt(filterYear, 10) : now.getFullYear();
        let targetMonth = filterMonth ? parseInt(filterMonth, 10) : (now.getMonth() + 1);

        const startDate = new Date(Date.UTC(targetYear, targetMonth - 1, 1));
        const endDate = new Date(Date.UTC(targetYear, targetMonth, 1));

        // 1. Fetch all customer profiles
        const { data: customers, error: custError } = await supabase
          .from('profiles')
          .select('*')
          .eq('role', 'customer');

        if (custError) throw custError;

        let generatedCount = 0;

        for (const customer of (customers || [])) {
          // 2. Fetch customer's orders for the target month
          const { data: orders, error: ordersError } = await supabase
            .from('orders')
            .select('*, products(name, size_litres)')
            .eq('customer_id', customer.id)
            .gte('created_at', startDate.toISOString())
            .lt('created_at', endDate.toISOString());

          if (ordersError || !orders || orders.length === 0) continue;

          const total_bottles_purchased = orders.reduce((sum, o) => sum + o.quantity, 0);
          const total_empty_bottles_returned = orders.reduce((sum, o) => sum + o.empty_bottles_returned, 0);
          // eslint-disable-next-line no-unused-vars
          const total_amount_due = orders.reduce((sum, o) => sum + parseFloat(o.total_price), 0);

          // ✅ FIX: Determine payment_status based on actual order payment statuses.
          // If ALL orders are paid (cash), mark the report as paid.
          // If SOME orders are unpaid, mark as unpaid with the remaining amount.
          const unpaidOrders = orders.filter(o => o.payment_status !== 'paid');
          const payment_status = unpaidOrders.length === 0 ? 'paid' : 'unpaid';
          const outstanding_amount_due = unpaidOrders.reduce((sum, o) => sum + parseFloat(o.total_price), 0);

          const lineItems = orders.map(o => ({
            product_name: o.products?.name || 'Water Bottle',
            quantity: o.quantity,
            unit_price: parseFloat(o.unit_price),
            total_price: parseFloat(o.total_price),
            payment_status: o.payment_status,
            created_at: o.created_at
          }));

          // 3. Upsert monthly report — preserve payment status correctly
          const { error: reportError } = await supabase
            .from('monthly_reports')
            .upsert({
              customer_id: customer.id,
              month: targetMonth,
              year: targetYear,
              total_bottles_purchased,
              total_empty_bottles_returned,
              total_amount_due: outstanding_amount_due,
              payment_status,
              report_data: { items: lineItems }
            }, { onConflict: 'customer_id,month,year' });

          if (!reportError) {
            generatedCount++;
          }
        }

        toast.success(`Generated ${generatedCount} reports client-side (local database fallback)!`, { id: toastId });
        fetchReports();
      } catch (fallbackErr) {
        toast.error(fallbackErr.message || 'Failed to generate reports client-side.', { id: toastId });
        console.error(fallbackErr);
      }
    } finally {
      setGenerating(false);
    }
  };

  const handleSendEmail = async (reportId) => {
    const toastId = toast.loading('Sending report email...');
    try {
      await emailAPI.sendMonthlyReport(reportId);
      toast.success('Email successfully sent!', { id: toastId });
      fetchReports();
    } catch (err) {
      toast.error(err.message || 'Failed to send email.', { id: toastId });
      console.error(err);
    }
  };

  const handleMarkAsPaid = async (report) => {
    const toastId = toast.loading('Marking report as paid...');
    try {
      // 1. Mark the monthly report as paid
      const { error: repErr } = await supabase
        .from('monthly_reports')
        .update({ payment_status: 'paid' })
        .eq('id', report.id);
      if (repErr) throw repErr;

      // 2. Update all underlying orders for that customer/month/year to paid
      const startDate = new Date(Date.UTC(report.year, report.month - 1, 1));
      const endDate   = new Date(Date.UTC(report.year, report.month, 1));
      await supabase
        .from('orders')
        .update({ payment_status: 'paid' })
        .eq('customer_id', report.customer_id)
        .neq('payment_status', 'paid')
        .gte('created_at', startDate.toISOString())
        .lt('created_at', endDate.toISOString());

      // 3. Insert a payment record for audit trail
      await supabase.from('payments').insert({
        customer_id: report.customer_id,
        monthly_report_id: report.id,
        amount: parseFloat(report.total_amount_due),
        method: 'cash_in_shop',
        status: 'completed',
        paid_at: new Date().toISOString()
      });

      toast.success('Report marked as paid!', { id: toastId });
      fetchReports();
    } catch (err) {
      toast.error(err.message || 'Failed to mark as paid.', { id: toastId });
      console.error(err);
    }
  };

  const dailySummary = React.useMemo(() => {
    const groups = {};
    orders.forEach(o => {
      const dateStr = new Date(o.created_at).toLocaleDateString('en-LK', { year: 'numeric', month: 'short', day: 'numeric' });
      const rawDate = new Date(o.created_at);
      const key = rawDate.toISOString().split('T')[0]; // YYYY-MM-DD grouping
      
      if (!groups[key]) {
        groups[key] = {
          dateKey: key,
          dateStr,
          rawDate,
          totalOrders: 0,
          bottlesPurchased: 0,
          bottlesReturned: 0,
          revenue: 0,
          cashRevenue: 0,
          pendingRevenue: 0
        };
      }
      
      groups[key].totalOrders += 1;
      groups[key].bottlesPurchased += o.quantity;
      groups[key].bottlesReturned += o.empty_bottles_returned;
      groups[key].revenue += parseFloat(o.total_price);
      
      if (o.payment_status === 'paid') {
        groups[key].cashRevenue += parseFloat(o.total_price);
      } else {
        groups[key].pendingRevenue += parseFloat(o.total_price);
      }
    });
    
    return Object.values(groups).sort((a, b) => b.rawDate - a.rawDate);
  }, [orders]);

  const filteredReports = reports.filter(r => {
    if (filterMonth && r.month !== parseInt(filterMonth, 10)) return false;
    if (filterYear && r.year !== parseInt(filterYear, 10)) return false;
    return true;
  });

  const downloadMonthlyCSV = () => {
    if (filteredReports.length === 0) {
      toast.error('No reports to download');
      return;
    }
    const headers = ['Customer Name', 'Phone', 'Period', 'Bottles Purchased', 'Empty Returned', 'Amount Due (LKR)', 'Payment Status', 'Email Status'];
    const rows = filteredReports.map(r => [
      r.profiles?.full_name || 'Deleted Customer',
      r.profiles?.phone || '',
      `${MONTH_NAMES[r.month - 1]} ${r.year}`,
      r.total_bottles_purchased,
      r.total_empty_bottles_returned,
      parseFloat(r.total_amount_due).toFixed(2),
      r.payment_status,
      r.email_sent ? 'Sent' : 'Not Sent'
    ]);

    const csvContent = "data:text/csv;charset=utf-8," 
      + [headers.join(','), ...rows.map(e => e.map(val => `"${val}"`).join(','))].join('\n');
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `Monthly_Invoices_Export.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const downloadDailyCSV = () => {
    if (dailySummary.length === 0) {
      toast.error('No daily data to download');
      return;
    }
    const headers = ['Date', 'Total Orders', 'Bottles Sold', 'Empty Returned', 'Cash Received (LKR)', 'To Be Invoiced (LKR)', 'Total Revenue (LKR)'];
    const rows = dailySummary.map(d => [
      d.dateStr,
      d.totalOrders,
      d.bottlesPurchased,
      d.bottlesReturned,
      d.cashRevenue.toFixed(2),
      d.pendingRevenue.toFixed(2),
      d.revenue.toFixed(2)
    ]);

    const csvContent = "data:text/csv;charset=utf-8," 
      + [headers.join(','), ...rows.map(e => e.map(val => `"${val}"`).join(','))].join('\n');
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `Daily_Sales_Export.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <>
      <style>{`
        .reports-page { animation: fadeIn 0.3s ease; }
        @keyframes fadeIn { from { opacity:0; transform:translateY(8px); } to { opacity:1; transform:translateY(0); } }
        
        .reports-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 24px; }
        .reports-header h1 { font-size: 24px; font-weight: 800; color: var(--text-primary); letter-spacing: -0.6px; }
        .reports-header p { font-size: 13px; color: var(--text-secondary); margin-top: 3px; font-weight: 500; }
        
        .btn-primary { padding: 12px 22px; background: linear-gradient(135deg, #3F8CFF 0%, #1A73E8 100%); color: white; border: none; border-radius: 12px; font-size: 14px; font-weight: 700; cursor: pointer; font-family: inherit; transition: all 0.2s; box-shadow: 0 4px 14px rgba(63,140,255,0.3); display: flex; align-items: center; gap: 8px; }
        .btn-primary:hover:not(:disabled) { transform: translateY(-1px); box-shadow: 0 6px 20px rgba(63,140,255,0.4); }
        .btn-primary:disabled { opacity: 0.7; cursor: not-allowed; }

        .reports-tabs { display: flex; border-bottom: 2px solid var(--border); margin-bottom: 24px; gap: 24px; }
        .reports-tab { padding: 12px 4px; font-size: 15px; font-weight: 700; color: var(--text-secondary); cursor: pointer; border: none; background: transparent; position: relative; border-bottom: 2px solid transparent; margin-bottom: -2px; transition: all 0.2s; font-family: inherit; }
        .reports-tab:hover { color: #3F8CFF; }
        .reports-tab.active { color: #3F8CFF; border-bottom-color: #3F8CFF; }

        .filters-panel { display: flex; align-items: center; gap: 12px; margin-bottom: 18px; }
        .filter-select { padding: 10px 14px; border: 1.5px solid var(--border); border-radius: 11px; font-size: 13px; font-weight: 600; color: var(--text-primary); background: var(--bg-card); outline: none; }
        .filter-select:focus { border-color: #3F8CFF; }

        .table-wrap { background: var(--bg-card); border-radius: 18px; border: 1px solid var(--border); overflow: hidden; box-shadow: 0 2px 8px rgba(0,0,0,0.04); }
        table { width: 100%; border-collapse: collapse; }
        thead tr { background: var(--bg-hover); border-bottom: 1.5px solid var(--border); }
        th { padding: 13px 18px; text-align: left; font-size: 11px; font-weight: 700; color: var(--text-secondary); text-transform: uppercase; letter-spacing: 0.5px; }
        td { padding: 14px 18px; font-size: 14px; color: var(--text-primary); border-bottom: 1px solid var(--border); vertical-align: middle; }
        tr:last-child td { border-bottom: none; }
        tbody tr:hover { background: var(--bg-hover); }

        .customer-name { font-weight: 700; }
        .customer-email { color: var(--text-secondary); font-size: 12px; font-weight: 600; margin-top: 1px; }

        .badge { padding: 4px 10px; border-radius: 99px; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; display: inline-block; }
        .badge.paid { background: #EDFAF4; color: #10B981; border: 1px solid #A7F3D0; }
        .badge.unpaid { background: #FFEFEF; color: #FF5A5F; border: 1px solid #FFD1D2; }

        .badge-email { display: inline-flex; align-items: center; gap: 4px; padding: 4px 10px; border-radius: 99px; font-size: 11px; font-weight: 700; }
        .badge-email.sent { background: #EBF3FF; color: #3F8CFF; border: 1px solid #BFDBFE; }
        .badge-email.unsent { background: #F3F4F6; color: #6B7280; border: 1px solid #E5E7EB; }

        .action-btn { width: 34px; height: 34px; border-radius: 9px; border: 1.5px solid var(--border); background: var(--bg-hover); display: flex; align-items: center; justify-content: center; cursor: pointer; font-size: 16px; color: #3F8CFF; transition: all 0.2s; }
        .action-btn:hover { background: #EBF3FF; border-color: #BFDBFE; }

        .spinner { width: 16px; height: 16px; border: 2px solid rgba(255,255,255,0.35); border-top-color: white; border-radius: 50%; animation: spin 0.7s linear infinite; display: inline-block; }
        @keyframes spin { to { transform: rotate(360deg); } }

        .skeleton { background: linear-gradient(90deg, #F0F0F0 25%, #E8E8E8 50%, #F0F0F0 75%); background-size: 200% 100%; animation: shimmer 1.5s infinite; border-radius: 4px; }
        @keyframes shimmer { from { background-position: 200% 0; } to { background-position: -200% 0; } }
      `}</style>

      <div className="reports-page">
        <div className="reports-header">
          <div>
            <h1>Business Reports</h1>
            <p>Monitor your shop performance on monthly and daily scopes.</p>
          </div>
          {activeTab === 'monthly' && (
            <button 
              className="btn-primary" 
              onClick={handleGenerateReports}
              disabled={generating}
            >
              {generating ? (
                <><span className="spinner" /> Generating...</>
              ) : (
                <><i className="bx bx-cog" /> Generate Monthly Reports</>
              )}
            </button>
          )}
        </div>

        <div className="reports-tabs">
          <button 
            className={`reports-tab${activeTab === 'monthly' ? ' active' : ''}`}
            onClick={() => setActiveTab('monthly')}
          >
            Monthly Invoices
          </button>
          <button 
            className={`reports-tab${activeTab === 'daily' ? ' active' : ''}`}
            onClick={() => setActiveTab('daily')}
          >
            Daily Sales Summary
          </button>
        </div>

        {activeTab === 'monthly' ? (
          <>
            <div className="filters-panel">
              <select 
                className="filter-select" 
                value={filterMonth} 
                onChange={e => setFilterMonth(e.target.value)}
              >
                <option value="">All Months</option>
                {MONTH_NAMES.map((name, i) => (
                  <option key={i + 1} value={i + 1}>{name}</option>
                ))}
              </select>

              <select 
                className="filter-select" 
                value={filterYear} 
                onChange={e => setFilterYear(e.target.value)}
              >
                <option value="">All Years</option>
                <option value="2026">2026</option>
                <option value="2025">2025</option>
              </select>

              <button 
                className="btn-primary" 
                style={{ marginLeft: 'auto', padding: '10px 18px', fontSize: '13px', background: '#10B981', boxShadow: '0 4px 14px rgba(16,185,129,0.2)' }}
                onClick={downloadMonthlyCSV}
              >
                <i className="bx bx-download" /> Download CSV
              </button>
            </div>

            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Customer</th>
                    <th>Period</th>
                    <th>Bottles (Purchased/Returned)</th>
                    <th>Amount Due</th>
                    <th>Payment Status</th>
                    <th>Email Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    [1, 2, 3].map(i => (
                      <tr key={i}>
                        {[1, 2, 3, 4, 5, 6, 7].map(j => <td key={j}><div className="skeleton" style={{ height: 20 }} /></td>)}
                      </tr>
                    ))
                  ) : filteredReports.length === 0 ? (
                    <tr>
                      <td colSpan={7} style={{ textAlign: 'center', padding: '40px', color: 'var(--text-secondary)', fontWeight: 600 }}>
                        No reports generated yet or no matching reports.
                      </td>
                    </tr>
                  ) : (
                    filteredReports.map(report => (
                      <tr key={report.id}>
                        <td>
                          <div className="customer-name">{report.profiles?.full_name || 'Deleted Customer'}</div>
                          <div className="customer-email">{report.profiles?.phone || 'No phone'}</div>
                        </td>
                        <td style={{ fontWeight: 600 }}>{MONTH_NAMES[report.month - 1]} {report.year}</td>
                        <td style={{ fontWeight: 600, color: 'var(--text-secondary)' }}>
                          {report.total_bottles_purchased} / {report.total_empty_bottles_returned}
                        </td>
                        <td style={{ fontWeight: 700 }}>{fmtLKR(report.total_amount_due)}</td>
                        <td>
                          <span className={`badge ${report.payment_status}`}>{report.payment_status}</span>
                        </td>
                        <td>
                          {report.email_sent ? (
                            <span className="badge-email sent" title={report.email_sent_at ? new Date(report.email_sent_at).toLocaleString() : ''}>
                              <i className="bx bx-check-circle" /> Sent
                            </span>
                          ) : (
                            <span className="badge-email unsent">
                              <i className="bx bx-x-circle" /> Not Sent
                            </span>
                          )}
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: 6 }}>
                            <button 
                              className="action-btn" 
                              onClick={() => handleSendEmail(report.id)}
                              title="Resend email to customer"
                            >
                              <i className="bx bx-mail-send" />
                            </button>
                            {report.payment_status === 'unpaid' && (
                              <button
                                className="action-btn"
                                onClick={() => handleMarkAsPaid(report)}
                                title="Mark as paid (admin override)"
                                style={{ color: '#10B981', borderColor: '#A7F3D0', background: '#EDFAF4' }}
                              >
                                <i className="bx bx-check-circle" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </>
        ) : (
          <>
            <div className="filters-panel" style={{ justifyContent: 'flex-end' }}>
              <button 
                className="btn-primary" 
                style={{ padding: '10px 18px', fontSize: '13px', background: '#10B981', boxShadow: '0 4px 14px rgba(16,185,129,0.2)' }}
                onClick={downloadDailyCSV}
              >
                <i className="bx bx-download" /> Download CSV
              </button>
            </div>
            <div className="table-wrap">
              <table>
                <thead>
                <tr>
                  <th>Date</th>
                  <th>Total Orders</th>
                  <th>Bottles Sold</th>
                  <th>Empty Returned</th>
                  <th>Cash Received</th>
                  <th>To Be Invoiced</th>
                  <th>Total Revenue</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  [1, 2, 3].map(i => (
                    <tr key={i}>
                      {[1, 2, 3, 4, 5, 6, 7].map(j => <td key={j}><div className="skeleton" style={{ height: 20 }} /></td>)}
                    </tr>
                  ))
                ) : dailySummary.length === 0 ? (
                  <tr>
                    <td colSpan={7} style={{ textAlign: 'center', padding: '40px', color: 'var(--text-secondary)', fontWeight: 600 }}>
                      No daily order records found.
                    </td>
                  </tr>
                ) : (
                  dailySummary.map((day, idx) => (
                    <tr key={idx}>
                      <td style={{ fontWeight: 700 }}>{day.dateStr}</td>
                      <td style={{ fontWeight: 600, color: 'var(--text-secondary)' }}>{day.totalOrders} sales</td>
                      <td style={{ fontWeight: 600, color: 'var(--text-secondary)' }}>{day.bottlesPurchased} bottles</td>
                      <td style={{ fontWeight: 600, color: 'var(--text-secondary)' }}>{day.bottlesReturned} bottles</td>
                      <td style={{ fontWeight: 700, color: '#10B981' }}>{fmtLKR(day.cashRevenue)}</td>
                      <td style={{ fontWeight: 700, color: '#F59E0B' }}>{fmtLKR(day.pendingRevenue)}</td>
                      <td style={{ fontWeight: 800, color: '#3F8CFF' }}>{fmtLKR(day.revenue)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </>
        )}
      </div>
    </>
  );
};

export default AdminReports;
