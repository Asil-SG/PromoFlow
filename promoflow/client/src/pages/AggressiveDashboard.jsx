import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useParams, useNavigate } from 'react-router-dom';
import { CheckCircle, XCircle, Clock, Zap, Pause, Play, ArrowLeft } from 'lucide-react';

const AggressiveDashboard = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [campaign, setCampaign] = useState(null);
  const [logs, setLogs] = useState([]);
  const [stats, setStats] = useState({ sent: 0, failed: 0, pending: 0 });

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 5000);
    return () => clearInterval(interval);
  }, [id]);

  const fetchData = async () => {
    try {
      const campRes = await axios.get(`http://localhost:3001/api/campaigns/${id}/queue`);
      setCampaign(campRes.data.campaign);
      
      const sent = campRes.data.queue.filter(q => q.status === 'sent').length;
      const pending = campRes.data.queue.filter(q => q.status === 'pending').length;
      const failed = campRes.data.queue.filter(q => q.status === 'failed').length;
      
      setStats({ sent, failed, pending });
      setLogs(campRes.data.queue);
    } catch (err) {
      console.error(err);
    }
  };

  if (!campaign) return <div className="neu-flat" style={{ padding: '40px' }}>Loading campaign data...</div>;

  const total = stats.sent + stats.failed + stats.pending;
  const progress = total > 0 ? ((stats.sent + stats.failed) / total) * 100 : 0;

  return (
    <div className="animate-fade">
      <div style={{ display: 'flex', gap: '20px', alignItems: 'center', marginBottom: '30px' }}>
        <button className="neu-button" onClick={() => navigate('/campaigns')} style={{ padding: '10px', minWidth: 'auto' }}>
          <ArrowLeft size={20} />
        </button>
        <div>
          <h1 style={{ marginBottom: '5px' }}>{campaign.name} <span style={{ fontSize: '1rem', verticalAlign: 'middle', background: 'var(--primary)', color: 'white', padding: '4px 10px', borderRadius: '20px', marginLeft: '10px' }}>AGGRESSIVE AUTO</span></h1>
          <p style={{ color: 'var(--text-muted)' }}>Real-time automation monitoring</p>
        </div>
      </div>

      <div className="stats-grid" style={{ marginBottom: '30px' }}>
        <div className="stat-card neu-flat animate-fade">
          <div className="neu-inset" style={{ padding: '15px', borderRadius: '50%', width: 'fit-content', marginBottom: '15px' }}>
            <Zap size={24} color="var(--primary)" />
          </div>
          <h3>{total}</h3>
          <p>Total Contacts</p>
        </div>
        <div className="stat-card neu-flat animate-fade">
          <div className="neu-inset" style={{ padding: '15px', borderRadius: '50%', width: 'fit-content', marginBottom: '15px' }}>
            <CheckCircle size={24} color="var(--success)" />
          </div>
          <h3>{stats.sent}</h3>
          <p>Successfully Sent</p>
        </div>
        <div className="stat-card neu-flat animate-fade">
          <div className="neu-inset" style={{ padding: '15px', borderRadius: '50%', width: 'fit-content', marginBottom: '15px' }}>
            <XCircle size={24} color="#ff4d4d" />
          </div>
          <h3>{stats.failed}</h3>
          <p>Failed / Errors</p>
        </div>
      </div>

      <div className="neu-flat" style={{ padding: '30px', marginBottom: '30px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '15px' }}>
          <h2 style={{ fontSize: '1.2rem' }}>Campaign Progress</h2>
          <span style={{ fontWeight: 700 }}>{Math.round(progress)}%</span>
        </div>
        <div className="progress-container neu-inset" style={{ height: '20px' }}>
          <div className="progress-bar" style={{ width: `${progress}%`, transition: 'width 0.5s ease' }}></div>
        </div>
      </div>

      <div className="neu-flat" style={{ padding: '30px' }}>
        <h2 style={{ fontSize: '1.2rem', marginBottom: '20px' }}>Live Logs</h2>
        <div style={{ maxHeight: '400px', overflowY: 'auto' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Contact</th>
                <th>Phone</th>
                <th>Status</th>
                <th>Result</th>
              </tr>
            </thead>
            <tbody>
              {logs.filter(l => l.status !== 'pending').reverse().map((log, i) => (
                <tr key={i}>
                  <td>{log.name || 'Unknown'}</td>
                  <td>{log.phone}</td>
                  <td>
                    <span className={`badge ${log.status}`}>
                      {log.status.toUpperCase()}
                    </span>
                  </td>
                  <td style={{ fontSize: '0.8rem', color: log.status === 'failed' ? '#ff4d4d' : 'inherit' }}>
                    {log.status === 'sent' ? 'Delivered via DOM' : log.error_message || 'Unknown error'}
                  </td>
                </tr>
              ))}
              {logs.filter(l => l.status !== 'pending').length === 0 && (
                <tr>
                  <td colSpan="4" style={{ textAlign: 'center', padding: '30px', color: 'var(--text-muted)' }}>
                    Waiting for automation to start...
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default AggressiveDashboard;
