import React, { useState } from 'react';
import { supabase } from '../lib/supabaseClient';
import { useAuth } from '../context/AuthContext';
import { emailAPI } from '../lib/emailAPI';
import toast from 'react-hot-toast';

const PaymentModal = ({ report, onClose, onSuccess }) => {
  const { user } = useAuth();
  const [step, setStep] = useState('form'); // 'form' | 'processing' | 'success'
  const [card, setCard] = useState({ number: '', name: '', expiry: '', cvv: '' });
  const [errors, setErrors] = useState({});

  // Format card number with spaces
  const formatCardNumber = (val) => {
    return val.replace(/\D/g, '').slice(0, 16).replace(/(.{4})/g, '$1 ').trim();
  };

  const formatExpiry = (val) => {
    const digits = val.replace(/\D/g, '').slice(0, 4);
    if (digits.length >= 3) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
    return digits;
  };

  const validate = () => {
    const e = {};
    const raw = card.number.replace(/\s/g, '');
    if (raw.length < 16) e.number = 'Enter a valid 16-digit card number';
    if (!card.name.trim()) e.name = 'Cardholder name is required';
    if (card.expiry.length < 5) e.expiry = 'Enter valid expiry MM/YY';
    if (card.cvv.length < 3) e.cvv = 'CVV must be 3–4 digits';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setStep('processing');

    // Simulate ~1.5s processing
    await new Promise(res => setTimeout(res, 1500));

    try {
      const isOrder = report._type === 'order';
      
      // Insert payment record
      const paymentPayload = {
        customer_id: user.id,
        amount: report.total_amount_due,
        method: 'online_simulated',
        status: 'completed',
        paid_at: new Date().toISOString(),
      };

      if (isOrder) {
        paymentPayload.order_id = report.id;
      } else {
        paymentPayload.monthly_report_id = report.id;
      }

      const { error: payErr, data: paymentData } = await supabase.from('payments').insert(paymentPayload).select();
      if (payErr) throw payErr;
      
      const paymentId = paymentData?.[0]?.id;

      if (isOrder) {
        // 1. Mark this specific order as paid
        const { error: orderErr } = await supabase
          .from('orders')
          .update({ payment_status: 'paid' })
          .eq('id', report.id);
        if (orderErr) throw orderErr;

        // 2. REVERSE-SYNC FIX: After paying this order, check if ALL orders
        //    for this customer in the same calendar month are now paid.
        //    If yes, auto-mark the monthly report (if one exists) as paid,
        //    so the banner and admin views correctly reflect the paid state.
        if (report.created_at) {
          const d = new Date(report.created_at);
          const yr = d.getUTCFullYear();
          const mo = d.getUTCMonth() + 1;
          const startDate = new Date(Date.UTC(yr, mo - 1, 1));
          const endDate   = new Date(Date.UTC(yr, mo, 1));

          // Fetch all orders for this customer in that month (including this one we just paid)
          const { data: monthOrders } = await supabase
            .from('orders')
            .select('id, payment_status')
            .eq('customer_id', user.id)
            .gte('created_at', startDate.toISOString())
            .lt('created_at', endDate.toISOString());

          const allPaid = monthOrders && monthOrders.length > 0 &&
            monthOrders.every(o => o.id === report.id || o.payment_status === 'paid');

          if (allPaid) {
            // All orders in this month are now paid — mark the monthly report as paid
            await supabase
              .from('monthly_reports')
              .update({ payment_status: 'paid' })
              .eq('customer_id', user.id)
              .eq('month', mo)
              .eq('year', yr)
              .eq('payment_status', 'unpaid'); // only update if still unpaid
          }
        }
      } else {
        // Update monthly report status
        const { error: repErr } = await supabase
          .from('monthly_reports')
          .update({ payment_status: 'paid' })
          .eq('id', report.id);
        if (repErr) throw repErr;

        // Also mark all underlying orders for this report's month/year/customer
        // as paid so admin views and future report regeneration reflect the paid state.
        if (report.customer_id && report.month && report.year) {
          const startDate = new Date(Date.UTC(report.year, report.month - 1, 1));
          const endDate = new Date(Date.UTC(report.year, report.month, 1));
          await supabase
            .from('orders')
            .update({ payment_status: 'paid' })
            .eq('customer_id', report.customer_id)
            .neq('payment_status', 'paid')
            .gte('created_at', startDate.toISOString())
            .lt('created_at', endDate.toISOString());
        }
      }

      // Send payment confirmation email
      try {
        await emailAPI.sendPaymentConfirmation(user.id, paymentId, report.total_amount_due);
      } catch (emailErr) {
        console.warn('Email send failed, but payment was successful:', emailErr);
        // Don't fail the payment if email fails
      }

      setStep('success');
      toast.success('Payment successful!');
      setTimeout(() => { onSuccess(); onClose(); }, 2000);
    } catch (err) {
      console.error(err);
      toast.error('Payment failed. Please try again.');
      setStep('form');
    }
  };

  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  return (
    <>
      <style>{`
        .pm-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.45); backdrop-filter: blur(4px); z-index: 1000; display: flex; align-items: center; justify-content: center; padding: 20px; animation: fadeOverlay 0.2s ease; }
        @keyframes fadeOverlay { from { opacity:0; } to { opacity:1; } }
        .pm-modal { background: #fff; border-radius: 20px; width: 100%; max-width: 440px; box-shadow: 0 25px 60px rgba(0,0,0,0.2); animation: slideUp 0.3s ease; overflow: hidden; }
        @keyframes slideUp { from { opacity:0; transform: translateY(24px); } to { opacity:1; transform: translateY(0); } }
        .pm-header { padding: 24px 28px 20px; border-bottom: 1px solid #EEF0F5; display: flex; align-items: center; justify-content: space-between; }
        .pm-header-left { display: flex; align-items: center; gap: 12px; }
        .pm-icon { width: 42px; height: 42px; background: linear-gradient(135deg, #3F8CFF 0%, #1A73E8 100%); border-radius: 12px; display: flex; align-items: center; justify-content: center; box-shadow: 0 4px 14px rgba(63,140,255,0.3); }
        .pm-icon i { font-size: 20px; color: white; }
        .pm-title { font-size: 17px; font-weight: 800; color: #1C1D21; }
        .pm-subtitle { font-size: 12px; color: #8E92BC; font-weight: 500; margin-top: 1px; }
        .pm-close { width: 32px; height: 32px; border-radius: 50%; border: 1.5px solid #EEF0F5; background: #F8FAFD; display: flex; align-items: center; justify-content: center; cursor: pointer; color: #8E92BC; font-size: 16px; transition: all 0.2s ease; }
        .pm-close:hover { background: #FFEFEF; color: #FF5A5F; border-color: #FFD1D2; }

        .pm-summary { margin: 20px 28px; background: linear-gradient(135deg, #EBF3FF 0%, #F0F7FF 100%); border-radius: 14px; padding: 16px; border: 1px solid #BFDBFE; }
        .pm-summary-row { display: flex; justify-content: space-between; align-items: center; }
        .pm-summary-label { font-size: 13px; color: #4A5568; font-weight: 600; }
        .pm-summary-period { font-size: 12px; color: #8E92BC; margin-top: 2px; }
        .pm-summary-amount { font-size: 26px; font-weight: 800; color: #1C1D21; letter-spacing: -0.8px; }
        .pm-summary-currency { font-size: 14px; color: #8E92BC; font-weight: 600; margin-top: 4px; }
        .pm-sim-badge { display: inline-flex; align-items: center; gap: 5px; background: #FEF3C7; color: #D97706; border: 1px solid #FDE68A; border-radius: 99px; font-size: 10px; font-weight: 700; padding: 3px 10px; margin-top: 10px; text-transform: uppercase; letter-spacing: 0.5px; }

        .pm-body { padding: 4px 28px 24px; }
        .pm-card-preview { background: linear-gradient(135deg, #1C1D21 0%, #2D3748 100%); border-radius: 16px; padding: 20px; margin-bottom: 20px; color: white; position: relative; overflow: hidden; box-shadow: 0 8px 24px rgba(0,0,0,0.2); }
        .pm-card-preview::before { content: ''; position: absolute; width: 120px; height: 120px; background: rgba(63,140,255,0.12); border-radius: 50%; top: -30px; right: -30px; }
        .pm-card-preview::after { content: ''; position: absolute; width: 80px; height: 80px; background: rgba(255,255,255,0.03); border-radius: 50%; bottom: -10px; left: 30px; }
        .pm-card-top { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; }
        .pm-card-logo { font-size: 14px; font-weight: 800; }
        .pm-card-logo span { color: #3F8CFF; }
        .pm-card-chip { font-size: 22px; opacity: 0.7; }
        .pm-card-number { font-size: 15px; font-weight: 700; letter-spacing: 3px; color: rgba(255,255,255,0.85); margin-bottom: 14px; font-family: monospace; }
        .pm-card-bottom { display: flex; justify-content: space-between; align-items: flex-end; }
        .pm-card-holder-label { font-size: 8px; text-transform: uppercase; letter-spacing: 1px; opacity: 0.6; margin-bottom: 2px; }
        .pm-card-holder-name { font-size: 12px; font-weight: 700; text-transform: uppercase; }
        .pm-card-expiry-label { font-size: 8px; text-transform: uppercase; letter-spacing: 1px; opacity: 0.6; margin-bottom: 2px; text-align: right; }
        .pm-card-expiry-val { font-size: 13px; font-weight: 700; }

        .pm-field-group { margin-bottom: 14px; }
        .pm-field-label { font-size: 11px; font-weight: 700; color: #8E92BC; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 6px; }
        .pm-field-input { width: 100%; padding: 13px 14px; border: 1.5px solid #EEF0F5; border-radius: 11px; font-size: 14px; font-weight: 600; color: #1C1D21; font-family: inherit; background: #F8FAFD; outline: none; transition: all 0.2s ease; }
        .pm-field-input:focus { border-color: #3F8CFF; background: #fff; box-shadow: 0 0 0 3px rgba(63,140,255,0.1); }
        .pm-field-input.error { border-color: #FF5A5F; background: #FFEFEF; }
        .pm-field-error { font-size: 11px; color: #FF5A5F; font-weight: 600; margin-top: 4px; }
        .pm-row2 { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
        .pm-submit { width: 100%; padding: 15px; background: linear-gradient(135deg, #3F8CFF 0%, #1A73E8 100%); color: white; border: none; border-radius: 12px; font-size: 15px; font-weight: 700; cursor: pointer; font-family: inherit; transition: all 0.2s ease; box-shadow: 0 4px 14px rgba(63,140,255,0.35); display: flex; align-items: center; justify-content: center; gap: 8px; margin-top: 6px; }
        .pm-submit:hover:not(:disabled) { transform: translateY(-1px); box-shadow: 0 6px 20px rgba(63,140,255,0.45); }
        .pm-submit:disabled { opacity: 0.7; cursor: not-allowed; transform: none; }
        .pm-spinner { width: 18px; height: 18px; border: 2.5px solid rgba(255,255,255,0.4); border-top-color: white; border-radius: 50%; animation: spin 0.7s linear infinite; }
        @keyframes spin { to { transform: rotate(360deg); } }

        /* Processing state */
        .pm-processing { display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 40px 28px; gap: 16px; }
        .pm-processing-ring { width: 56px; height: 56px; border: 4px solid #EEF0F5; border-top-color: #3F8CFF; border-radius: 50%; animation: spin 0.8s linear infinite; }
        .pm-processing-text { font-size: 16px; font-weight: 700; color: #1C1D21; }
        .pm-processing-sub { font-size: 13px; color: #8E92BC; font-weight: 500; text-align: center; }

        /* Success state */
        .pm-success { display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 40px 28px; gap: 14px; }
        .pm-success-icon { width: 64px; height: 64px; background: linear-gradient(135deg, #10B981 0%, #059669 100%); border-radius: 50%; display: flex; align-items: center; justify-content: center; box-shadow: 0 8px 20px rgba(16,185,129,0.3); animation: popIn 0.4s ease; }
        @keyframes popIn { from { transform: scale(0.5); opacity: 0; } to { transform: scale(1); opacity: 1; } }
        .pm-success-icon i { font-size: 32px; color: white; }
        .pm-success-title { font-size: 18px; font-weight: 800; color: #1C1D21; }
        .pm-success-sub { font-size: 13px; color: #8E92BC; font-weight: 500; text-align: center; line-height: 1.5; }
        .pm-success-amount { font-size: 28px; font-weight: 800; color: #10B981; letter-spacing: -1px; }
      `}</style>

      <div className="pm-overlay" onClick={(e) => e.target === e.currentTarget && step !== 'processing' && onClose()}>
        <div className="pm-modal">
          {/* Header */}
          <div className="pm-header">
            <div className="pm-header-left">
              <div className="pm-icon"><i className="bx bx-credit-card" /></div>
              <div>
                <div className="pm-title">Secure Payment</div>
                <div className="pm-subtitle">Simulated card processing</div>
              </div>
            </div>
            {step !== 'processing' && (
              <button className="pm-close" onClick={onClose}><i className="bx bx-x" /></button>
            )}
          </div>

          {step === 'form' && (
            <>
              {/* Amount Summary */}
              <div className="pm-summary">
                <div className="pm-summary-row">
                  <div>
                    <div className="pm-summary-label">Outstanding Balance</div>
                    <div className="pm-summary-period">
                      {report._type === 'order'
                        ? `${report.product_name || 'Water Bottle'} × ${report.quantity} — ${new Date(report.created_at).toLocaleDateString('en-LK', { month: 'short', day: 'numeric', year: 'numeric' })}`
                        : `${monthNames[report.month - 1]} ${report.year} Monthly Report`
                      }
                    </div>
                  </div>
                  <div style={{textAlign:'right'}}>
                    <div className="pm-summary-amount">LKR {parseFloat(report.total_amount_due).toLocaleString('en-LK', {minimumFractionDigits:2})}</div>
                    <div className="pm-summary-currency">Sri Lankan Rupees</div>
                  </div>
                </div>
                <div><span className="pm-sim-badge"><i className="bx bx-info-circle" /> Simulation only — no real charge</span></div>
              </div>

              <div className="pm-body">
                {/* Card preview */}
                <div className="pm-card-preview">
                  <div className="pm-card-top">
                    <span className="pm-card-logo">Aqua<span>Flow</span></span>
                    <i className="bx bx-chip pm-card-chip" />
                  </div>
                  <div className="pm-card-number">
                    {card.number || '•••• •••• •••• ••••'}
                  </div>
                  <div className="pm-card-bottom">
                    <div>
                      <div className="pm-card-holder-label">Card Holder</div>
                      <div className="pm-card-holder-name">{card.name || 'YOUR NAME'}</div>
                    </div>
                    <div>
                      <div className="pm-card-expiry-label">Expires</div>
                      <div className="pm-card-expiry-val">{card.expiry || 'MM/YY'}</div>
                    </div>
                  </div>
                </div>

                <form onSubmit={handleSubmit}>
                  {/* Card number */}
                  <div className="pm-field-group">
                    <div className="pm-field-label">Card Number</div>
                    <input
                      className={`pm-field-input${errors.number ? ' error' : ''}`}
                      placeholder="1234 5678 9012 3456"
                      value={card.number}
                      onChange={e => setCard(p => ({ ...p, number: formatCardNumber(e.target.value) }))}
                      maxLength={19}
                    />
                    {errors.number && <div className="pm-field-error">{errors.number}</div>}
                  </div>

                  {/* Cardholder name */}
                  <div className="pm-field-group">
                    <div className="pm-field-label">Cardholder Name</div>
                    <input
                      className={`pm-field-input${errors.name ? ' error' : ''}`}
                      placeholder="John Silva"
                      value={card.name}
                      onChange={e => setCard(p => ({ ...p, name: e.target.value }))}
                    />
                    {errors.name && <div className="pm-field-error">{errors.name}</div>}
                  </div>

                  {/* Expiry + CVV */}
                  <div className="pm-row2">
                    <div className="pm-field-group">
                      <div className="pm-field-label">Expiry Date</div>
                      <input
                        className={`pm-field-input${errors.expiry ? ' error' : ''}`}
                        placeholder="MM/YY"
                        value={card.expiry}
                        onChange={e => setCard(p => ({ ...p, expiry: formatExpiry(e.target.value) }))}
                        maxLength={5}
                      />
                      {errors.expiry && <div className="pm-field-error">{errors.expiry}</div>}
                    </div>
                    <div className="pm-field-group">
                      <div className="pm-field-label">CVV</div>
                      <input
                        className={`pm-field-input${errors.cvv ? ' error' : ''}`}
                        placeholder="•••"
                        type="password"
                        value={card.cvv}
                        onChange={e => setCard(p => ({ ...p, cvv: e.target.value.replace(/\D/g, '').slice(0, 4) }))}
                        maxLength={4}
                      />
                      {errors.cvv && <div className="pm-field-error">{errors.cvv}</div>}
                    </div>
                  </div>

                  <button type="submit" className="pm-submit">
                    <i className="bx bx-lock-alt" />
                    Pay LKR {parseFloat(report.total_amount_due).toLocaleString('en-LK', {minimumFractionDigits:2})}
                  </button>
                </form>
              </div>
            </>
          )}

          {step === 'processing' && (
            <div className="pm-processing">
              <div className="pm-processing-ring" />
              <div className="pm-processing-text">Processing Payment...</div>
              <div className="pm-processing-sub">Please wait. Do not close this window.</div>
            </div>
          )}

          {step === 'success' && (
            <div className="pm-success">
              <div className="pm-success-icon"><i className="bx bx-check" /></div>
              <div className="pm-success-title">Payment Successful!</div>
              <div className="pm-success-amount">LKR {parseFloat(report.total_amount_due).toLocaleString('en-LK', {minimumFractionDigits:2})}</div>
              <div className="pm-success-sub">Your payment has been recorded. Your monthly report is now marked as paid.</div>
            </div>
          )}
        </div>
      </div>
    </>
  );
};

export default PaymentModal;
