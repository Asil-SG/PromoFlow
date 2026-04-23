import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Plus, Trash2, Smartphone, CheckCircle2, XCircle, Loader2 } from 'lucide-react';

const Sessions = () => {
  const [accounts, setAccounts] = useState([]);
  const [showAdd, setShowAdd] = useState(false);
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [authenticatingId, setAuthenticatingId] = useState(null);

  useEffect(() => {
    fetchAccounts();
  }, []);

  const fetchAccounts = async () => {
    const res = await axios.get('http://localhost:3001/api/accounts');
    setAccounts(res.data);
  };

  const handleAdd = async () => {
    await axios.post('http://localhost:3001/api/accounts', { name: newName, phone: newPhone });
    setNewName('');
    setNewPhone('');
    setShowAdd(false);
    fetchAccounts();
  };

  const handleAuth = async (id) => {
    setAuthenticatingId(id);
    await axios.post(`http://localhost:3001/api/accounts/${id}/auth`);
    // Browser is now open on server. 
  };

  const confirmAuth = async (id) => {
    const res = await axios.post(`http://localhost:3001/api/accounts/${id}/confirm-auth`);
    setAuthenticatingId(null);
    fetchAccounts();
  };

  const handleDelete = async (id) => {
    if (!confirm('Remove this account?')) return;
    await axios.delete(`http://localhost:3001/api/accounts/${id}`);
    fetchAccounts();
  };

  return (
    <div className="animate-fade">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px' }}>
        <h1>WhatsApp Accounts</h1>
        <button className="neu-button primary" onClick={() => setShowAdd(true)}>
          <Plus size={18} />
          <span>Add Account</span>
        </button>
      </div>

      {showAdd && (
        <div className="neu-flat animate-fade" style={{ padding: '25px', marginBottom: '30px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr auto', gap: '20px', alignItems: 'end' }}>
            <div>
              <label className="label">Account Name (e.g. Personal, Work)</label>
              <input type="text" className="neu-input" value={newName} onChange={e => setNewName(e.target.value)} />
            </div>
            <div>
              <label className="label">Phone Number (with country code)</label>
              <input type="text" className="neu-input" placeholder="e.g. 971501234567" value={newPhone} onChange={e => setNewPhone(e.target.value)} />
            </div>
            <div style={{ display: 'flex', gap: '10px' }}>
              <button className="neu-button primary" onClick={handleAdd}>Save</button>
              <button className="neu-button" onClick={() => setShowAdd(false)}>Cancel</button>
            </div>
          </div>
        </div>
      )}

      <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))' }}>
        {accounts.map(acc => (
          <div key={acc.id} className="neu-flat animate-fade" style={{ padding: '20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '20px' }}>
              <div className="neu-inset" style={{ padding: '10px', borderRadius: '50%' }}>
                <Smartphone size={24} color="var(--primary)" />
              </div>
              <div style={{ display: 'flex', gap: '5px' }}>
                <button className="neu-button" onClick={() => handleDelete(acc.id)} style={{ padding: '8px', minWidth: 'auto' }}>
                  <Trash2 size={16} color="#ff4d4d" />
                </button>
              </div>
            </div>

            <h3 style={{ marginBottom: '5px' }}>{acc.name}</h3>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '20px' }}>{acc.phone}</p>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                {acc.status === 'active' ? (
                  <><CheckCircle2 size={18} color="var(--success)" /> <span style={{ fontSize: '0.8rem', fontWeight: 700 }}>ACTIVE</span></>
                ) : acc.status === 'authenticating' || authenticatingId === acc.id ? (
                  <><Loader2 size={18} className="animate-spin" /> <span style={{ fontSize: '0.8rem', fontWeight: 700 }}>AUTHENTICATING</span></>
                ) : (
                  <><XCircle size={18} color="#ff4d4d" /> <span style={{ fontSize: '0.8rem', fontWeight: 700 }}>DISCONNECTED</span></>
                )}
              </div>

              {acc.status !== 'active' && authenticatingId !== acc.id && (
                <button className="neu-button primary" onClick={() => handleAuth(acc.id)} style={{ padding: '8px 15px', fontSize: '0.8rem' }}>
                  Link Device
                </button>
              )}

              {authenticatingId === acc.id && (
                <button className="neu-button success" onClick={() => confirmAuth(acc.id)} style={{ padding: '8px 15px', fontSize: '0.8rem', background: 'var(--success)', color: 'white' }}>
                  I've Scanned
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
      
      {accounts.length === 0 && !showAdd && (
        <div className="neu-flat" style={{ padding: '60px', textAlign: 'center', color: 'var(--text-muted)' }}>
          No accounts linked yet. Click "Add Account" to get started.
        </div>
      )}
    </div>
  );
};

export default Sessions;
