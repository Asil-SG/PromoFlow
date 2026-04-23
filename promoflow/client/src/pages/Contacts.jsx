import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Upload, Search, Download, Trash2, Edit2, X, Save } from 'lucide-react';

const Contacts = () => {
  const [contacts, setContacts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [editingContact, setEditingContact] = useState(null);
  const [editForm, setEditForm] = useState({ name: '', phone: '', email: '', tags: '' });

  useEffect(() => {
    fetchContacts();
  }, []);

  const fetchContacts = async () => {
    try {
      const res = await axios.get('http://localhost:3001/api/contacts');
      setContacts(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('file', file);

    setLoading(true);
    try {
      await axios.post('http://localhost:3001/api/contacts/upload', formData);
      fetchContacts();
    } catch (err) {
      alert('Error uploading CSV');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    try {
      await axios.put(`http://localhost:3001/api/contacts/${editingContact.id}`, editForm);
      setEditingContact(null);
      fetchContacts();
    } catch (err) {
      alert('Error updating contact');
    }
  };

  const startEdit = (contact) => {
    setEditingContact(contact);
    setEditForm({
      name: contact.name || '',
      phone: contact.phone || '',
      email: contact.email || '',
      tags: contact.tags || ''
    });
  };

  const handleDelete = async (id) => {
    if (!confirm('Are you sure you want to delete this contact?')) return;
    try {
      await axios.delete(`http://localhost:3001/api/contacts/${id}`);
      fetchContacts();
    } catch (err) {
      alert('Error deleting contact');
    }
  };

  const cleanupContacts = async () => {
    const emptyContacts = contacts.filter(c => !c.name && !c.phone && !c.email);
    
    // Find duplicates based on phone number
    const seen = new Set();
    const duplicates = [];
    // We sort by ID to keep the oldest entry (first added)
    const sortedContacts = [...contacts].sort((a, b) => a.id - b.id);
    sortedContacts.forEach(c => {
      const phone = c.phone?.toString().trim();
      if (phone) {
        if (seen.has(phone)) {
          duplicates.push(c);
        } else {
          seen.add(phone);
        }
      }
    });

    const toDelete = [...emptyContacts, ...duplicates];
    if (toDelete.length === 0) {
      alert('No empty or duplicate contacts found.');
      return;
    }

    if (!confirm(`Found ${emptyContacts.length} empty and ${duplicates.length} duplicate contacts. Delete them?`)) return;
    
    setLoading(true);
    try {
      await Promise.all(toDelete.map(c => axios.delete(`http://localhost:3001/api/contacts/${c.id}`)));
      fetchContacts();
      alert('Cleanup complete!');
    } catch (err) {
      alert('Error cleaning up contacts');
    } finally {
      setLoading(false);
    }
  };

  const downloadTemplate = () => {
    const headers = 'name,phone,email,tags\n';
    const sample = 'John Doe,971501234567,john@example.com,"VIP, NewCustomer"\n';
    const blob = new Blob([headers + sample], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'promoflow_template.csv';
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const filteredContacts = contacts.filter(c => 
    (c.name || '').toLowerCase().includes((search || '').toLowerCase()) || 
    (c.phone || '').includes(search || '') || 
    (c.email || '').toLowerCase().includes((search || '').toLowerCase())
  );

  return (
    <div className="animate-fade">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px' }}>
        <h1>Contacts</h1>
        <div style={{ display: 'flex', gap: '15px' }}>
          <button className="neu-button" onClick={cleanupContacts} title="Remove empty and duplicate entries">
            <Trash2 size={18} />
            <span>Clean up</span>
          </button>
          <button className="neu-button" onClick={downloadTemplate}>
            <Download size={18} />
            <span>Template</span>
          </button>
          <label className="neu-button primary" style={{ cursor: 'pointer' }}>
            <Upload size={18} />
            <span>{loading ? 'Uploading...' : 'Import CSV'}</span>
            <input type="file" accept=".csv" hidden onChange={handleFileUpload} disabled={loading} />
          </label>
        </div>
      </div>

      <div style={{ marginBottom: '30px' }} className="neu-flat">
        <div style={{ display: 'flex', alignItems: 'center', padding: '15px 25px' }}>
          <Search size={20} style={{ color: 'var(--text-muted)', marginRight: '15px' }} />
          <input 
            type="text" 
            placeholder="Search contacts..." 
            className="neu-input" 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ boxShadow: 'none', background: 'transparent' }}
          />
        </div>
      </div>

      {editingContact && (
        <div className="neu-flat animate-fade" style={{ padding: '30px', marginBottom: '30px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px' }}>
            <h2>Edit Contact</h2>
            <button className="neu-button" onClick={() => setEditingContact(null)} style={{ padding: '8px', minWidth: 'auto' }}>
              <X size={18} />
            </button>
          </div>
          <form onSubmit={handleUpdate} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: '15px', alignItems: 'end' }}>
            <div>
              <label className="label">Name</label>
              <input type="text" className="neu-input" value={editForm.name} onChange={e => setEditForm({...editForm, name: e.target.value})} />
            </div>
            <div>
              <label className="label">Phone</label>
              <input type="text" className="neu-input" value={editForm.phone} onChange={e => setEditForm({...editForm, phone: e.target.value})} />
            </div>
            <div>
              <label className="label">Email</label>
              <input type="text" className="neu-input" value={editForm.email} onChange={e => setEditForm({...editForm, email: e.target.value})} />
            </div>
            <div>
              <label className="label">Tags (comma separated)</label>
              <input type="text" className="neu-input" value={editForm.tags} onChange={e => setEditForm({...editForm, tags: e.target.value})} />
            </div>
            <div style={{ gridColumn: '1 / -1', marginTop: '10px' }}>
              <button type="submit" className="neu-button primary">
                <Save size={18} />
                <span>Save Changes</span>
              </button>
            </div>
          </form>
        </div>
      )}

      <table className="data-table">
        <thead>
          <tr>
            <th>Name</th>
            <th>Phone</th>
            <th>Email</th>
            <th>Tags</th>
            <th>Fields</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {filteredContacts.map((contact) => (
            <tr key={contact.id} className="animate-fade">
              <td>{contact.name || 'N/A'}</td>
              <td>{contact.phone || 'N/A'}</td>
              <td>{contact.email || 'N/A'}</td>
              <td>
                {contact.tags ? contact.tags.split(',').map(tag => (
                  <span key={tag} className="badge" style={{ background: 'var(--bg-color)', boxShadow: 'inset 2px 2px 4px var(--dark-shadow), inset -2px -2px 4px var(--light-shadow)', marginRight: '5px' }}>
                    {tag}
                  </span>
                )) : '-'}
              </td>
              <td>
                <span className="badge" style={{ cursor: 'help' }} title={JSON.stringify(contact.custom_fields)}>
                  {Object.keys(contact.custom_fields).length} fields
                </span>
              </td>
              <td>
                <div style={{ display: 'flex', gap: '5px' }}>
                  <button 
                    className="neu-button" 
                    onClick={() => startEdit(contact)}
                    style={{ padding: '8px', minWidth: 'auto' }}
                  >
                    <Edit2 size={16} />
                  </button>
                  <button 
                    className="neu-button" 
                    onClick={() => handleDelete(contact.id)}
                    style={{ padding: '8px', minWidth: 'auto', color: '#ff4d4d' }}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </td>
            </tr>
          ))}
          {filteredContacts.length === 0 && (
            <tr>
              <td colSpan="5" style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>
                No contacts found. Import a CSV to get started.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
};

export default Contacts;
