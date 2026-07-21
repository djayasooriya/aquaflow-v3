import React, { useState, useEffect, useCallback } from 'react';
import { supabase } from '../../lib/supabaseClient';
import { emailAPI } from '../../lib/emailAPI';
import toast from 'react-hot-toast';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip
} from 'recharts';

const fmtLKR = (v) => `LKR ${parseFloat(v || 0).toLocaleString('en-LK', { minimumFractionDigits: 2 })}`;

const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

const AdminRevenue = () => {
  const [revenueData, setRevenueData] = useState([]);
  const [unpaidReports, setUnpaidReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({ totalRevenue: 0, totalPayments: 0, averagePayment: 0, totalOutstanding: 0 });

  const fetchRevenue = useCallback(async () => {
    setLoading(true);
    try {
      const [{ data, error }, { data: unpaidData, error: unpaidError }] = await Promise.all([
        supabase.from('revenue_summary').select('*'),
        supabase.from('monthly_reports').select('*, profiles(full_name, phone)').eq('payment_status', 'unpaid')
      ]);

      if (error) throw error;
      if (unpaidError) throw unpaidError;

      // Format data for chart display
      const formatted = (data || []).map(row => {
        const date = new Date(row.month);
        const monthName = date.toLocaleDateString('en-LK', { month: 'short', year: 'numeric' });
        return {
          month: monthName,
          rawMonth: date,
          revenue: parseFloat(row.total_revenue || 0),
          payments: parseInt(row.payment_count || 0, 10),
        };
      }).sort((a, b) => a.rawMonth - b.rawMonth); // Chronological for chart

      setRevenueData(formatted);

      // Compute statistics
      const totalRev = formatted.reduce((acc, row) => acc + row.revenue, 0);
      const totalPay = formatted.reduce((acc, row) => acc + row.payments, 0);
      const avgPay = totalPay > 0 ? totalRev / totalPay : 0;

      setUnpaidReports(unpaidData || []);
      const totalOut = (unpaidData || []).reduce((acc, r) => acc + parseFloat(r.total_amount_due || 0), 0);

      setStats({
        totalRevenue: totalRev,
        totalPayments: totalPay,
        averagePayment: avgPay,
        totalOutstanding: totalOut
      });

    } catch (err) {
      toast.error('Failed to load revenue analytics.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchRevenue();
  }, [fetchRevenue]);

  const handleSendEmail = async (reportId) => {
    const toastId = toast.loading('Sending reminder email...');
    try {
      await emailAPI.sendMonthlyReport(reportId);
      toast.success('Reminder successfully sent!', { id: toastId });
      fetchRevenue();
    } catch (err) {
      toast.error(err.message || 'Failed to send reminder.', { id: toastId });
      console.error(err);
    }
  };

  const handleMarkAsPaid = async (report) => {
    const toastId = toast.loading('Marking as paid...');
    try {
      // 1. Update the monthly report itself
      const { error: repErr } = await supabase
        .from('monthly_reports')
        .update({ payment_status: 'paid' })
        .eq('id', report.id);
      if (repErr) throw repErr;

      // 2. Update all underlying orders for this customer/month/year to 'paid'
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

      toast.success('Report marked as paid and orders updated!', { id: toastId });
      fetchRevenue();
    } catch (err) {
      toast.error(err.message || 'Failed to mark as paid.', { id: toastId });
      console.error(err);
    }
  };

  const handleSendAllReminders = async () => {
    if (unpaidReports.length === 0) return toast.info('No outstanding payments.');
    const toastId = toast.loading('Sending reminders for all outstanding payments...');
    try {
      const { error } = await supabase.functions.invoke('generate-monthly-reports');
      if (error) throw error;
      toast.success('All reminders successfully sent!', { id: toastId });
      fetchRevenue();
    } catch (err) {
      toast.error(err.message || 'Failed to send reminders.', { id: toastId });
      console.error(err);
    }
  };

  return (
    <>
      <style>{`
        .revenue-page { animation: fadeIn 0.3s ease; }
        @keyframes fadeIn { from { opacity:0; transform:translateY(8px); } to { opacity:1; transform:translateY(0); } }
        
        .rev-stats { display: grid; grid-template-columns: repeat(4, 1fr); gap: 18px; margin-bottom: 28px; }
        .stat-card { background: var(--bg-card); border-radius: 16px; padding: 22px; border: 1px solid var(--border); box-shadow: 0 2px 8px rgba(0,0,0,0.04); display: flex; align-items: center; gap: 16px; }
        .stat-icon { width: 46px; height: 46px; border-radius: 13px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
        .stat-icon.green { background: #EDFAF4; color: #10B981; }
        .stat-icon.blue { background: #EBF3FF; color: #3F8CFF; }
        .stat-icon.orange { background: #FEF3C7; color: #F59E0B; }
        .stat-icon.red { background: #FFEFEF; color: #FF5A5F; }
        .stat-icon i { font-size: 22px; }

        .btn-primary { padding: 8px 16px; background: linear-gradient(135deg, #3F8CFF 0%, #1A73E8 100%); color: white; border: none; border-radius: 10px; font-size: 13px; font-weight: 700; cursor: pointer; font-family: inherit; transition: all 0.2s; box-shadow: 0 4px 14px rgba(63,140,255,0.3); display: inline-flex; align-items: center; gap: 8px; }
        .btn-primary:hover { transform: translateY(-1px); box-shadow: 0 6px 20px rgba(63,140,255,0.4); }
        .action-btn { width: 32px; height: 32px; border-radius: 8px; border: 1.5px solid var(--border); background: var(--bg-hover); display: flex; align-items: center; justify-content: center; cursor: pointer; font-size: 16px; color: #3F8CFF; transition: all 0.2s; }
        .action-btn:hover { background: #EBF3FF; border-color: #BFDBFE; }
        
        .customer-name { font-weight: 700; }
        .customer-email { color: var(--text-secondary); font-size: 12px; font-weight: 600; margin-top: 1px; }
        .badge-email { display: inline-flex; align-items: center; gap: 4px; padding: 4px 10px; border-radius: 99px; font-size: 11px; font-weight: 700; }
        .badge-email.sent { background: #EBF3FF; color: #3F8CFF; border: 1px solid #BFDBFE; }
        .badge-email.unsent { background: #F3F4F6; color: #6B7280; border: 1px solid #E5E7EB; }
        .stat-label { font-size: 12px; color: var(--text-secondary); font-weight: 600; text-transform: uppercase; letter-spacing: 0.5px; }
        .stat-value { font-size: 20px; font-weight: 800; color: var(--text-primary); letter-spacing: -0.5px; margin-top: 2px; }

        .chart-panel { background: var(--bg-card); border-radius: 18px; border: 1px solid var(--border); padding: 24px; box-shadow: 0 2px 8px rgba(0,0,0,0.04); margin-bottom: 28px; }
        .chart-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 20px; }
        .chart-title { font-size: 15px; font-weight: 800; color: var(--text-primary); display: flex; align-items: center; gap: 8px; }
        .chart-title i { font-size: 18px; color: #3F8CFF; }

        .table-panel { background: var(--bg-card); border-radius: 18px; border: 1px solid var(--border); overflow: hidden; box-shadow: 0 2px 8px rgba(0,0,0,0.04); }
        .table-header { padding: 18px 22px; border-bottom: 1.5px solid var(--border); font-size: 15px; font-weight: 800; color: var(--text-primary); display: flex; align-items: center; gap: 8px; }
        .table-header i { font-size: 18px; color: #3F8CFF; }
        
        table { width: 100%; border-collapse: collapse; }
        thead tr { background: var(--bg-hover); border-bottom: 1.5px solid var(--border); }
        th { padding: 13px 18px; text-align: left; font-size: 11px; font-weight: 700; color: var(--text-secondary); text-transform: uppercase; letter-spacing: 0.5px; }
        td { padding: 14px 18px; font-size: 14px; color: var(--text-primary); border-bottom: 1px solid var(--border); }
        tr:last-child td { border-bottom: none; }
        tbody tr:hover { background: var(--bg-hover); }

        .skeleton { background: linear-gradient(90deg, #F0F0F0 25%, #E8E8E8 50%, #F0F0F0 75%); background-size: 200% 100%; animation: shimmer 1.5s infinite; border-radius: 8px; }
        @keyframes shimmer { from { background-position: 200% 0; } to { background-position: -200% 0; } }

        @media (max-width: 768px) {
          .rev-stats { grid-template-columns: 1fr; }
        }
      `}</style>

      <div className="revenue-page">
        {/* Stats */}
        <div className="rev-stats">
          <div className="stat-card">
            <div className="stat-icon green"><i className="bx bx-trending-up" /></div>
            <div>
              <div className="stat-label">Total Lifetime Revenue</div>
              <div className="stat-value">{loading ? '—' : fmtLKR(stats.totalRevenue)}</div>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon blue"><i className="bx bx-receipt" /></div>
            <div>
              <div className="stat-label">Total Transactions</div>
              <div className="stat-value">{loading ? '—' : stats.totalPayments}</div>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon orange"><i className="bx bx-wallet" /></div>
            <div>
              <div className="stat-label">Average Order Size</div>
              <div className="stat-value">{loading ? '—' : fmtLKR(stats.averagePayment)}</div>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon red"><i className="bx bx-money-withdraw" /></div>
            <div>
              <div className="stat-label">Total Outstanding</div>
              <div className="stat-value">{loading ? '—' : fmtLKR(stats.totalOutstanding)}</div>
            </div>
          </div>
        </div>

        {/* Chart */}
        <div className="chart-panel">
          <div className="chart-header">
            <div className="chart-title">
              <i className="bx bx-bar-chart-alt-2" /> Monthly Revenue Trend
            </div>
          </div>
          {loading ? (
            <div className="skeleton" style={{ height: 300 }} />
          ) : revenueData.length === 0 ? (
            <div style={{ padding: '40px 0', textAlign: 'center', color: 'var(--text-secondary)', fontWeight: 600 }}>
              No payments completed yet. Charts will populate once orders are processed.
            </div>
          ) : (
            <div style={{ width: '100%', height: 300 }}>
              <ResponsiveContainer>
                <BarChart data={revenueData} margin={{ top: 10, right: 10, left: 10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
                  <XAxis dataKey="month" stroke="var(--text-secondary)" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis stroke="var(--text-secondary)" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(v) => `LKR ${v}`} />
                  <Tooltip 
                    formatter={(value) => [fmtLKR(value), 'Revenue']}
                    contentStyle={{ fontFamily: 'Plus Jakarta Sans', borderRadius: 12, border: '1.5px solid var(--border)', boxShadow: '0 4px 16px rgba(0,0,0,0.05)' }} 
                  />
                  <Bar dataKey="revenue" fill="#3F8CFF" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Outstanding Payments Table */}
        <div className="table-panel" style={{ marginBottom: 28 }}>
          <div className="table-header" style={{ justifyContent: 'space-between', display: 'flex' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <i className="bx bx-error-circle" style={{ color: '#FF5A5F' }} /> Outstanding Payments
            </div>
            <button className="btn-primary" onClick={handleSendAllReminders}>
              <i className="bx bx-mail-send" /> Send All Reminders
            </button>
          </div>
          <table>
            <thead>
              <tr>
                <th>Customer</th>
                <th>Period</th>
                <th>Amount Due</th>
                <th>Email Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                [1, 2, 3].map(i => (
                  <tr key={i}>
                    {[1, 2, 3, 4, 5].map(j => <td key={j}><div className="skeleton" style={{ height: 20 }} /></td>)}
                  </tr>
                ))
              ) : unpaidReports.length === 0 ? (
                <tr>
                  <td colSpan={5} style={{ textAlign: 'center', padding: '40px', color: 'var(--text-secondary)', fontWeight: 600 }}>
                    No outstanding payments.
                  </td>
                </tr>
              ) : (
                unpaidReports.map(report => (
                  <tr key={report.id}>
                    <td>
                      <div className="customer-name">{report.profiles?.full_name || 'Deleted Customer'}</div>
                      <div className="customer-email">{report.profiles?.phone || 'No phone'}</div>
                    </td>
                    <td style={{ fontWeight: 600 }}>{MONTH_NAMES[report.month - 1]} {report.year}</td>
                    <td style={{ fontWeight: 700, color: '#FF5A5F' }}>{fmtLKR(report.total_amount_due)}</td>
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
                          title="Send reminder email"
                        >
                          <i className="bx bx-mail-send" />
                        </button>
                        <button 
                          className="action-btn"
                          onClick={() => handleMarkAsPaid(report)}
                          title="Mark as paid (admin override)"
                          style={{ color: '#10B981', borderColor: '#A7F3D0', background: '#EDFAF4' }}
                        >
                          <i className="bx bx-check-circle" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Breakdown Table */}
        <div className="table-panel">
          <div className="table-header">
            <i className="bx bx-table" /> Monthly Revenue Breakdown
          </div>
          <table>
            <thead>
              <tr>
                <th>Month</th>
                <th>Total Payments / Sales</th>
                <th>Completed Orders</th>
                <th>Revenue</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                [1, 2, 3].map(i => (
                  <tr key={i}>
                    {[1, 2, 3, 4].map(j => <td key={j}><div className="skeleton" style={{ height: 20 }} /></td>)}
                  </tr>
                ))
              ) : revenueData.length === 0 ? (
                <tr>
                  <td colSpan={4} style={{ textAlign: 'center', padding: '40px', color: 'var(--text-secondary)', fontWeight: 600 }}>
                    No breakdown data available.
                  </td>
                </tr>
              ) : (
                [...revenueData].reverse().map((row, i) => (
                  <tr key={i}>
                    <td style={{ fontWeight: 700 }}>{row.month}</td>
                    <td style={{ fontWeight: 600, color: 'var(--text-secondary)' }}>{row.payments} payments</td>
                    <td style={{ fontWeight: 600, color: 'var(--text-secondary)' }}>{row.payments} orders</td>
                    <td style={{ fontWeight: 700, color: '#10B981' }}>{fmtLKR(row.revenue)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
};

export default AdminRevenue;
