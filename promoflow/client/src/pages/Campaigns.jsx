import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { Plus, Play, ExternalLink, Shield, Zap, AlertTriangle, Edit2, Trash2 } from 'lucide-react';

const Campaigns = () => {
  const [campaigns, setCampaigns] = useState([]);
  const [showCreate, setShowCreate] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [name, setName] = useState('');
  const [template, setTemplate] = useState('');
  const [channels, setChannels] = useState('both');
  const [mode, setMode] = useState('SAFE');
  const navigate = useNavigate();

  useEffect(() => {
    fetchCampaigns();
  }, []);

  const fetchCampaigns = async () => {
    try {
      const res = await axios.get('http://localhost:3001/api/campaigns');
      setCampaigns(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      if (editingId) {
        await axios.put(`http://localhost:3001/api/campaigns/${editingId}`, {
          name, template, channels, mode
        });
      } else {
        await axios.post('http://localhost:3001/api/campaigns', {
          name, template, channels, mode, attachments: ''
        });
      }
      setShowCreate(false);
      setEditingId(null);
      setName('');
      setTemplate('');
      fetchCampaigns();
    } catch (err) {
      alert('Error saving campaign');
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this campaign and all its logs?')) return;
    try {
      await axios.delete(`http://localhost:3001/api/campaigns/${id}`);
      fetchCampaigns();
    } catch (err) {
      alert('Error deleting campaign');
    }
  };

  const startEdit = (camp) => {
    setEditingId(camp.id);
    setName(camp.name);
    setTemplate(camp.template);
    setChannels(camp.channels);
    setMode(camp.mode);
    setShowCreate(true);
  };

  return (
    <div className="animate-fade">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px' }}>
        <h1>Campaigns</h1>
        <button className="neu-button primary" onClick={() => { setEditingId(null); setShowCreate(!showCreate); }}>
          <Plus size={18} />
          <span>New Campaign</span>
        </button>
      </div>

      {showCreate && (
        <div className="neu-flat animate-fade" style={{ padding: '30px', marginBottom: '40px' }}>
          <h2 style={{ marginBottom: '20px' }}>{editingId ? 'Edit Campaign' : 'New Campaign'}</h2>
          <form onSubmit={handleCreate}>
            <div style={{ marginBottom: '20px' }}>
              <label style={{ display: 'block', marginBottom: '10px', fontSize: '0.9rem', fontWeight: 600 }}>Campaign Name</label>
              <input 
                type="text" 
                className="neu-input" 
                placeholder="e.g. Summer Promo 2024" 
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>
            <div style={{ marginBottom: '20px' }}>
              <label style={{ display: 'block', marginBottom: '10px', fontSize: '0.9rem', fontWeight: 600 }}>Message Template (Use {"{{name}}"}, {"{{email}}"}, etc.)</label>
              <textarea 
                className="neu-input" 
                style={{ height: '150px', resize: 'none' }}
                placeholder="Hi {{name}}, we have a special offer for you!"
                value={template}
                onChange={(e) => setTemplate(e.target.value)}
                required
              />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '30px', marginBottom: '30px' }}>
              <div>
                <label style={{ display: 'block', marginBottom: '10px', fontSize: '0.9rem', fontWeight: 600 }}>Channel</label>
                <div style={{ display: 'flex', gap: '20px', padding: '12px' }} className="neu-inset">
                  {['whatsapp', 'email', 'both'].map(ch => (
                    <label key={ch} style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                      <input 
                        type="radio" 
                        name="channel" 
                        value={ch} 
                        checked={channels === ch} 
                        onChange={() => setChannels(ch)}
                      />
                      <span style={{ textTransform: 'capitalize', fontSize: '0.85rem' }}>{ch}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div>
                <label style={{ display: 'block', marginBottom: '10px', fontSize: '0.9rem', fontWeight: 600 }}>Sending Mode</label>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px' }}>
                  <div 
                    className={`neu-button ${mode === 'SAFE' ? 'primary' : ''}`} 
                    onClick={() => setMode('SAFE')}
                    style={{ padding: '10px', height: 'auto', gap: '5px', fontSize: '0.7rem' }}
                  >
                    <Shield size={16} />
                    <span>SAFE</span>
                  </div>
                  <div 
                    className={`neu-button ${mode === 'ASSISTED' ? 'primary' : ''}`} 
                    onClick={() => setMode('ASSISTED')}
                    style={{ padding: '10px', height: 'auto', gap: '5px', fontSize: '0.7rem' }}
                  >
                    <Play size={16} />
                    <span>ASSISTED</span>
                  </div>
                  <div 
                    className={`neu-button ${mode === 'AGGRESSIVE' ? 'primary' : ''}`} 
                    onClick={() => setMode('AGGRESSIVE')}
                    style={{ padding: '10px', height: 'auto', gap: '5px', fontSize: '0.7rem' }}
                  >
                    <Zap size={16} />
                    <span>AUTO</span>
                  </div>
                </div>
              </div>
            </div>

            {mode === 'AGGRESSIVE' && (
              <div style={{ marginBottom: '30px', padding: '12px', background: '#fff1f1', border: '1px solid #ffcccc', borderRadius: '8px', color: '#cc0000', fontSize: '0.8rem', display: 'flex', gap: '10px' }}>
                <AlertTriangle size={16} />
                <span>Warning: High risk of account ban. Uses full automation.</span>
              </div>
            )}
            <div style={{ display: 'flex', gap: '15px' }}>
              <button type="submit" className="neu-button primary">{editingId ? 'Update Campaign' : 'Create Campaign'}</button>
              <button type="button" className="neu-button" onClick={() => { setShowCreate(false); setEditingId(null); }}>Cancel</button>
            </div>
          </form>
        </div>
      )}

      <div className="stats-grid">
        {campaigns.map((camp) => (
          <div key={camp.id} className="stat-card neu-flat animate-fade" style={{ textAlign: 'left', display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start' }}>
              <h3 style={{ fontSize: '1.1rem', margin: 0 }}>{camp.name}</h3>
              <div style={{ display: 'flex', gap: '5px' }}>
                <button className="neu-button" onClick={() => startEdit(camp)} style={{ padding: '8px', minWidth: 'auto' }}>
                  <Edit2 size={14} />
                </button>
                <button className="neu-button" onClick={() => handleDelete(camp.id)} style={{ padding: '8px', minWidth: 'auto', color: '#ff4d4d' }}>
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Created: {new Date(camp.created_at).toLocaleDateString()}</span>
            <div style={{ fontSize: '0.85rem' }}>
              <strong>Channel:</strong> <span style={{ textTransform: 'capitalize' }}>{camp.channels}</span> | <strong>Mode:</strong> {camp.mode}
            </div>
            <div style={{ marginTop: '15px' }}>
              <button 
                className="neu-button primary" 
                style={{ width: '100%', justifyContent: 'center' }} 
                onClick={() => {
                  if (camp.mode === 'AGGRESSIVE') {
                    axios.post(`http://localhost:3001/api/campaigns/${camp.id}/start-aggressive`);
                    navigate(`/aggressive-dashboard/${camp.id}`);
                  } else {
                    navigate(`/queue/${camp.id}`);
                  }
                }}
              >
                <Play size={16} />
                <span>{camp.mode === 'AGGRESSIVE' ? 'Start Auto' : 'Start Campaign'}</span>
              </button>
            </div>
          </div>
        ))}
        {campaigns.length === 0 && !showCreate && (
           <div className="stat-card neu-flat" style={{ gridColumn: '1 / -1', padding: '50px' }}>
             <p style={{ color: 'var(--text-muted)' }}>No campaigns created yet. Click "New Campaign" to begin.</p>
           </div>
        )}
      </div>
    </div>
  );
};

export default Campaigns;
