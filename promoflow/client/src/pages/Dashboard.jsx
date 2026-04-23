import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Users, Send, CheckCircle, TrendingUp } from 'lucide-react';

const Dashboard = () => {
  const [stats, setStats] = useState({ totalContacts: 0, totalCampaigns: 0, totalSent: 0, recentActivity: [] });

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      const res = await axios.get('http://localhost:3001/api/stats');
      setStats(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  const possibleMessages = stats.totalContacts * stats.totalCampaigns;
  const completionRate = possibleMessages > 0 ? Math.min(100, Math.round((stats.totalSent / possibleMessages) * 100)) : 0;

  return (
    <div className="animate-fade">
      <h1>Dashboard</h1>
      
      <div className="stats-grid">
        <div className="stat-card neu-flat">
          <Users size={32} style={{ color: 'var(--primary)', marginBottom: '15px' }} />
          <span className="stat-value">{stats.totalContacts}</span>
          <span style={{ color: 'var(--text-muted)' }}>Total Contacts</span>
        </div>
        <div className="stat-card neu-flat">
          <Send size={32} style={{ color: 'var(--primary)', marginBottom: '15px' }} />
          <span className="stat-value">{stats.totalCampaigns}</span>
          <span style={{ color: 'var(--text-muted)' }}>Campaigns Built</span>
        </div>
        <div className="stat-card neu-flat">
          <CheckCircle size={32} style={{ color: 'var(--success)', marginBottom: '15px' }} />
          <span className="stat-value">{stats.totalSent}</span>
          <span style={{ color: 'var(--text-muted)' }}>Messages Sent</span>
        </div>
        <div className="stat-card neu-flat">
          <TrendingUp size={32} style={{ color: 'var(--primary)', marginBottom: '15px' }} />
          <span className="stat-value">{completionRate}%</span>
          <span style={{ color: 'var(--text-muted)' }}>Engagement Rate</span>
        </div>
      </div>

      <div style={{ padding: '30px' }} className="neu-flat">
        <h2 style={{ marginBottom: '20px' }}>Recent Activity</h2>
        {stats.recentActivity && stats.recentActivity.length > 0 ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
            {stats.recentActivity.map((activity, i) => (
              <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '15px', borderRadius: '12px' }} className="neu-inset">
                <div style={{ display: 'flex', gap: '15px', alignItems: 'center' }}>
                  <div className="badge success" style={{ textTransform: 'uppercase', fontSize: '0.7rem' }}>{activity.channel}</div>
                  <div>
                    <div style={{ fontSize: '0.9rem', fontWeight: 600 }}>Sent to {activity.contact_name}</div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Campaign: {activity.campaign_name}</div>
                  </div>
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  {new Date(activity.sent_at).toLocaleString()}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p style={{ color: 'var(--text-muted)' }}>No recent activity. Start a campaign to see results here!</p>
        )}
      </div>
    </div>
  );
};

export default Dashboard;
