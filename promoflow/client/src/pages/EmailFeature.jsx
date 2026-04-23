import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Mail, Plus, Upload, Trash2, Send as SendIcon, Paperclip, Users } from 'lucide-react';

const EmailFeature = () => {
  const [activeTab, setActiveTab] = useState('campaigns'); // 'campaigns' or 'groups'
  const [groups, setGroups] = useState([]);
  const [campaigns, setCampaigns] = useState([]);
  const [showCreateGroup, setShowCreateGroup] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');
  const [selectedGroup, setSelectedGroup] = useState(null);
  
  // Campaign form
  const [showCreateCampaign, setShowCreateCampaign] = useState(false);
  const [campaignSubject, setCampaignSubject] = useState('');
  const [campaignBody, setCampaignBody] = useState('');
  const [campaignGroup, setCampaignGroup] = useState('');
  const [campaignAttachments, setCampaignAttachments] = useState([]);
  
  // Logs view
  const [selectedCampaignLogs, setSelectedCampaignLogs] = useState(null);
  const [campaignLogs, setCampaignLogs] = useState([]);

  useEffect(() => {
    fetchGroups();
    fetchCampaigns();
  }, []);

  const fetchGroups = async () => {
    try {
      const res = await axios.get('http://localhost:3001/api/email/groups');
      setGroups(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchCampaigns = async () => {
    try {
      const res = await axios.get('http://localhost:3001/api/email/campaigns');
      setCampaigns(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  const createGroup = async (e) => {
    e.preventDefault();
    try {
      await axios.post('http://localhost:3001/api/email/groups', { name: newGroupName });
      setNewGroupName('');
      setShowCreateGroup(false);
      fetchGroups();
    } catch (err) {
      alert('Error creating group');
    }
  };

  const deleteGroup = async (id) => {
    if (!confirm('Are you sure you want to delete this group and all its contacts?')) return;
    try {
      await axios.delete(`http://localhost:3001/api/email/groups/${id}`);
      if (selectedGroup?.id === id) setSelectedGroup(null);
      fetchGroups();
    } catch (err) {
      alert('Error deleting group');
    }
  };

  const uploadCSV = async (e, groupId) => {
    const file = e.target.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('file', file);

    try {
      await axios.post(`http://localhost:3001/api/email/groups/${groupId}/upload`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      alert('Contacts uploaded successfully!');
      fetchGroups();
      if (selectedGroup?.id === groupId) fetchGroupContacts(groupId);
    } catch (err) {
      alert('Error uploading CSV');
    }
    e.target.value = null; // Reset file input
  };

  const [groupContacts, setGroupContacts] = useState([]);
  const fetchGroupContacts = async (groupId) => {
    try {
      const res = await axios.get(`http://localhost:3001/api/email/groups/${groupId}/contacts`);
      setGroupContacts(res.data);
      const group = groups.find(g => g.id === groupId);
      setSelectedGroup(group);
    } catch (err) {
      console.error(err);
    }
  };

  const createCampaign = async (e) => {
    e.preventDefault();
    if (!campaignGroup) {
      alert('Please select a group');
      return;
    }

    const formData = new FormData();
    formData.append('subject', campaignSubject);
    formData.append('body', campaignBody);
    formData.append('group_id', campaignGroup);
    
    Array.from(campaignAttachments).forEach(file => {
      formData.append('attachments', file);
    });

    try {
      await axios.post('http://localhost:3001/api/email/campaigns', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setShowCreateCampaign(false);
      setCampaignSubject('');
      setCampaignBody('');
      setCampaignGroup('');
      setCampaignAttachments([]);
      fetchCampaigns();
    } catch (err) {
      alert('Error creating campaign');
    }
  };

  const sendCampaign = async (id) => {
    if (!confirm('Are you sure you want to start sending this campaign?')) return;
    try {
      await axios.post(`http://localhost:3001/api/email/campaigns/${id}/send`);
      alert('Campaign sending started in the background!');
      fetchCampaigns();
    } catch (err) {
      alert(err.response?.data?.error || 'Error sending campaign');
    }
  };

  const viewLogs = async (campaign) => {
    try {
      const res = await axios.get(`http://localhost:3001/api/email/campaigns/${campaign.id}/logs`);
      setCampaignLogs(res.data);
      setSelectedCampaignLogs(campaign);
    } catch (err) {
      alert('Error fetching logs');
    }
  };

  return (
    <div className="animate-fade">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px' }}>
        <h1>Email Marketing</h1>
      </div>

      <div style={{ display: 'flex', gap: '20px', marginBottom: '30px' }}>
        <button 
          className={`neu-button ${activeTab === 'campaigns' ? 'primary' : ''}`}
          onClick={() => setActiveTab('campaigns')}
        >
          <Mail size={18} /> Campaigns
        </button>
        <button 
          className={`neu-button ${activeTab === 'groups' ? 'primary' : ''}`}
          onClick={() => setActiveTab('groups')}
        >
          <Users size={18} /> Contact Groups
        </button>
      </div>

      {activeTab === 'groups' && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
            <h2>Contact Groups</h2>
            <button className="neu-button primary" onClick={() => setShowCreateGroup(!showCreateGroup)}>
              <Plus size={18} /> New Group
            </button>
          </div>

          {showCreateGroup && (
            <div className="neu-flat animate-fade" style={{ padding: '20px', marginBottom: '20px' }}>
              <form onSubmit={createGroup} style={{ display: 'flex', gap: '15px' }}>
                <input 
                  type="text" 
                  className="neu-input" 
                  placeholder="Group Name (e.g., Q1 Leads)" 
                  value={newGroupName}
                  onChange={(e) => setNewGroupName(e.target.value)}
                  required
                  style={{ flex: 1 }}
                />
                <button type="submit" className="neu-button primary">Create</button>
              </form>
            </div>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: selectedGroup ? '1fr 2fr' : '1fr', gap: '30px' }}>
            <div className="stats-grid" style={{ gridTemplateColumns: '1fr', alignContent: 'start' }}>
              {groups.map(group => (
                <div 
                  key={group.id} 
                  className={`stat-card neu-flat ${selectedGroup?.id === group.id ? 'active' : ''}`}
                  style={{ cursor: 'pointer', border: selectedGroup?.id === group.id ? '2px solid var(--primary)' : 'none' }}
                  onClick={() => fetchGroupContacts(group.id)}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <h3 style={{ margin: 0, fontSize: '1.1rem' }}>{group.name}</h3>
                    <button className="neu-button" onClick={(e) => { e.stopPropagation(); deleteGroup(group.id); }} style={{ padding: '8px', minWidth: 'auto', color: '#ff4d4d' }}>
                      <Trash2 size={16} />
                    </button>
                  </div>
                  <div style={{ marginTop: '10px', fontSize: '0.9rem', color: 'var(--text-muted)' }}>
                    {group.contact_count} Contacts
                  </div>
                </div>
              ))}
              {groups.length === 0 && (
                <div className="neu-flat" style={{ padding: '30px', textAlign: 'center', color: 'var(--text-muted)' }}>
                  No groups created yet.
                </div>
              )}
            </div>

            {selectedGroup && (
              <div className="neu-flat animate-fade" style={{ padding: '20px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                  <h3>{selectedGroup.name} Contacts</h3>
                  <div>
                    <input 
                      type="file" 
                      accept=".csv" 
                      id="csv-upload" 
                      style={{ display: 'none' }} 
                      onChange={(e) => uploadCSV(e, selectedGroup.id)}
                    />
                    <label htmlFor="csv-upload" className="neu-button primary" style={{ cursor: 'pointer', display: 'inline-flex' }}>
                      <Upload size={18} /> Import CSV
                    </label>
                  </div>
                </div>

                <div className="neu-inset" style={{ padding: '15px', maxHeight: '500px', overflowY: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.9rem' }}>
                    <thead>
                      <tr>
                        <th style={{ padding: '10px', borderBottom: '1px solid var(--border)' }}>Name</th>
                        <th style={{ padding: '10px', borderBottom: '1px solid var(--border)' }}>Email</th>
                      </tr>
                    </thead>
                    <tbody>
                      {groupContacts.map(contact => (
                        <tr key={contact.id}>
                          <td style={{ padding: '10px', borderBottom: '1px solid var(--border)' }}>{contact.name || '-'}</td>
                          <td style={{ padding: '10px', borderBottom: '1px solid var(--border)' }}>{contact.email}</td>
                        </tr>
                      ))}
                      {groupContacts.length === 0 && (
                        <tr>
                          <td colSpan="2" style={{ padding: '20px', textAlign: 'center', color: 'var(--text-muted)' }}>
                            No contacts in this group. Import a CSV file.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'campaigns' && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
            <h2>Email Campaigns</h2>
            <button className="neu-button primary" onClick={() => setShowCreateCampaign(!showCreateCampaign)}>
              <Plus size={18} /> New Campaign
            </button>
          </div>

          {showCreateCampaign && (
            <div className="neu-flat animate-fade" style={{ padding: '30px', marginBottom: '30px' }}>
              <form onSubmit={createCampaign}>
                <div style={{ marginBottom: '20px' }}>
                  <label style={{ display: 'block', marginBottom: '10px', fontWeight: 600 }}>Campaign Subject</label>
                  <input 
                    type="text" 
                    className="neu-input" 
                    placeholder="Subject line" 
                    value={campaignSubject}
                    onChange={(e) => setCampaignSubject(e.target.value)}
                    required
                  />
                </div>
                
                <div style={{ marginBottom: '20px' }}>
                  <label style={{ display: 'block', marginBottom: '10px', fontWeight: 600 }}>Message Body (HTML supported. Use {"{{name}}"}, {"{{email}}"})</label>
                  <textarea 
                    className="neu-input" 
                    style={{ height: '200px', resize: 'vertical' }}
                    placeholder="Hello {{name}},<br>We have a special offer..."
                    value={campaignBody}
                    onChange={(e) => setCampaignBody(e.target.value)}
                    required
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '30px' }}>
                  <div>
                    <label style={{ display: 'block', marginBottom: '10px', fontWeight: 600 }}>Target Group</label>
                    <select 
                      className="neu-input" 
                      value={campaignGroup} 
                      onChange={(e) => setCampaignGroup(e.target.value)}
                      required
                    >
                      <option value="">Select a group...</option>
                      {groups.map(g => (
                        <option key={g.id} value={g.id}>{g.name} ({g.contact_count} contacts)</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label style={{ display: 'block', marginBottom: '10px', fontWeight: 600 }}>Attachments (Max 5)</label>
                    <input 
                      type="file" 
                      multiple 
                      className="neu-input" 
                      onChange={(e) => setCampaignAttachments(e.target.files)}
                      style={{ padding: '12px' }}
                    />
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '15px' }}>
                  <button type="submit" className="neu-button primary">Save Campaign</button>
                  <button type="button" className="neu-button" onClick={() => setShowCreateCampaign(false)}>Cancel</button>
                </div>
              </form>
            </div>
          )}

          <div className="stats-grid">
            {campaigns.map(camp => (
              <div key={camp.id} className="stat-card neu-flat">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '15px' }}>
                  <h3 style={{ margin: 0, fontSize: '1.2rem' }}>{camp.subject}</h3>
                  <span style={{ 
                    padding: '4px 8px', 
                    borderRadius: '4px', 
                    fontSize: '0.75rem', 
                    background: camp.status === 'completed' ? '#d4edda' : camp.status === 'sending' ? '#cce5ff' : '#f8f9fa',
                    color: camp.status === 'completed' ? '#155724' : camp.status === 'sending' ? '#004085' : '#6c757d',
                    fontWeight: 600
                  }}>
                    {camp.status.toUpperCase()}
                  </span>
                </div>
                
                <div style={{ fontSize: '0.9rem', color: 'var(--text-muted)', marginBottom: '8px' }}>
                  <strong>Group:</strong> {camp.group_name || 'Deleted Group'}
                </div>
                
                {camp.attachments && camp.attachments.length > 0 && (
                  <div style={{ fontSize: '0.9rem', color: 'var(--text-muted)', marginBottom: '15px', display: 'flex', alignItems: 'center', gap: '5px' }}>
                    <Paperclip size={14} /> {camp.attachments.length} attachment(s)
                  </div>
                )}

                <div style={{ marginTop: '20px', display: 'flex', gap: '10px' }}>
                  <button 
                    className="neu-button primary" 
                    style={{ flex: 1, justifyContent: 'center' }}
                    onClick={() => sendCampaign(camp.id)}
                    disabled={camp.status === 'sending' || camp.status === 'completed'}
                  >
                    <SendIcon size={16} /> 
                    {camp.status === 'completed' ? 'Sent' : camp.status === 'sending' ? 'Sending...' : 'Send Campaign'}
                  </button>
                  {(camp.status === 'completed' || camp.status === 'sending') && (
                    <button 
                      className="neu-button" 
                      style={{ flex: 1, justifyContent: 'center' }}
                      onClick={() => viewLogs(camp)}
                    >
                      View Report
                    </button>
                  )}
                </div>
              </div>
            ))}
            {campaigns.length === 0 && !showCreateCampaign && (
              <div className="neu-flat" style={{ gridColumn: '1 / -1', padding: '50px', textAlign: 'center', color: 'var(--text-muted)' }}>
                No email campaigns created yet.
              </div>
            )}
          </div>

          {selectedCampaignLogs && (
            <div className="neu-flat animate-fade" style={{ marginTop: '40px', padding: '30px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                <h3>Delivery Report: {selectedCampaignLogs.subject}</h3>
                <button className="neu-button" onClick={() => setSelectedCampaignLogs(null)}>Close Report</button>
              </div>
              <div className="neu-inset" style={{ padding: '15px', maxHeight: '400px', overflowY: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.9rem' }}>
                  <thead>
                    <tr>
                      <th style={{ padding: '10px', borderBottom: '1px solid var(--border)' }}>Email</th>
                      <th style={{ padding: '10px', borderBottom: '1px solid var(--border)' }}>Status</th>
                      <th style={{ padding: '10px', borderBottom: '1px solid var(--border)' }}>Time</th>
                      <th style={{ padding: '10px', borderBottom: '1px solid var(--border)' }}>Error Details</th>
                    </tr>
                  </thead>
                  <tbody>
                    {campaignLogs.map(log => (
                      <tr key={log.id}>
                        <td style={{ padding: '10px', borderBottom: '1px solid var(--border)' }}>{log.email}</td>
                        <td style={{ padding: '10px', borderBottom: '1px solid var(--border)' }}>
                          <span style={{ 
                            padding: '2px 6px', 
                            borderRadius: '4px', 
                            fontSize: '0.75rem', 
                            background: log.status === 'sent' ? '#d4edda' : '#f8d7da',
                            color: log.status === 'sent' ? '#155724' : '#721c24',
                            fontWeight: 600
                          }}>
                            {log.status.toUpperCase()}
                          </span>
                        </td>
                        <td style={{ padding: '10px', borderBottom: '1px solid var(--border)', color: 'var(--text-muted)' }}>
                          {new Date(log.sent_at).toLocaleString()}
                        </td>
                        <td style={{ padding: '10px', borderBottom: '1px solid var(--border)', color: '#cc0000', fontSize: '0.8rem' }}>
                          {log.error_message || '-'}
                        </td>
                      </tr>
                    ))}
                    {campaignLogs.length === 0 && (
                      <tr>
                        <td colSpan="4" style={{ padding: '20px', textAlign: 'center', color: 'var(--text-muted)' }}>
                          No logs found for this campaign.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default EmailFeature;
