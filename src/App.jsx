import { useState, useEffect } from 'react';

export default function App() {
  const [sections, setSections] = useState([]);
  const [updatedAt, setUpdatedAt] = useState(null);
  const [activeTab, setActiveTab] = useState('அனைத்தும்');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // முன்பு சேமித்த செய்திகளை உடனே காட்ட (மறுபடி படிக்க)
  useEffect(() => {
    const saved = localStorage.getItem('daily_intel_news');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed.sections?.length) {
          setSections(parsed.sections);
          setUpdatedAt(parsed.updatedAt);
        }
      } catch (e) {}
    }
    fetchNews();
  }, []);

  const fetchNews = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/news');
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'செய்திகளை எடுக்க முடியவில்லை');
      if (data.sections) {
        setSections(data.sections);
        setUpdatedAt(data.updatedAt);
        localStorage.setItem('daily_intel_news', JSON.stringify(data));
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const categories = ['அனைத்தும்', ...sections.map(s => s.category)];
  const visibleSections = activeTab === 'அனைத்தும்'
    ? sections
    : sections.filter(s => s.category === activeTab);

  const formattedTime = updatedAt
    ? new Date(updatedAt).toLocaleString('ta-IN', { hour: '2-digit', minute: '2-digit', day: 'numeric', month: 'short' })
    : '';

  return (
    <div style={{
      background: '#0b1120',
      color: '#f1f5f9',
      minHeight: '100vh',
      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
      paddingBottom: '40px'
    }}>
      {/* Sticky Header */}
      <header style={{
        position: 'sticky',
        top: 0,
        zIndex: 20,
        background: 'rgba(11, 17, 32, 0.92)',
        backdropFilter: 'blur(10px)',
        borderBottom: '1px solid #1e293b',
        padding: '14px 16px'
      }}>
        <div style={{ maxWidth: '680px', margin: '0 auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h1 style={{ margin: 0, fontSize: '20px', fontWeight: '700', color: '#f8fafc' }}>காலை செய்திகள்</h1>
            {formattedTime && (
              <div style={{ fontSize: '12px', color: '#94a3b8', marginTop: '2px' }}>
                புதுப்பிப்பு: {formattedTime}
              </div>
            )}
          </div>
          <button
            onClick={fetchNews}
            disabled={loading}
            style={{
              padding: '8px 14px',
              borderRadius: '20px',
              background: loading ? '#334155' : '#2563eb',
              color: '#fff',
              border: 'none',
              fontSize: '13px',
              fontWeight: '600',
              cursor: loading ? 'default' : 'pointer'
            }}
          >
            {loading ? 'எடுக்கிறது...' : 'Refresh'}
          </button>
        </div>

        {/* Category Tabs */}
        {sections.length > 0 && (
          <div style={{
            maxWidth: '680px',
            margin: '12px auto 0',
            display: 'flex',
            gap: '8px',
            overflowX: 'auto',
            paddingBottom: '4px',
            scrollbarWidth: 'none'
          }}>
            {categories.map(cat => (
              <button
                key={cat}
                onClick={() => setActiveTab(cat)}
                style={{
                  whiteSpace: 'nowrap',
                  padding: '6px 12px',
                  borderRadius: '16px',
                  border: activeTab === cat ? '1px solid #38bdf8' : '1px solid #334155',
                  background: activeTab === cat ? '#0ea5e9' : '#1e293b',
                  color: activeTab === cat ? '#0f172a' : '#cbd5e1',
                  fontSize: '13px',
                  fontWeight: activeTab === cat ? '700' : '500',
                  cursor: 'pointer'
                }}
              >
                {cat}
              </button>
            ))}
          </div>
        )}
      </header>

      {/* Main Content */}
      <main style={{ maxWidth: '680px', margin: '0 auto', padding: '16px' }}>
        {error && (
          <div style={{ background: '#450a0a', border: '1px solid #dc2626', color: '#fecaca', padding: '12px', borderRadius: '10px', marginBottom: '16px', fontSize: '14px' }}>
            {error}
          </div>
        )}

        {loading && sections.length === 0 && (
          <div style={{ textAlign: 'center', color: '#94a3b8', padding: '40px 0', fontSize: '15px' }}>
            செய்திகள் தொகுக்கப்படுகின்றன...
          </div>
        )}

        {visibleSections.map((sec, idx) => (
          <section key={idx} style={{ marginBottom: '24px' }}>
            <h2 style={{
              fontSize: '16px',
              color: '#38bdf8',
              margin: '0 0 12px 4px',
              borderLeft: '3px solid #38bdf8',
              paddingLeft: '10px'
            }}>
              {sec.category}
            </h2>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {(sec.items || []).map((item, i) => (
                <article
                  key={i}
                  style={{
                    background: '#1e293b',
                    borderRadius: '14px',
                    padding: '16px',
                    border: '1px solid #334155',
                    boxShadow: '0 4px 12px rgba(0,0,0,0.2)'
                  }}
                >
                  <h3 style={{ margin: '0 0 8px', fontSize: '16px', lineHeight: '1.45', color: '#f8fafc' }}>
                    {item.title}
                  </h3>
                  <p style={{ margin: '0 0 10px', fontSize: '14.5px', lineHeight: '1.65', color: '#cbd5e1' }}>
                    {item.summary}
                  </p>
                  {item.impact && (
                    <div style={{
                      background: '#0f172a',
                      borderLeft: '3px solid #f59e0b',
                      padding: '8px 10px',
                      borderRadius: '6px',
                      fontSize: '13.5px',
                      color: '#fde68a',
                      marginBottom: item.link ? '10px' : '0',
                      lineHeight: '1.5'
                    }}>
                      <strong>முக்கியத்துவம்:</strong> {item.impact}
                    </div>
                  )}
                  {item.link && (
                    <a
                      href={item.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{
                        display: 'inline-block',
                        fontSize: '13px',
                        color: '#38bdf8',
                        textDecoration: 'none',
                        fontWeight: '600'
                      }}
                    >
                      முழு செய்தியைப் படிக்க →
                    </a>
                  )}
                </article>
              ))}
            </div>
          </section>
        ))}
      </main>
    </div>
  );
}
