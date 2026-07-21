import React, { useState, useEffect, useCallback } from 'react';
import { supabase } from '../../lib/supabaseClient';
import toast from 'react-hot-toast';

// eslint-disable-next-line no-unused-vars
const fmtLKR = (v) => `LKR ${parseFloat(v || 0).toLocaleString('en-LK', { minimumFractionDigits: 2 })}`;

const EMPTY_FORM = { name: '', size_litres: '', price: '', stock_quantity: '', is_active: true };

const AdminProducts = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editProduct, setEditProduct] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [searchQ, setSearchQ] = useState('');

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('products')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      setProducts(data || []);
    } catch (err) {
      toast.error('Failed to load products.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchProducts(); }, [fetchProducts]);

  const openAdd = () => { setForm(EMPTY_FORM); setEditProduct(null); setShowModal(true); };
  const openEdit = (p) => { setForm({ name: p.name, size_litres: p.size_litres, price: p.price, stock_quantity: p.stock_quantity, is_active: p.is_active }); setEditProduct(p); setShowModal(true); };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) { toast.error('Product name is required.'); return; }
    if (!form.size_litres || isNaN(form.size_litres) || +form.size_litres <= 0) { toast.error('Valid size is required.'); return; }
    if (!form.price || isNaN(form.price) || +form.price <= 0) { toast.error('Valid price is required.'); return; }
    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        size_litres: parseFloat(form.size_litres),
        price: parseFloat(form.price),
        stock_quantity: parseInt(form.stock_quantity || 0, 10),
        is_active: form.is_active,
        updated_at: new Date().toISOString(),
      };

      if (editProduct) {
        const { error } = await supabase.from('products').update(payload).eq('id', editProduct.id);
        if (error) throw error;
        toast.success('Product updated!');
      } else {
        const { error } = await supabase.from('products').insert(payload);
        if (error) throw error;
        toast.success('Product added!');
      }
      setShowModal(false);
      fetchProducts();
    } catch (err) {
      toast.error(err.message || 'Failed to save product.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      const { error } = await supabase.from('products').delete().eq('id', id);
      if (error) throw error;
      toast.success('Product deleted.');
      setDeleteConfirm(null);
      fetchProducts();
    } catch (err) {
      toast.error(err.message || 'Cannot delete product (may be referenced by orders).');
    }
  };

  const toggleActive = async (p) => {
    try {
      const { error } = await supabase.from('products').update({ is_active: !p.is_active, updated_at: new Date().toISOString() }).eq('id', p.id);
      if (error) throw error;
      toast.success(p.is_active ? 'Product deactivated.' : 'Product activated.');
      fetchProducts();
    } catch (err) {
      toast.error('Failed to update product.');
    }
  };

  const filtered = products.filter(p => p.name.toLowerCase().includes(searchQ.toLowerCase()));

  return (
    <>
      <style>{`
        .products-page { animation: fadeIn 0.3s ease; }
        @keyframes fadeIn { from { opacity:0; transform:translateY(8px); } to { opacity:1; transform:translateY(0); } }
        .page-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 24px; }
        .page-header h1 { font-size: 24px; font-weight: 800; color: var(--text-primary); letter-spacing: -0.6px; }
        .page-header p { font-size: 13px; color: var(--text-secondary); margin-top: 3px; font-weight: 500; }
        .add-btn { padding: 12px 22px; background: #3F8CFF; color: white; border: none; border-radius: 12px; font-size: 14px; font-weight: 700; cursor: pointer; font-family: inherit; transition: all 0.2s; box-shadow: 0 4px 14px rgba(63,140,255,0.3); display: flex; align-items: center; gap: 8px; }
        .add-btn:hover { background: #1A73E8; transform: translateY(-1px); box-shadow: 0 6px 20px rgba(63,140,255,0.4); }

        .toolbar { display: flex; align-items: center; gap: 12px; margin-bottom: 18px; }
        .search-box { display: flex; align-items: center; gap: 10px; border: 1.5px solid var(--border); border-radius: 12px; padding: 0 14px; height: 44px; background: var(--bg-card); flex: 1; max-width: 360px; transition: all 0.2s; }
        .search-box:focus-within { border-color: #3F8CFF; box-shadow: 0 0 0 3px rgba(63,140,255,0.1); }
        .search-box i { color: var(--text-secondary); font-size: 18px; }
        .search-box input { border: none; outline: none; font-size: 14px; font-weight: 600; color: var(--text-primary); font-family: inherit; background: transparent; }
        .search-box input::placeholder { color: var(--text-muted); font-weight: 500; }

        .products-table-wrap { background: var(--bg-card); border-radius: 18px; border: 1px solid var(--border); overflow: hidden; box-shadow: 0 2px 8px rgba(0,0,0,0.04); }
        table { width: 100%; border-collapse: collapse; }
        thead tr { background: var(--bg-hover); border-bottom: 1.5px solid var(--border); }
        th { padding: 13px 18px; text-align: left; font-size: 11px; font-weight: 700; color: var(--text-secondary); text-transform: uppercase; letter-spacing: 0.5px; }
        td { padding: 14px 18px; font-size: 14px; color: var(--text-primary); border-bottom: 1px solid var(--border); vertical-align: middle; }
        tr:last-child td { border-bottom: none; }
        tbody tr:hover { background: var(--bg-hover); }
        .prod-name { font-weight: 700; }
        .prod-size { color: var(--text-secondary); font-size: 12px; font-weight: 600; }
        .stock-badge { padding: 4px 10px; border-radius: 99px; font-size: 11px; font-weight: 700; }
        .stock-high { background: #EDFAF4; color: #10B981; }
        .stock-low { background: #FEF3C7; color: #D97706; }
        .stock-zero { background: #FFEFEF; color: #FF5A5F; }
        .status-toggle { display: flex; align-items: center; gap: 8px; }
        .toggle { width: 38px; height: 22px; border-radius: 99px; background: var(--border); cursor: pointer; transition: background 0.2s; position: relative; border: none; }
        .toggle.on { background: #10B981; }
        .toggle::after { content: ''; width: 16px; height: 16px; background: white; border-radius: 50%; position: absolute; top: 3px; left: 3px; transition: left 0.2s; box-shadow: 0 1px 4px rgba(0,0,0,0.15); }
        .toggle.on::after { left: 19px; }
        .toggle-label { font-size: 12px; font-weight: 700; }
        .action-btns { display: flex; gap: 8px; }
        .icon-btn { width: 34px; height: 34px; border-radius: 9px; border: 1.5px solid var(--border); background: var(--bg-hover); display: flex; align-items: center; justify-content: center; cursor: pointer; font-size: 16px; transition: all 0.2s; }
        .icon-btn.edit:hover { background: #EBF3FF; color: #3F8CFF; border-color: #BFDBFE; }
        .icon-btn.del:hover { background: #FFEFEF; color: #FF5A5F; border-color: #FFD1D2; }

        /* Modal */
        .modal-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.4); backdrop-filter: blur(4px); z-index: 200; display: flex; align-items: center; justify-content: center; padding: 20px; }
        .modal-box { background: var(--bg-card); border-radius: 20px; width: 100%; max-width: 480px; box-shadow: 0 25px 60px rgba(0,0,0,0.2); animation: slideUp 0.3s ease; overflow: hidden; }
        @keyframes slideUp { from { opacity:0; transform:translateY(20px); } to { opacity:1; transform:translateY(0); } }
        .modal-header { padding: 22px 26px 18px; border-bottom: 1px solid var(--border); display: flex; align-items: center; justify-content: space-between; }
        .modal-title { font-size: 17px; font-weight: 800; color: var(--text-primary); }
        .modal-close { width: 32px; height: 32px; border-radius: 50%; border: 1.5px solid var(--border); background: var(--bg-hover); display: flex; align-items: center; justify-content: center; cursor: pointer; color: var(--text-secondary); font-size: 16px; transition: all 0.2s; }
        .modal-close:hover { background: #FFEFEF; color: #FF5A5F; }
        .modal-body { padding: 22px 26px; }
        .mfield { margin-bottom: 16px; }
        .mfield label { font-size: 11px; font-weight: 700; color: var(--text-secondary); text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 7px; display: block; }
        .mfield input { width: 100%; padding: 13px 14px; border: 1.5px solid var(--border); border-radius: 11px; font-size: 14px; font-weight: 600; color: var(--text-primary); font-family: inherit; background: var(--bg-hover); outline: none; transition: all 0.2s; }
        .mfield input:focus { border-color: #3F8CFF; background: var(--bg-card); box-shadow: 0 0 0 3px rgba(63,140,255,0.1); }
        .mrow2 { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
        .m-toggle-row { display: flex; align-items: center; gap: 12px; padding: 14px; background: var(--bg-hover); border-radius: 11px; border: 1.5px solid var(--border); }
        .m-toggle-label { font-size: 14px; font-weight: 700; color: var(--text-primary); flex: 1; }
        .modal-footer { padding: 0 26px 22px; display: flex; gap: 10px; }
        .cancel-btn { flex: 1; padding: 13px; background: var(--bg-hover); border: 1.5px solid var(--border); color: var(--text-secondary); border-radius: 12px; font-size: 14px; font-weight: 700; cursor: pointer; font-family: inherit; transition: all 0.2s; }
        .cancel-btn:hover { background: var(--border); }
        .save-btn { flex: 2; padding: 13px; background: #3F8CFF; color: white; border: none; border-radius: 12px; font-size: 14px; font-weight: 700; cursor: pointer; font-family: inherit; transition: all 0.2s; box-shadow: 0 4px 14px rgba(63,140,255,0.3); display: flex; align-items: center; justify-content: center; gap: 8px; }
        .save-btn:hover:not(:disabled) { background: #1A73E8; }
        .save-btn:disabled { opacity: 0.7; cursor: not-allowed; }
        .spinner { width: 15px; height: 15px; border: 2px solid rgba(255,255,255,0.3); border-top-color: white; border-radius: 50%; animation: spin 0.6s linear infinite; display: inline-block; }
        @keyframes spin { to { transform: rotate(360deg); } }

        .empty-state { padding: 48px; text-align: center; }
        .skeleton { background: linear-gradient(90deg, #F0F0F0 25%, #E8E8E8 50%, #F0F0F0 75%); background-size: 200% 100%; animation: shimmer 1.5s infinite; border-radius: 4px; }
        @keyframes shimmer { from { background-position: 200% 0; } to { background-position: -200% 0; } }

        /* Delete confirm */
        .del-confirm { position: fixed; inset: 0; background: rgba(0,0,0,0.45); backdrop-filter: blur(4px); z-index: 300; display: flex; align-items: center; justify-content: center; padding: 20px; }
        .del-confirm-box { background: var(--bg-card); border-radius: 18px; padding: 28px; max-width: 360px; width: 100%; text-align: center; box-shadow: 0 25px 60px rgba(0,0,0,0.2); animation: slideUp 0.3s ease; }
        .del-icon { width: 56px; height: 56px; background: #FFEFEF; border-radius: 50%; display: flex; align-items: center; justify-content: center; margin: 0 auto 16px; }
        .del-icon i { font-size: 28px; color: #FF5A5F; }
        .del-title { font-size: 18px; font-weight: 800; color: var(--text-primary); margin-bottom: 8px; }
        .del-sub { font-size: 13px; color: var(--text-secondary); font-weight: 500; line-height: 1.5; }
        .del-actions { display: flex; gap: 10px; margin-top: 22px; }
        .del-cancel { flex: 1; padding: 12px; background: var(--bg-hover); border: 1.5px solid var(--border); color: var(--text-secondary); border-radius: 11px; font-size: 14px; font-weight: 700; cursor: pointer; font-family: inherit; }
        .del-confirm-btn { flex: 1; padding: 12px; background: #FF5A5F; color: white; border: none; border-radius: 11px; font-size: 14px; font-weight: 700; cursor: pointer; font-family: inherit; transition: all 0.2s; }
        .del-confirm-btn:hover { background: #E84040; }

        /* Product Cards Grid */
        .prod-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 16px; }
        .prod-card { background: var(--bg-card); border-radius: 18px; border: 1.5px solid var(--border); padding: 20px 18px 16px; box-shadow: 0 2px 8px rgba(0,0,0,0.04); transition: all 0.2s ease; display: flex; flex-direction: column; gap: 0; position: relative; overflow: hidden; }
        .prod-card:hover { box-shadow: 0 8px 24px rgba(0,0,0,0.08); transform: translateY(-2px); border-color: #BFDBFE; }
        .prod-card.inactive { opacity: 0.6; }
        .prod-card-header { display: flex; align-items: flex-start; justify-content: space-between; margin-bottom: 12px; }
        .prod-card-visual { display: flex; align-items: flex-end; justify-content: center; min-height: 56px; position: relative; }
        .prod-card-badge { position: absolute; top: -4px; right: -4px; }
        .prod-card-body { flex: 1; }
        .prod-card-name { font-size: 14px; font-weight: 800; color: var(--text-primary); line-height: 1.3; margin-bottom: 2px; }
        .prod-card-size-tag { display: inline-block; font-size: 11px; font-weight: 700; color: #3F8CFF; background: #EBF3FF; border-radius: 99px; padding: 2px 9px; margin-bottom: 8px; }
        .prod-card-price { font-size: 20px; font-weight: 900; color: var(--text-primary); letter-spacing: -0.5px; }
        .prod-card-price span { font-size: 12px; font-weight: 600; color: var(--text-secondary); }
        .prod-card-divider { height: 1px; background: var(--border); margin: 12px 0; }
        .prod-card-footer { display: flex; align-items: center; justify-content: space-between; }
        .prod-card-actions { display: flex; gap: 6px; }
        .prod-card-stock { font-size: 11px; font-weight: 700; padding: 3px 9px; border-radius: 99px; }
        .stock-high { background: #EDFAF4; color: #10B981; }
        .stock-low { background: #FEF3C7; color: #D97706; }
        .stock-zero { background: #FFEFEF; color: #FF5A5F; }

        /* Bottle preview in modal */
        .modal-bottle-preview { display: flex; justify-content: center; align-items: flex-end; height: 60px; margin-bottom: 4px; }

        /* Bottle Size Picker Panel */
        .size-picker-panel { background: linear-gradient(135deg, #EBF3FF 0%, #F0F7FF 100%); border-radius: 16px; border: 1.5px solid #BFDBFE; padding: 16px; margin-bottom: 16px; }
        .size-picker-title { font-size: 11px; font-weight: 700; color: #3F8CFF; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 12px; display: flex; align-items: center; gap: 6px; }
        .size-picker-grid { display: flex; gap: 10px; flex-wrap: wrap; justify-content: center; }
        .size-preset-card { display: flex; flex-direction: column; align-items: center; gap: 6px; cursor: pointer; border: 2px solid transparent; border-radius: 14px; padding: 12px 10px 8px; background: white; transition: all 0.2s ease; min-width: 70px; box-shadow: 0 2px 6px rgba(0,0,0,0.06); }
        .size-preset-card:hover { border-color: #93C5FD; transform: translateY(-3px); box-shadow: 0 6px 16px rgba(63,140,255,0.15); }
        .size-preset-card.active { border-color: #3F8CFF; background: linear-gradient(135deg, #EBF3FF, #DBEAFE); box-shadow: 0 6px 18px rgba(63,140,255,0.25); transform: translateY(-3px); }
        .size-preset-card .size-label { font-size: 13px; font-weight: 800; color: var(--text-primary); }
        .size-preset-card .size-sub { font-size: 10px; font-weight: 600; color: var(--text-secondary); }
        .size-custom-row { display: flex; align-items: center; gap: 8px; margin-top: 12px; padding-top: 12px; border-top: 1px dashed #BFDBFE; }
        .size-custom-row label { font-size: 11px; font-weight: 700; color: var(--text-secondary); white-space: nowrap; }
        .size-custom-row input { flex: 1; padding: 9px 12px; border: 1.5px solid var(--border); border-radius: 10px; font-size: 13px; font-weight: 700; color: var(--text-primary); font-family: inherit; background: white; outline: none; transition: all 0.2s; }
        .size-custom-row input:focus { border-color: #3F8CFF; box-shadow: 0 0 0 3px rgba(63,140,255,0.1); }

        /* Stock Stepper */
        .stock-stepper { display: flex; align-items: center; gap: 0; border: 1.5px solid var(--border); border-radius: 12px; overflow: hidden; background: var(--bg-hover); }
        .stepper-btn { width: 44px; height: 46px; border: none; background: transparent; font-size: 20px; font-weight: 700; color: #3F8CFF; cursor: pointer; transition: all 0.15s; display: flex; align-items: center; justify-content: center; font-family: inherit; }
        .stepper-btn:hover { background: #EBF3FF; }
        .stepper-btn:active { background: #DBEAFE; }
        .stepper-input { flex: 1; border: none; border-left: 1.5px solid var(--border); border-right: 1.5px solid var(--border); background: transparent; text-align: center; font-size: 16px; font-weight: 800; color: var(--text-primary); font-family: inherit; outline: none; padding: 0; height: 46px; }
      `}</style>

      <div className="products-page">
        <div className="page-header">
          <div>
            <h1>Products</h1>
            <p>{products.length} products total · {products.filter(p => p.is_active).length} active</p>
          </div>
          <button className="add-btn" onClick={openAdd}><i className="bx bx-plus" /> Add Product</button>
        </div>

        <div className="toolbar">
          <div className="search-box">
            <i className="bx bx-search" />
            <input placeholder="Search products..." value={searchQ} onChange={e => setSearchQ(e.target.value)} />
          </div>
        </div>

        {/* Product Card Grid */}
        {loading ? (
          <div className="prod-grid">
            {[1,2,3,4].map(i => (
              <div key={i} className="prod-card">
                <div className="skeleton" style={{ height: 56, borderRadius: 12, marginBottom: 12 }} />
                <div className="skeleton" style={{ height: 16, borderRadius: 8, marginBottom: 8 }} />
                <div className="skeleton" style={{ height: 24, borderRadius: 8, width: '60%' }} />
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="empty-state">
            <div style={{ fontSize: 48, marginBottom: 12 }}>
              <svg width="48" height="68" viewBox="0 0 24 34" fill="none">
                <rect x="9" y="1" width="6" height="3" rx="1" fill="#D1D5DB"/>
                <rect x="10" y="4" width="4" height="2" fill="#E5E7EB"/>
                <path d="M 5 11 L 3 11 L 3 19 L 5 19 Z" fill="#E5E7EB" opacity="0.8"/>
                <rect x="5" y="6" width="14" height="27" rx="4" fill="#D1D5DB"/>
                <rect x="7" y="9" width="10" height="21" rx="2" fill="#E5E7EB"/>
              </svg>
            </div>
            <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-primary)' }}>{searchQ ? 'No products match your search.' : 'No products yet.'}</div>
            <div style={{ fontSize: 13, color: 'var(--text-secondary)', fontWeight: 500, marginTop: 4 }}>{!searchQ && 'Click "Add Product" to get started.'}</div>
          </div>
        ) : (
          <div className="prod-grid">
            {filtered.map(p => {
              const lit = parseFloat(p.size_litres || 0);
              const bottleW = lit >= 15 ? 38 : lit >= 5 ? 28 : 22;
              const bottleH = lit >= 15 ? 56 : lit >= 5 ? 42 : 32;
              const stockClass = p.stock_quantity === 0 ? 'stock-zero' : p.stock_quantity < 10 ? 'stock-low' : 'stock-high';
              const fill1 = p.is_active ? '#3F8CFF' : '#94A3B8';
              const fill2 = p.is_active ? '#60A5FA' : 'var(--text-muted)';
              const fill3 = p.is_active ? '#1D4ED8' : '#64748B';
              return (
                <div key={p.id} className={`prod-card${p.is_active ? '' : ' inactive'}`}>
                  <div className="prod-card-header">
                    <div className="prod-card-visual">
                      <svg width={bottleW} height={bottleH} viewBox="0 0 24 34" fill="none">
                        <rect x="9" y="1" width="6" height="3" rx="1" fill={fill3}/>
                        <rect x="10" y="4" width="4" height="2" fill={fill2}/>
                        <path d="M 5 11 L 3 11 L 3 19 L 5 19 Z" fill={fill2} opacity="0.8"/>
                        <rect x="5" y="6" width="14" height="27" rx="4" fill={fill1}/>
                        <rect x="7" y="9" width="10" height="21" rx="2" fill={fill2}/>
                        <path d="M 8 13 C 11 13, 13 14, 16 14" stroke="white" strokeWidth="1.5" strokeLinecap="round" opacity="0.4"/>
                        <path d="M 8 20 C 11 20, 13 21, 16 21" stroke="white" strokeWidth="1.5" strokeLinecap="round" opacity="0.4"/>
                        <text x="12" y="26" textAnchor="middle" fontSize="5" fontWeight="900" fill="white">{lit}L</text>
                      </svg>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 4 }}>
                      <span className={`prod-card-stock ${stockClass}`}>{p.stock_quantity} units</span>
                      <span style={{ fontSize: 10, fontWeight: 700, color: p.is_active ? '#10B981' : 'var(--text-secondary)' }}>
                        {p.is_active ? '● Active' : '○ Inactive'}
                      </span>
                    </div>
                  </div>

                  <div className="prod-card-body">
                    <div className="prod-card-size-tag">{lit}L Bottle</div>
                    <div className="prod-card-name">{p.name}</div>
                  </div>

                  <div className="prod-card-divider" />

                  <div className="prod-card-footer">
                    <div>
                      <div className="prod-card-price">
                        LKR {parseFloat(p.price).toLocaleString('en-LK', { minimumFractionDigits: 2 })}
                      </div>
                    </div>
                    <div className="prod-card-actions">
                      <button className="icon-btn" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                        onClick={() => toggleActive(p)} title={p.is_active ? 'Deactivate' : 'Activate'}>
                        <i className={`bx ${p.is_active ? 'bx-hide' : 'bx-show'}`} style={{ color: p.is_active ? '#F59E0B' : '#10B981' }} />
                      </button>
                      <button className="icon-btn edit" onClick={() => openEdit(p)} title="Edit">
                        <i className="bx bx-edit" />
                      </button>
                      <button className="icon-btn del" onClick={() => setDeleteConfirm(p)} title="Delete">
                        <i className="bx bx-trash" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Add/Edit Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setShowModal(false)}>
          <div className="modal-box">
            <div className="modal-header">
              <div className="modal-title">{editProduct ? 'Edit Product' : 'Add New Product'}</div>
              <button className="modal-close" onClick={() => setShowModal(false)}><i className="bx bx-x" /></button>
            </div>
            <form onSubmit={handleSave}>
              <div className="modal-body">

                  {/* ── Bottle Size Picker Panel ── */}
                  <div className="size-picker-panel">
                    <div className="size-picker-title">
                      <svg width="14" height="20" viewBox="0 0 24 34" fill="none">
                        <rect x="9" y="1" width="6" height="3" rx="1" fill="#3F8CFF"/>
                        <rect x="10" y="4" width="4" height="2" fill="#60A5FA"/>
                        <rect x="5" y="6" width="14" height="27" rx="4" fill="#3F8CFF"/>
                      </svg>
                      Choose Bottle Size
                    </div>

                    <div className="size-picker-grid">
                      {[
                        { lit: 1,  price: 50,   label: '1L',   sub: 'Small',    h: 26, w: 16 },
                        { lit: 5,  price: 120,  label: '5L',   sub: 'Medium',   h: 36, w: 22 },
                        { lit: 10, price: 180,  label: '10L',  sub: 'Large',    h: 44, w: 28 },
                        { lit: 20, price: 300,  label: '20L',  sub: 'X-Large',  h: 54, w: 34 },
                        { lit: 25, price: 380,  label: '25L',  sub: 'XX-Large', h: 60, w: 38 },
                      ].map(({ lit, price, label, sub, h, w }) => {
                        const isActive = parseFloat(form.size_litres) === lit;
                        return (
                          <div
                            key={lit}
                            className={`size-preset-card${isActive ? ' active' : ''}`}
                            onClick={() => setForm(p => ({ ...p, size_litres: lit, price: price }))}
                          >
                            <svg width={w} height={h} viewBox="0 0 24 34" fill="none">
                              <rect x="9" y="1" width="6" height="3" rx="1" fill={isActive ? '#1D4ED8' : '#94A3B8'}/>
                              <rect x="10" y="4" width="4" height="2" fill={isActive ? '#60A5FA' : 'var(--text-muted)'}/>
                              <path d="M 5 11 L 3 11 L 3 19 L 5 19 Z" fill={isActive ? '#93C5FD' : 'var(--text-muted)'} opacity="0.8"/>
                              <rect x="5" y="6" width="14" height="27" rx="4" fill={isActive ? '#3F8CFF' : 'var(--text-muted)'}/>
                              <rect x="7" y="9" width="10" height="21" rx="2" fill={isActive ? '#60A5FA' : '#E2E8F0'}/>
                              <path d="M 8 13 C 11 13, 13 14, 16 14" stroke={isActive ? 'white' : '#94A3B8'} strokeWidth="1.5" strokeLinecap="round" opacity="0.5"/>
                              <path d="M 8 21 C 11 21, 13 22, 16 22" stroke={isActive ? 'white' : '#94A3B8'} strokeWidth="1.5" strokeLinecap="round" opacity="0.5"/>
                              <text x="12" y="27" textAnchor="middle" fontSize="5.5" fontWeight="900" fill={isActive ? 'white' : '#64748B'}>{label}</text>
                            </svg>
                            <div className="size-label" style={{ color: isActive ? '#1D4ED8' : 'var(--text-primary)' }}>{label}</div>
                            <div className="size-sub">{sub}</div>
                            <div style={{ fontSize: 10, fontWeight: 800, color: isActive ? '#1D4ED8' : '#10B981', marginTop: 1 }}>LKR {price}</div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Custom size input */}
                    <div className="size-custom-row">
                      <label>Custom size:</label>
                      <input
                        type="number"
                        step="0.1"
                        min="0.1"
                        placeholder="e.g. 12.5"
                        value={form.size_litres}
                        onChange={e => setForm(p => ({ ...p, size_litres: e.target.value }))}
                      />
                      <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-secondary)' }}>Litres</span>
                    </div>
                  </div>

                  {/* Product Name */}
                <div className="mfield">
                  <label>Product Name</label>
                  <input
                    placeholder={form.size_litres ? `e.g. ${form.size_litres}L Pure Water Bottle` : 'e.g. 20L Bottle'}
                    value={form.name}
                    onChange={e => setForm(p => ({...p, name: e.target.value}))}
                    required
                  />
                </div>

                {/* Price */}
                <div className="mfield">
                  <label>
                    Price (LKR)
                    {form.size_litres && [1,5,10,20,25].includes(parseFloat(form.size_litres)) && (
                      <span style={{ marginLeft: 8, fontSize: 10, fontWeight: 700, color: '#10B981', background: '#EDFAF4', padding: '2px 8px', borderRadius: 99 }}>
                        ✓ Auto-filled from preset
                      </span>
                    )}
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    placeholder="e.g. 200"
                    value={form.price}
                    onChange={e => setForm(p => ({...p, price: e.target.value}))}
                    required
                  />
                  <div style={{ fontSize: 11, color: 'var(--text-secondary)', marginTop: 5, fontWeight: 600 }}>You can override this price anytime</div>
                </div>

                {/* Stock Quantity with stepper */}
                <div className="mfield">
                  <label>Stock Quantity</label>
                  <div className="stock-stepper">
                    <button
                      type="button"
                      className="stepper-btn"
                      onClick={() => setForm(p => ({ ...p, stock_quantity: Math.max(0, parseInt(p.stock_quantity || 0, 10) - 1) }))}
                    >−</button>
                    <input
                      type="number"
                      className="stepper-input"
                      min="0"
                      value={form.stock_quantity}
                      onChange={e => setForm(p => ({...p, stock_quantity: Math.max(0, parseInt(e.target.value, 10) || 0)}))}
                    />
                    <button
                      type="button"
                      className="stepper-btn"
                      onClick={() => setForm(p => ({ ...p, stock_quantity: parseInt(p.stock_quantity || 0, 10) + 1 }))}
                    >+</button>
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--text-secondary)', marginTop: 5, fontWeight: 600 }}>Current stock units available for delivery</div>
                </div>

                <div className="mfield">
                  <div className="m-toggle-row">
                    <span className="m-toggle-label">Active (visible to customers)</span>
                    <button type="button" className={`toggle${form.is_active ? ' on' : ''}`} onClick={() => setForm(p => ({...p, is_active: !p.is_active}))} />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="cancel-btn" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="save-btn" disabled={saving}>
                  {saving ? <><span className="spinner" /> Saving...</> : <><i className="bx bx-check" /> {editProduct ? 'Save Changes' : 'Add Product'}</>}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirm */}
      {deleteConfirm && (
        <div className="del-confirm" onClick={e => e.target === e.currentTarget && setDeleteConfirm(null)}>
          <div className="del-confirm-box">
            <div className="del-icon"><i className="bx bx-trash" /></div>
            <div className="del-title">Delete Product?</div>
            <div className="del-sub">Are you sure you want to delete <strong>{deleteConfirm.name}</strong>? This action cannot be undone.</div>
            <div className="del-actions">
              <button className="del-cancel" onClick={() => setDeleteConfirm(null)}>Cancel</button>
              <button className="del-confirm-btn" onClick={() => handleDelete(deleteConfirm.id)}>Delete</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default AdminProducts;
