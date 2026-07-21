import React, { useState, useEffect, useCallback } from 'react';
import { supabase } from '../../lib/supabaseClient';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';

const fmtLKR = (v) => `LKR ${parseFloat(v || 0).toLocaleString('en-LK', { minimumFractionDigits: 2 })}`;

// eslint-disable-next-line no-unused-vars
const BottleIcon = ({ size }) => {
  const lit = parseFloat(size || 0);
  if (lit >= 15) {
    return (
      <div style={{ position: 'relative', width: '32px', height: '40px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', marginRight: '6px' }}>
        <svg width="24" height="34" viewBox="0 0 24 34" fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect x="9" y="1" width="6" height="3" rx="1" fill="#1D4ED8" />
          <rect x="10" y="4" width="4" height="2" fill="#60A5FA" />
          <path d="M 5 11 L 3 11 L 3 19 L 5 19 Z" fill="#93C5FD" opacity="0.8" />
          <rect x="5" y="6" width="14" height="27" rx="4" fill="#3F8CFF" />
          <rect x="7" y="9" width="10" height="21" rx="2" fill="#60A5FA" />
          <path d="M 8 13 C 11 13, 13 14, 16 14" stroke="#93C5FD" strokeWidth="1.5" strokeLinecap="round" opacity="0.6" />
          <path d="M 8 20 C 11 20, 13 21, 16 21" stroke="#93C5FD" strokeWidth="1.5" strokeLinecap="round" opacity="0.6" />
        </svg>
        <span style={{ position: 'absolute', bottom: '6px', fontSize: '8px', fontWeight: '800', color: 'var(--bg-card)', pointerEvents: 'none' }}>{lit}L</span>
      </div>
    );
  }
  if (lit >= 5) {
    return (
      <div style={{ position: 'relative', width: '28px', height: '36px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', marginRight: '6px' }}>
        <svg width="20" height="30" viewBox="0 0 20 30" fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect x="7" y="1" width="6" height="2" rx="0.5" fill="#1D4ED8" />
          <rect x="8" y="3" width="4" height="2" fill="#60A5FA" />
          <path d="M 4 8 L 3 8 L 3 14 L 4 14 Z" fill="#93C5FD" opacity="0.6" />
          <rect x="4" y="5" width="12" height="24" rx="3" fill="#60A5FA" />
          <rect x="6" y="8" width="8" height="18" rx="1.5" fill="#93C5FD" />
        </svg>
        <span style={{ position: 'absolute', bottom: '5px', fontSize: '8px', fontWeight: '800', color: '#1D4ED8', pointerEvents: 'none' }}>{lit}L</span>
      </div>
    );
  }
  return (
    <div style={{ position: 'relative', width: '24px', height: '30px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', marginRight: '6px' }}>
      <svg width="16" height="26" viewBox="0 0 16 26" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect x="6" y="1" width="4" height="2" rx="0.5" fill="#1D4ED8" />
        <rect x="7" y="3" width="2" height="2" fill="#93C5FD" />
        <path d="M 3 6 L 13 6 L 13 22 C 13 23.5, 11.5 25, 10 25 L 6 25 C 4.5 25, 3 23.5, 3 22 Z" fill="#93C5FD" />
        <path d="M 5 8 L 11 8 L 11 20 C 11 21, 10 22, 9 22 L 7 22 C 6 22, 5 21, 5 20 Z" fill="#E0F2FE" />
      </svg>
      <span style={{ position: 'absolute', bottom: '4px', fontSize: '7px', fontWeight: '800', color: '#1D4ED8', pointerEvents: 'none' }}>{lit}L</span>
    </div>
  );
};

