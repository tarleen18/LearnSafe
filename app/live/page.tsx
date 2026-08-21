'use client';

import { useEffect, useMemo, useState } from 'react';

type ChatMessage = {
  id: string;
  sender: string;
  text: string;
  mine: boolean;
  room: string;
  createdAt: string;
};

export default function LiveSessionPage() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState('');

  const loadMessages = async () => {
    const res = await fetch('/api/chat');
    const data = await res.json();
    setMessages(data.messages ?? []);
  };

  useEffect(() => {
    void loadMessages();
    const interval = setInterval(() => {
      void loadMessages();
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  const summary = useMemo(() => {
    return messages.length ? `${messages.length} messages in room` : 'Session room ready';
  }, [messages]);

  const sendMessage = async () => {
    if (!draft.trim()) return;
    await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sender: 'You', text: draft.trim(), room: 'learnsafe-session' }),
    });
    setDraft('');
    await loadMessages();
  };

  return (
    <main className="page-shell">
      <header className="topbar">
        <div className="brand-wrap">
          <div className="brand-mark">LS</div>
          <div>
            <p className="eyebrow">Live</p>
            <h1>Session room</h1>
          </div>
        </div>
        <nav className="nav">
          <a href="/">Dashboard</a>
          <a href="/management">Management</a>
        </nav>
      </header>

      <section className="dashboard">
        <div className="stats-grid">
          <div className="stat-card accent"><span>Session</span><strong>Live</strong></div>
          <div className="stat-card accent"><span>Participants</span><strong>3</strong></div>
          <div className="stat-card accent"><span>Quality</span><strong>HD</strong></div>
          <div className="stat-card accent"><span>Status</span><strong>Stable</strong></div>
        </div>

        <div className="live-session">
          <div className="video-panel panel">
            <div className="session-header">
              <div>
                <p className="eyebrow">Video</p>
                <h4>Live tutoring session</h4>
              </div>
              <span className="live-badge">Live</span>
            </div>

            <div className="video-stage">
              <div className="video-spotlight">
                <div className="video-avatar">AV</div>
                <div className="video-name">Aisha Verma</div>
                <div className="video-subtitle">Mathematics • 35 minutes</div>
              </div>

              <div className="video-side-cards">
                <div className="mini-video"><span>Student</span><strong>Sana</strong></div>
                <div className="mini-video alt"><span>Board</span><strong>Algebra</strong></div>
              </div>
            </div>

            <div className="session-controls">
              <button type="button" className="secondary-button">Mute</button>
              <button type="button" className="secondary-button">Camera</button>
              <button type="button" className="secondary-button">Share</button>
              <button type="button" className="primary-button danger">End call</button>
            </div>
          </div>

          <div className="chat-panel panel">
            <div className="session-header">
              <div>
                <p className="eyebrow">Chat</p>
                <h4>Session messages</h4>
              </div>
              <div className="notification-pill">{messages.length}</div>
            </div>

            <div className="chat-thread">
              {messages.map((message) => (
                <div key={message.id} className={message.mine ? 'chat-bubble me' : 'chat-bubble'}>
                  <span>{message.sender}</span>
                  <p>{message.text}</p>
                </div>
              ))}
            </div>

            <div className="chat-form" style={{ display: 'flex', gap: '8px', alignItems: 'center', marginTop: '12px' }}>
              <input
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                placeholder="Type a message..."
              />
              <button className="primary-button" type="button" onClick={() => void sendMessage()}>Send</button>
            </div>

            <p className="eyebrow" style={{ marginTop: '12px' }}>{summary}</p>
          </div>
        </div>
      </section>
    </main>
  );
}
