import React, { useState, useEffect, useCallback } from 'react';
import { supabase } from '../../lib/supabaseClient';
import { useAuth } from '../../context/AuthContext';
import { emailAPI } from '../../lib/emailAPI';
import toast from 'react-hot-toast';

const AdminBroadcast = () => {
  const { user } = useAuth();
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedIds, setSelectedIds] = useState(new Set());
  
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);

  const fetchCustomers = useCallback(async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('role', 'customer')
        .order('full_name', { ascending: true });

      if (error) throw error;
      setCustomers(data || []);
    } catch (err) {
      toast.error('Failed to load customers.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCustomers();
  }, [fetchCustomers]);

  const handleSelectAll = (e) => {
    if (e.target.checked) {
      setSelectedIds(new Set(customers.map(c => c.id)));
    } else {
      setSelectedIds(new Set());
    }
  };

  const handleSelectOne = (id) => {
    const newSet = new Set(selectedIds);
    if (newSet.has(id)) {
      newSet.delete(id);
    } else {
      newSet.add(id);
    }
    setSelectedIds(newSet);
  };

  const handleSend = async () => {
    if (selectedIds.size === 0) return toast.error('Please select at least one customer.');
    if (!subject.trim()) return toast.error('Please enter an email subject.');
    if (!message.trim()) return toast.error('Please enter a message.');

    setSending(true);
    const toastId = toast.loading(`Sending message to ${selectedIds.size} customers...`);

    const customerIds = Array.from(selectedIds);

    try {
      await emailAPI.sendBroadcast(user.id, customerIds, subject, message);
      toast.success('Messages successfully sent!', { id: toastId });
      setSubject('');
      setMessage('');
      setSelectedIds(new Set());
    } catch (err) {
      toast.error(err.message || 'Failed to send message.', { id: toastId });
      console.error(err);
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      <style>{`
        .broadcast-page { animation: fadeIn 0.3s ease; display: grid; grid-template-columns: 350px 1fr; gap: 24px; }
        @keyframes fadeIn { from { opacity:0; transform:translateY(8px); } to { opacity:1; transform:translateY(0); } }
        
        .page-header { grid-column: 1 / -1; margin-bottom: 8px; }
        .page-header h1 { font-size: 24px; font-weight: 800; color: var(--text-primary); letter-spacing: -0.6px; }
        .page-header p { font-size: 13px; color: var(--text-secondary); margin-top: 3px; font-weight: 500; }
        
        .panel { background: var(--bg-card); border-radius: 18px; border: 1px solid var(--border); box-shadow: 0 2px 8px rgba(0,0,0,0.04); padding: 24px; }
        .panel-title { font-size: 15px; font-weight: 800; color: var(--text-primary); margin-bottom: 18px; display: flex; align-items: center; gap: 8px; }
        .panel-title i { font-size: 18px; color: #3F8CFF; }
        
        .form-group { margin-bottom: 16px; }
        .form-label { display: block; font-size: 12px; font-weight: 700; color: var(--text-secondary); margin-bottom: 6px; text-transform: uppercase; letter-spacing: 0.5px; }
        .form-input, .form-textarea { width: 100%; padding: 12px 16px; border: 1.5px solid var(--border); border-radius: 12px; font-size: 14px; font-weight: 500; color: var(--text-primary); font-family: inherit; transition: all 0.2s; outline: none; }
        .form-input:focus, .form-textarea:focus { border-color: #3F8CFF; box-shadow: 0 0 0 4px rgba(63,140,255,0.1); }
        .form-textarea { resize: vertical; min-height: 180px; }
        
        .btn-primary { width: 100%; padding: 14px 22px; background: linear-gradient(135deg, #3F8CFF 0%, #1A73E8 100%); color: white; border: none; border-radius: 12px; font-size: 14px; font-weight: 700; cursor: pointer; font-family: inherit; transition: all 0.2s; box-shadow: 0 4px 14px rgba(63,140,255,0.3); display: flex; align-items: center; justify-content: center; gap: 8px; margin-top: 24px; }
        .btn-primary:hover:not(:disabled) { transform: translateY(-1px); box-shadow: 0 6px 20px rgba(63,140,255,0.4); }
        .btn-primary:disabled { opacity: 0.6; cursor: not-allowed; }
        
        .table-panel { padding: 0; overflow: hidden; }
        .table-header { padding: 18px 22px; border-bottom: 1.5px solid var(--border); display: flex; justify-content: space-between; align-items: center; }
        .table-title { font-size: 15px; font-weight: 800; color: var(--text-primary); display: flex; align-items: center; gap: 8px; }
        .table-title i { font-size: 18px; color: #10B981; }
        .selected-count { font-size: 12px; font-weight: 700; color: #3F8CFF; background: #EBF3FF; padding: 4px 10px; border-radius: 99px; }
        
        .customer-list { max-height: 600px; overflow-y: auto; }
        .customer-row { display: flex; align-items: center; padding: 12px 22px; border-bottom: 1px solid var(--border); transition: background 0.2s; }
        .customer-row:hover { background: var(--bg-hover); }
        .customer-row.selected { background: #F0F7FF; }
        .customer-row:last-child { border-bottom: none; }
        
        .custom-checkbox { position: relative; display: flex; align-items: center; cursor: pointer; padding-left: 28px; font-size: 14px; font-weight: 600; color: var(--text-primary); user-select: none; }
        .custom-checkbox input { position: absolute; opacity: 0; cursor: pointer; height: 0; width: 0; }
        .checkmark { position: absolute; top: 50%; left: 0; transform: translateY(-50%); height: 18px; width: 18px; background-color: var(--bg-card); border: 1.5px solid var(--text-secondary); border-radius: 4px; transition: all 0.2s; }
        .custom-checkbox:hover input ~ .checkmark { border-color: #3F8CFF; }
        .custom-checkbox input:checked ~ .checkmark { background-color: #3F8CFF; border-color: #3F8CFF; }
        .checkmark:after { content: ""; position: absolute; display: none; left: 5px; top: 2px; width: 4px; height: 8px; border: solid white; border-width: 0 2px 2px 0; transform: rotate(45deg); }
        .custom-checkbox input:checked ~ .checkmark:after { display: block; }
        
        .customer-info { margin-left: 12px; }
        .customer-phone { font-size: 12px; color: var(--text-secondary); font-weight: 500; margin-top: 2px; }
        
        .skeleton { background: linear-gradient(90deg, #F0F0F0 25%, #E8E8E8 50%, #F0F0F0 75%); background-size: 200% 100%; animation: shimmer 1.5s infinite; border-radius: 4px; height: 40px; margin: 12px 22px; }
        @keyframes shimmer { from { background-position: 200% 0; } to { background-position: -200% 0; } }

        @media (max-width: 900px) {
          .broadcast-page { grid-template-columns: 1fr; }
        }
      `}</style>

      <div className="broadcast-page">
        <div className="page-header">
          <h1>Broadcast Messages</h1>
          <p>Send custom email announcements, promotions, or reminders to your customers.</p>
        </div>

        <div className="panel" style={{ alignSelf: 'start', position: 'sticky', top: 100 }}>
          <div className="panel-title">
            <i className="bx bx-message-square-edit" /> Compose Message
          </div>
          <div className="form-group">
            <label className="form-label">Email Subject</label>
            <input 
              type="text" 
              className="form-input" 
              placeholder="e.g. Holiday Delivery Schedule"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Message Content</label>
            <textarea 
              className="form-textarea" 
              placeholder="Write your email message here..."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
            />
          </div>
          <button 
            className="btn-primary" 
            onClick={handleSend}
            disabled={sending || selectedIds.size === 0}
          >
            {sending ? (
              <><i className="bx bx-loader-alt bx-spin" /> Sending...</>
            ) : (
              <><i className="bx bx-send" /> Send to {selectedIds.size} Selected</>
            )}
          </button>
        </div>

        <div className="panel table-panel">
          <div className="table-header">
            <div className="table-title">
              <i className="bx bx-group" /> Select Recipients
            </div>
            {selectedIds.size > 0 && (
              <div className="selected-count">{selectedIds.size} Selected</div>
            )}
          </div>
          
          <div style={{ padding: '12px 22px', borderBottom: '1.5px solid var(--border)', background: 'var(--bg-hover)' }}>
            <label className="custom-checkbox">
              <input 
                type="checkbox" 
                checked={customers.length > 0 && selectedIds.size === customers.length}
                onChange={handleSelectAll}
              />
              <span className="checkmark"></span>
              Select All Customers
            </label>
          </div>

          <div className="customer-list">
            {loading ? (
              [1,2,3,4,5].map(i => <div key={i} className="skeleton" />)
            ) : customers.length === 0 ? (
              <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-secondary)', fontWeight: 600 }}>
                No customers found.
              </div>
            ) : (
              customers.map(c => (
                <div key={c.id} className={`customer-row ${selectedIds.has(c.id) ? 'selected' : ''}`}>
                  <label className="custom-checkbox" style={{ width: '100%' }}>
                    <input 
                      type="checkbox" 
                      checked={selectedIds.has(c.id)}
                      onChange={() => handleSelectOne(c.id)}
                    />
                    <span className="checkmark"></span>
                    <div className="customer-info">
                      <div>{c.full_name || 'Unnamed Customer'}</div>
                      <div className="customer-phone">{c.phone || c.address || 'No contact info'}</div>
                    </div>
                  </label>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </>
  );
};

export default AdminBroadcast;