const AdminSell = () => {
  const { user } = useAuth();
  const [customers, setCustomers] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  // Form states
  const [selectedCustomer, setSelectedCustomer] = useState('');
  const [selectedProduct, setSelectedProduct] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [emptyBottlesReturned, setEmptyBottlesReturned] = useState(0);
  const [notes, setNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('cash'); // 'cash' | 'pay_later'
  const [customerSearch, setCustomerSearch] = useState('');
  const [customPrice, setCustomPrice] = useState('');

  const fetchDropdownData = useCallback(async () => {
    setLoading(true);
    try {
      const [{ data: customersData }, { data: productsData }] = await Promise.all([
        supabase.from('profiles').select('id, full_name, phone').eq('role', 'customer').order('full_name'),
        supabase.from('products').select('*').eq('is_active', true).order('name')
      ]);
      setCustomers(customersData || []);
      setProducts(productsData || []);
      if (productsData && productsData.length > 0) {
        setSelectedProduct(productsData[0].id);
      }
    } catch (err) {
      toast.error('Failed to load customers or products.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDropdownData();
  }, [fetchDropdownData]);

  const productMap = React.useMemo(() => {
    const map = new Map();
    products.forEach(p => map.set(p.id, p));
    return map;
  }, [products]);

  const currentProduct = productMap.get(selectedProduct);
  
  useEffect(() => {
    if (currentProduct) {
      setCustomPrice(currentProduct.price);
    }
  }, [selectedProduct, products, currentProduct]);

  const priceSnapshot = customPrice !== '' ? parseFloat(customPrice) : (currentProduct ? currentProduct.price : 0);
  const totalPrice = priceSnapshot * quantity;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedCustomer) {
      toast.error('Please select a customer.');
      return;
    }
    if (!selectedProduct) {
      toast.error('Please select a product.');
      return;
    }
    if (quantity <= 0) {
      toast.error('Quantity must be greater than zero.');
      return;
    }

    setSubmitting(true);
    try {
      const isPaid = paymentMethod === 'cash';

      // 1. Insert order
      const { data: orderData, error: orderError } = await supabase
        .from('orders')
        .insert({
          customer_id: selectedCustomer,
          product_id: selectedProduct,
          quantity: parseInt(quantity, 10),
          unit_price: parseFloat(priceSnapshot),
          total_price: parseFloat(totalPrice),
          empty_bottles_returned: parseInt(emptyBottlesReturned || 0, 10),
          payment_status: isPaid ? 'paid' : 'pending',
          processed_by: user.id,
          notes: notes.trim() || null
        })
        .select()
        .single();

      if (orderError) throw orderError;

      // 2. Insert matching payments row ONLY if paymentMethod is 'cash'
      if (isPaid) {
        const { error: paymentError } = await supabase
          .from('payments')
          .insert({
            customer_id: selectedCustomer,
            order_id: orderData.id,
            amount: parseFloat(totalPrice),
            method: 'cash_in_shop',
            status: 'completed',
            recorded_by: user.id,
            paid_at: new Date().toISOString()
          });

        if (paymentError) throw paymentError;

        // REVERSE-SYNC: Check if all orders for this customer this month are
        // now paid, and if so, auto-mark the monthly report as paid.
        const now = new Date();
        const yr = now.getFullYear();
        const mo = now.getMonth() + 1;
        const startDate = new Date(Date.UTC(yr, mo - 1, 1));
        const endDate   = new Date(Date.UTC(yr, mo, 1));

        const { data: monthOrders } = await supabase
          .from('orders')
          .select('id, payment_status')
          .eq('customer_id', selectedCustomer)
          .gte('created_at', startDate.toISOString())
          .lt('created_at', endDate.toISOString());

        // New order just inserted is 'paid'; treat it as paid when evaluating
        const allPaid = monthOrders && monthOrders.length > 0 &&
          monthOrders.every(o => o.id === orderData.id || o.payment_status === 'paid');

        if (allPaid) {
          await supabase
            .from('monthly_reports')
            .update({ payment_status: 'paid' })
            .eq('customer_id', selectedCustomer)
            .eq('month', mo)
            .eq('year', yr)
            .eq('payment_status', 'unpaid');
        }

        toast.success('Sale successfully recorded and paid in cash!');
      } else {
        toast.success('Sale successfully recorded as pay-later (added to outstanding invoice)!');
      }
      
      // Reset some fields
      setQuantity(1);
      setEmptyBottlesReturned(0);
      setNotes('');
    } catch (err) {
      toast.error(err.message || 'Failed to record sale.');
      console.error(err);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <style>{`
        .sell-page { animation: fadeIn 0.3s ease; max-width: 650px; }
        @keyframes fadeIn { from { opacity:0; transform:translateY(8px); } to { opacity:1; transform:translateY(0); } }
        
        .sell-card { background: var(--bg-card); border-radius: 18px; border: 1px solid var(--border); padding: 28px; box-shadow: 0 2px 8px rgba(0,0,0,0.04); }
        .sell-card-title { font-size: 16px; font-weight: 800; color: var(--text-primary); margin-bottom: 24px; display: flex; align-items: center; gap: 10px; }
        .sell-card-title i { font-size: 20px; color: #3F8CFF; }
        
        .form-group { margin-bottom: 18px; }
        .form-label { font-size: 11px; font-weight: 700; color: var(--text-secondary); text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 7px; display: flex; align-items: center; gap: 6px; }
        .form-input { width: 100%; padding: 14px 16px; border: 1.5px solid var(--border); border-radius: 12px; font-size: 14px; font-weight: 600; color: var(--text-primary); font-family: inherit; background: var(--bg-hover); outline: none; transition: all 0.2s ease; }
        .form-input:focus { border-color: #3F8CFF; background: var(--bg-card); box-shadow: 0 0 0 3px rgba(63,140,255,0.1); }
        
        .form-row2 { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
        
        .summary-box { background: var(--bg-hover); border-radius: 14px; padding: 18px; border: 1px solid var(--border); margin-bottom: 22px; }
        .summary-row { display: flex; justify-content: space-between; align-items: center; padding: 8px 0; border-bottom: 1px solid var(--border); }
        .summary-row:last-child { border-bottom: none; }
        .summary-key { font-size: 12px; font-weight: 600; color: var(--text-secondary); }
        .summary-val { font-size: 13px; font-weight: 700; color: var(--text-primary); }
        .summary-total { font-size: 18px; font-weight: 800; color: #3F8CFF; }

        .submit-btn { width: 100%; padding: 14px; background: linear-gradient(135deg, #3F8CFF 0%, #1A73E8 100%); color: white; border: none; border-radius: 12px; font-size: 15px; font-weight: 700; cursor: pointer; font-family: inherit; transition: all 0.2s ease; box-shadow: 0 4px 14px rgba(63,140,255,0.3); display: flex; align-items: center; justify-content: center; gap: 8px; }
        .submit-btn:hover:not(:disabled) { transform: translateY(-1px); box-shadow: 0 6px 20px rgba(63,140,255,0.4); }
        .submit-btn:disabled { opacity: 0.7; cursor: not-allowed; }
        .spinner { width: 16px; height: 16px; border: 2px solid rgba(255,255,255,0.35); border-top-color: white; border-radius: 50%; animation: spin 0.7s linear infinite; display: inline-block; }
        @keyframes spin { to { transform: rotate(360deg); } }

        /* Bottle Cards */
        .bottle-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(120px, 1fr)); gap: 10px; margin-top: 6px; }
        .bottle-card { border: 2px solid var(--border); border-radius: 14px; padding: 14px 10px 12px; background: var(--bg-section); cursor: pointer; text-align: center; transition: all 0.2s ease; display: flex; flex-direction: column; align-items: center; gap: 6px; }
        .bottle-card:hover { border-color: #93C5FD; background: #EBF3FF; transform: translateY(-2px); box-shadow: 0 4px 12px rgba(63,140,255,0.12); }
        .bottle-card.selected { border-color: #3F8CFF; background: linear-gradient(135deg, #EBF3FF, #DBEAFE); box-shadow: 0 4px 16px rgba(63,140,255,0.2); transform: translateY(-2px); }
        .bottle-card-name { font-size: 12px; font-weight: 700; color: var(--text-primary); line-height: 1.2; }
        .bottle-card-size { font-size: 11px; color: var(--text-secondary); font-weight: 600; }
        .bottle-card-price { font-size: 13px; font-weight: 800; color: #3F8CFF; }
        .bottle-card-stock { font-size: 10px; font-weight: 700; padding: 2px 7px; border-radius: 99px; }
        .bottle-card-stock.ok { background: #EDFAF4; color: #10B981; }
        .bottle-card-stock.low { background: #FEF3C7; color: #D97706; }
        .bottle-card-stock.out { background: #FFEFEF; color: #FF5A5F; }

        /* Price override */
        .price-override-row { display: flex; align-items: center; gap: 8px; }
        .price-override-row input { flex: 1; }
        .price-reset-btn { padding: 10px 14px; border: 1.5px solid var(--border); background: var(--bg-hover); border-radius: 10px; font-size: 12px; font-weight: 700; color: var(--text-secondary); cursor: pointer; white-space: nowrap; transition: all 0.2s; font-family: inherit; }
        .price-reset-btn:hover { background: #EBF3FF; color: #3F8CFF; border-color: #93C5FD; }
      `}</style>

      <div className="sell-page">
        <div className="sell-card">
          <div className="sell-card-title">
            <i className="bx bx-store-alt" /> Record In-Shop Sale (Cash)
          </div>

          {loading ? (
            <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--text-secondary)' }}>
              <div className="spinner" style={{ borderTopColor: '#3F8CFF' }} />
              <p style={{ marginTop: 10, fontSize: 13, fontWeight: 600 }}>Loading customers and products...</p>
            </div>
          ) : (
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <div className="form-label"><i className="bx bx-user" /> Customer</div>
                <input
                  type="text"
                  className="form-input"
                  placeholder="Search customer name or phone..."
                  value={customerSearch}
                  onChange={e => setCustomerSearch(e.target.value)}
                  style={{ marginBottom: '8px', fontSize: '13px' }}
                />
                <select 
                  className="form-input" 
                  value={selectedCustomer} 
                  onChange={e => setSelectedCustomer(e.target.value)}
                  required
                >
                  <option value="">Select Customer ({customers.filter(c => 
                    c.full_name.toLowerCase().includes(customerSearch.toLowerCase()) || 
                    (c.phone && c.phone.includes(customerSearch))
                  ).length} matches)</option>
                  {customers
                    .filter(c => 
                      c.full_name.toLowerCase().includes(customerSearch.toLowerCase()) || 
                      (c.phone && c.phone.includes(customerSearch))
                    )
                    .map(c => (
                      <option key={c.id} value={c.id}>
                        {c.full_name} ({c.phone || 'No phone'})
                      </option>
                    ))
                  }
                </select>
              </div>

              <div className="form-group">
                <div className="form-label"><i className="bx bx-package" /> Select Product</div>
                <div className="bottle-grid">
                  {products.map(p => {
                    const lit = parseFloat(p.size_litres || 0);
                    const isSelected = selectedProduct === p.id;
                    const stockClass = p.stock_quantity === 0 ? 'out' : p.stock_quantity < 10 ? 'low' : 'ok';
                    return (
                      <div
                        key={p.id}
                        className={`bottle-card${isSelected ? ' selected' : ''}`}
                        onClick={() => setSelectedProduct(p.id)}
                      >
                        {/* SVG Bottle visual scaled by size */}
                        <div style={{ position: 'relative', display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}>
                          <svg
                            width={lit >= 15 ? 34 : lit >= 5 ? 26 : 20}
                            height={lit >= 15 ? 48 : lit >= 5 ? 38 : 30}
                            viewBox="0 0 24 34"
                            fill="none"
                            xmlns="http://www.w3.org/2000/svg"
                          >
                            <rect x="9" y="1" width="6" height="3" rx="1" fill={isSelected ? '#1D4ED8' : '#94A3B8'} />
                            <rect x="10" y="4" width="4" height="2" fill={isSelected ? '#60A5FA' : 'var(--text-muted)'} />
                            <path d="M 5 11 L 3 11 L 3 19 L 5 19 Z" fill={isSelected ? '#93C5FD' : 'var(--text-muted)'} opacity="0.8" />
                            <rect x="5" y="6" width="14" height="27" rx="4" fill={isSelected ? '#3F8CFF' : '#94A3B8'} />
                            <rect x="7" y="9" width="10" height="21" rx="2" fill={isSelected ? '#60A5FA' : 'var(--text-muted)'} />
                            <path d="M 8 13 C 11 13, 13 14, 16 14" stroke={isSelected ? '#BFDBFE' : '#E2E8F0'} strokeWidth="1.5" strokeLinecap="round" />
                            <path d="M 8 20 C 11 13, 13 21, 16 21" stroke={isSelected ? '#BFDBFE' : '#E2E8F0'} strokeWidth="1.5" strokeLinecap="round" />
                          </svg>
                          <span style={{ position:'absolute', bottom:'7px', left:'50%', transform:'translateX(-50%)', fontSize:'7px', fontWeight:'900', color: isSelected ? 'var(--bg-card)' : '#475569', letterSpacing:'-0.3px' }}>{lit}L</span>
                        </div>
                        <div className="bottle-card-name">{p.name}</div>
                        <div className="bottle-card-price">{fmtLKR(p.price)}</div>
                        <span className={`bottle-card-stock ${stockClass}`}>
                          {p.stock_quantity === 0 ? 'Out of stock' : `${p.stock_quantity} left`}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="form-row2">
                <div className="form-group">
                  <div className="form-label"><i className="bx bx-cart" /> Quantity</div>
                  <input 
                    type="number" 
                    className="form-input" 
                    min="1" 
                    value={quantity} 
                    onChange={e => setQuantity(Math.max(1, parseInt(e.target.value, 10) || 1))} 
                    required 
                  />
                </div>
                <div className="form-group">
                  <div className="form-label"><i className="bx bx-redo" /> Empty Bottles Returned</div>
                  <input 
                    type="number" 
                    className="form-input" 
                    min="0" 
                    value={emptyBottlesReturned} 
                    onChange={e => setEmptyBottlesReturned(Math.max(0, parseInt(e.target.value, 10) || 0))} 
                  />
                </div>
              </div>

              {/* Editable unit price override */}
              <div className="form-group">
                <div className="form-label">
                  <i className="bx bx-dollar" /> Unit Price (LKR)
                  {currentProduct && parseFloat(customPrice) !== parseFloat(currentProduct.price) && (
                    <span style={{ marginLeft: 8, fontSize: 11, color: '#F59E0B', fontWeight: 700, background: '#FEF3C7', padding: '2px 8px', borderRadius: 99 }}>Custom</span>
                  )}
                </div>
                <div className="price-override-row">
                  <input
                    type="number"
                    className="form-input"
                    min="0"
                    step="0.01"
                    value={customPrice}
                    onChange={e => setCustomPrice(e.target.value)}
                    placeholder="Enter custom price..."
                  />
                  {currentProduct && (
                    <button
                      type="button"
                      className="price-reset-btn"
                      onClick={() => setCustomPrice(currentProduct.price)}
                      title={`Reset to standard price: ${fmtLKR(currentProduct.price)}`}
                    >
                      <i className="bx bx-reset" /> Reset
                    </button>
                  )}
                </div>
                {currentProduct && (
                  <div style={{ fontSize: 11, color: 'var(--text-secondary)', marginTop: 5, fontWeight: 600 }}>
                    Standard price: {fmtLKR(currentProduct.price)} &nbsp;·&nbsp; Editing allows one-time discount or surcharge
                  </div>
                )}
              </div>

              <div className="form-group">
                <div className="form-label"><i className="bx bx-credit-card" /> Payment Option</div>
                <div style={{ display: 'flex', gap: '16px', marginTop: '4px' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '14px', fontWeight: 600 }}>
                    <input 
                      type="radio" 
                      name="paymentMethod" 
                      value="cash" 
                      checked={paymentMethod === 'cash'} 
                      onChange={() => setPaymentMethod('cash')} 
                      style={{ width: '16px', height: '16px', accentColor: '#3F8CFF' }}
                    />
                    Pay Cash Now (Receive cash in-shop)
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '14px', fontWeight: 600 }}>
                    <input 
                      type="radio" 
                      name="paymentMethod" 
                      value="pay_later" 
                      checked={paymentMethod === 'pay_later'} 
                      onChange={() => setPaymentMethod('pay_later')} 
                      style={{ width: '16px', height: '16px', accentColor: '#3F8CFF' }}
                    />
                    Pay Later (Add to outstanding monthly invoice)
                  </label>
                </div>
              </div>

              <div className="form-group">
                <div className="form-label"><i className="bx bx-note" /> Notes / Comments</div>
                <input 
                  type="text" 
                  className="form-input" 
                  placeholder="Optional notes about delivery or discount" 
                  value={notes} 
                  onChange={e => setNotes(e.target.value)} 
                />
              </div>

              <div className="summary-box">
                {/* Selected product visual */}
                {currentProduct && (
                  <div style={{ display:'flex', alignItems:'center', gap:12, marginBottom:12, paddingBottom:12, borderBottom:'1px solid var(--border)' }}>
                    <div style={{ background: '#EBF3FF', borderRadius: 12, padding: '8px 10px', display:'flex', alignItems:'center', justifyContent:'center' }}>
                      <svg width={parseFloat(currentProduct.size_litres) >= 15 ? 28 : parseFloat(currentProduct.size_litres) >= 5 ? 22 : 18}
                           height={parseFloat(currentProduct.size_litres) >= 15 ? 38 : parseFloat(currentProduct.size_litres) >= 5 ? 30 : 24}
                           viewBox="0 0 24 34" fill="none">
                        <rect x="9" y="1" width="6" height="3" rx="1" fill="#1D4ED8"/>
                        <rect x="10" y="4" width="4" height="2" fill="#60A5FA"/>
                        <path d="M 5 11 L 3 11 L 3 19 L 5 19 Z" fill="#93C5FD" opacity="0.8"/>
                        <rect x="5" y="6" width="14" height="27" rx="4" fill="#3F8CFF"/>
                        <rect x="7" y="9" width="10" height="21" rx="2" fill="#60A5FA"/>
                        <path d="M 8 13 C 11 13, 13 14, 16 14" stroke="#BFDBFE" strokeWidth="1.5" strokeLinecap="round"/>
                      </svg>
                    </div>
                    <div>
                      <div style={{ fontWeight:800, fontSize:14, color:'var(--text-primary)' }}>{currentProduct.name}</div>
                      <div style={{ fontSize:12, color:'var(--text-secondary)', fontWeight:600, marginTop:2 }}>{currentProduct.size_litres}L bottle · {currentProduct.stock_quantity} in stock</div>
                    </div>
                  </div>
                )}
                <div className="summary-row">
                  <span className="summary-key">Unit Price</span>
                  <span className="summary-val" style={{ color: currentProduct && parseFloat(customPrice) !== parseFloat(currentProduct.price) ? '#F59E0B' : 'var(--text-primary)' }}>
                    {fmtLKR(priceSnapshot)}
                    {currentProduct && parseFloat(customPrice) !== parseFloat(currentProduct.price) && ' ✏️'}
                  </span>
                </div>
                <div className="summary-row">
                  <span className="summary-key">Quantity</span>
                  <span className="summary-val">{quantity}</span>
                </div>
                <div className="summary-row">
                  <span className="summary-key">Empty Bottles Returned</span>
                  <span className="summary-val">{emptyBottlesReturned}</span>
                </div>
                <div className="summary-row" style={{ paddingTop: 12, marginTop: 4, borderTop: '1px dashed var(--border)' }}>
                  <span className="summary-key" style={{ fontWeight: 800, color: 'var(--text-primary)' }}>
                    {paymentMethod === 'cash' ? 'Total Amount Paid (Cash)' : 'Total Amount to Bill (Pay Later)'}
                  </span>
                  <span className="summary-val summary-total">{fmtLKR(totalPrice)}</span>
                </div>
              </div>

              <button type="submit" className="submit-btn" disabled={submitting}>
                {submitting ? (
                  <><span className="spinner" /> Recording sale...</>
                ) : paymentMethod === 'cash' ? (
                  <><i className="bx bx-check" /> Record & Receive Payment</>
                ) : (
                  <><i className="bx bx-time" /> Record as Pay Later</>
                )}
              </button>
            </form>
          )}
        </div>
      </div>
    </>
  );
};

export default AdminSell;
