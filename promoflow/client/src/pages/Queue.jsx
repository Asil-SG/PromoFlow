import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Play, Pause, SkipForward, ExternalLink, Mail, CheckCircle, AlertCircle } from 'lucide-react';

const Queue = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [campaign, setCampaign] = useState(null);
  const [queue, setQueue] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [delay, setDelay] = useState(15);
  const [countdown, setCountdown] = useState(0);
  const [error, setError] = useState(null);
  const timerRef = useRef(null);

  useEffect(() => {
    fetchQueue();
    return () => clearInterval(timerRef.current);
  }, [id]);

  const fetchQueue = async () => {
    try {
      const res = await axios.get(`http://localhost:3001/api/campaigns/${id}/queue`);
      setCampaign(res.data.campaign);
      setQueue(res.data.queue);
      const firstPending = res.data.queue.findIndex(q => q.status === 'pending');
      if (firstPending !== -1) setCurrentIndex(firstPending);
    } catch (err) {
      console.error(err);
      setError('Failed to load campaign data. Please check if the server is running.');
    }
  };

  const replaceVariables = (text, contact) => {
    if (!text) return '';
    let result = text;
    const allFields = { ...contact, ...contact.custom_fields };
    Object.keys(allFields).forEach(key => {
      const regex = new RegExp(`{{${key}}}`, 'g');
      result = result.replace(regex, allFields[key] || '');
    });
    return result;
  };

  const currentContact = queue[currentIndex];
  const totalSent = queue.filter(q => q.status === 'sent').length;
  const progress = (totalSent / queue.length) * 100;

  const handleSendWhatsApp = (contact) => {
    const message = replaceVariables(campaign.template, contact);
    const encoded = encodeURIComponent(message);
    const url = `https://wa.me/${contact.phone}?text=${encoded}`;
    window.open(url, '_blank');
    markAsSent(contact.id, 'whatsapp');
  };

  const handleSendEmail = async (contact) => {
    const message = replaceVariables(campaign.template, contact);
    try {
      await axios.post('http://localhost:3001/api/email/send', {
        campaign_id: id,
        contact_id: contact.id,
        to: contact.email,
        subject: `Message from PromoFlow: ${campaign.name}`,
        html: message.replace(/\n/g, '<br/>')
      });
      markAsSent(contact.id, 'email');
    } catch (err) {
      alert('Email failed: ' + (err.response?.data?.error || err.message));
    }
  };

  const markAsSent = async (contactId, channel) => {
    try {
      await axios.post(`http://localhost:3001/api/campaigns/${id}/log`, {
        contact_id: contactId,
        channel,
        status: 'sent'
      });
      const newQueue = [...queue];
      newQueue[currentIndex].status = 'sent';
      setQueue(newQueue);
      
      if (isPlaying) {
        startCountdown();
      } else {
        advanceQueue();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const advanceQueue = () => {
    if (currentIndex < queue.length - 1) {
      setCurrentIndex(currentIndex + 1);
    } else {
      setIsPlaying(false);
      alert('Campaign queue completed!');
    }
  };

  const startCountdown = () => {
    const randomDelay = delay + Math.floor(Math.random() * 5); // Add 0-5s randomization
    setCountdown(randomDelay);
    clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      setCountdown(prev => {
        if (prev <= 1) {
          clearInterval(timerRef.current);
          handleAutoAction();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const handleAutoAction = () => {
    const nextContact = queue[currentIndex + 1];
    if (!nextContact) {
      setIsPlaying(false);
      return;
    }
    
    setCurrentIndex(prev => prev + 1);
    // In Smart Mode, we'll open the next window automatically if it's WhatsApp
    // The user still has to click send in that tab.
  };

  const togglePlay = () => {
    const nextState = !isPlaying;
    setIsPlaying(nextState);
    if (nextState) {
      startCountdown();
    } else {
      clearInterval(timerRef.current);
      setCountdown(0);
    }
  };

  if (error) return (
    <div className="neu-flat animate-fade" style={{ padding: '40px', textAlign: 'center' }}>
      <AlertCircle size={48} color="#ff4d4d" style={{ marginBottom: '20px' }} />
      <h2 style={{ color: '#ff4d4d' }}>Error</h2>
      <p>{error}</p>
      <button className="neu-button primary" onClick={() => navigate('/campaigns')} style={{ marginTop: '20px' }}>Back to Campaigns</button>
    </div>
  );

  if (!campaign || !currentContact) return <div className="neu-flat" style={{ padding: '40px' }}>Loading campaign data...</div>;

  return (
    <div className="animate-fade">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px' }}>
        <div>
          <h1 style={{ marginBottom: '5px' }}>{campaign.name}</h1>
          <span style={{ color: 'var(--text-muted)' }}>Executing queue for {queue.length} contacts</span>
        </div>
        <button className="neu-button" onClick={() => navigate('/campaigns')}>Back to Campaigns</button>
      </div>

      <div className="queue-panel neu-flat animate-fade">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
          <h2>Queue Progress</h2>
          <span style={{ fontWeight: 700 }}>{totalSent} / {queue.length} Sent</span>
        </div>
        <div className="progress-container neu-inset">
          <div className="progress-bar" style={{ width: `${progress}%` }}></div>
        </div>

        <div style={{ display: 'flex', gap: '20px', marginTop: '30px' }}>
          <button className={`neu-button ${isPlaying ? '' : 'primary'}`} onClick={togglePlay}>
            {isPlaying ? <Pause size={20} /> : <Play size={20} />}
            <span>{isPlaying ? 'Pause Automation' : 'Start Smart Send'}</span>
          </button>
          
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginLeft: 'auto' }}>
            <span style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>Delay (sec):</span>
            <input 
              type="number" 
              className="neu-input" 
              style={{ width: '80px', textAlign: 'center' }}
              value={delay}
              onChange={(e) => setDelay(parseInt(e.target.value))}
            />
          </div>
        </div>

        {isPlaying && countdown > 0 && (
          <div style={{ marginTop: '20px', textAlign: 'center', color: 'var(--primary)', fontWeight: 700 }}>
            Smart Send: Advancing to next contact in {countdown}s...
          </div>
        )}
      </div>

      <div className="stats-grid" style={{ gridTemplateColumns: 'minmax(0, 2fr) minmax(0, 1fr)' }}>
        <div className="neu-flat animate-fade" style={{ padding: '30px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px' }}>
            <h2>Current Target</h2>
            <span className={`badge ${currentContact.status}`}>{currentContact.status}</span>
          </div>
          
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '20px', marginBottom: '30px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-muted)' }}>NAME</label>
              <div style={{ fontWeight: 700, fontSize: '1.2rem' }}>{currentContact.name || 'Unknown'}</div>
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-muted)' }}>PHONE</label>
              <div style={{ fontWeight: 700, fontSize: '1.2rem' }}>{currentContact.phone}</div>
            </div>
          </div>

          <div style={{ marginBottom: '30px' }}>
            <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '10px' }}>MESSAGE PREVIEW</label>
            <div className="neu-inset" style={{ padding: '20px', whiteSpace: 'pre-wrap', minHeight: '100px' }}>
              {replaceVariables(campaign.template, currentContact)}
            </div>
          </div>

          <div style={{ display: 'flex', gap: '15px' }}>
            {['whatsapp', 'both'].includes(campaign.channels) && (
              <button className="neu-button primary" onClick={() => handleSendWhatsApp(currentContact)}>
                <ExternalLink size={18} />
                <span>Open Chat</span>
              </button>
            )}
            {['email', 'both'].includes(campaign.channels) && (
              <button className="neu-button" onClick={() => handleSendEmail(currentContact)}>
                <Mail size={18} />
                <span>Send Email</span>
              </button>
            )}
            <button className="neu-button" onClick={advanceQueue} style={{ marginLeft: 'auto' }}>
              <SkipForward size={18} />
              <span>Skip</span>
            </button>
          </div>
          
          <div style={{ marginTop: '20px', padding: '15px', borderRadius: '12px', background: '#fff9f0', border: '1px solid #ffedcc', color: '#855c00', fontSize: '0.85rem', display: 'flex', gap: '10px' }}>
            <AlertCircle size={18} />
            <span>Reminder: Avoid sending more than 50 messages per session to minimize banning risk. The delay of 15-30s is recommended.</span>
          </div>
        </div>

        <div className="neu-flat animate-fade" style={{ padding: '30px', maxHeight: '600px', overflowY: 'auto' }}>
          <h2 style={{ fontSize: '1.1rem', marginBottom: '20px' }}>Queue List</h2>
          {queue.map((q, idx) => (
            <div 
              key={q.id} 
              className={`neu-inset`} 
              style={{ 
                padding: '12px 15px', 
                marginBottom: '10px', 
                display: 'flex', 
                justifyContent: 'space-between',
                opacity: idx < currentIndex ? 0.6 : 1,
                borderLeft: idx === currentIndex ? '4px solid var(--primary)' : 'none',
                boxShadow: idx === currentIndex ? 'inset 4px 4px 8px var(--dark-shadow)' : 'none'
              }}
            >
              <div style={{ fontSize: '0.9rem', fontWeight: idx === currentIndex ? 700 : 400 }}>{q.name}</div>
              {q.status === 'sent' ? <CheckCircle size={16} color="var(--success)" /> : <div style={{ fontSize: '0.7rem' }}>{idx === currentIndex ? 'CURRENT' : 'PENDING'}</div>}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default Queue;
