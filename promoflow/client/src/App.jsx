import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, useLocation } from 'react-router-dom';
import { LayoutDashboard, Users, Send, Settings, CheckCircle, ShieldCheck, Mail } from 'lucide-react';
import Dashboard from './pages/Dashboard';
import Contacts from './pages/Contacts';
import Campaigns from './pages/Campaigns';
import Queue from './pages/Queue';
import Sessions from './pages/Sessions';
import AggressiveDashboard from './pages/AggressiveDashboard';
import SettingsLink from './pages/Settings';
import EmailFeature from './pages/EmailFeature';

const Sidebar = () => {
  const location = useLocation();

  const links = [
    { path: '/', label: 'Dashboard', icon: <LayoutDashboard size={20} /> },
    { path: '/contacts', label: 'Contacts', icon: <Users size={20} /> },
    { path: '/sessions', label: 'Accounts', icon: <ShieldCheck size={20} /> },
    { path: '/campaigns', label: 'Campaigns', icon: <Send size={20} /> },
    { path: '/email', label: 'Email Pro', icon: <Mail size={20} /> },
    { path: '/settings', label: 'Settings', icon: <Settings size={20} /> },
  ];

  return (
    <div className="sidebar neu-flat animate-fade">
      <div style={{ marginBottom: '40px' }}>
        <h2 style={{ fontSize: '1.2rem', color: 'var(--primary)' }}>PromoFlow</h2>
      </div>
      <nav>
        {links.map((link) => (
          <Link
            key={link.path}
            to={link.path}
            className={`nav-link ${location.pathname === link.path ? 'active' : ''}`}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              {link.icon}
              <span>{link.label}</span>
            </div>
          </Link>
        ))}
      </nav>
    </div>
  );
};

function App() {
  return (
    <Router>
      <div className="app-container">
        <Sidebar />
        <main className="main-content">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/contacts" element={<Contacts />} />
            <Route path="/campaigns" element={<Campaigns />} />
            <Route path="/email" element={<EmailFeature />} />
            <Route path="/sessions" element={<Sessions />} />
            <Route path="/aggressive-dashboard/:id" element={<AggressiveDashboard />} />
            <Route path="/queue/:id" element={<Queue />} />
            <Route path="/settings" element={<SettingsLink />} />
          </Routes>
        </main>
      </div>
    </Router>
  );
}

export default App;
