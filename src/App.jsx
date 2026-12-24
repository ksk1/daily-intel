import { useState, useEffect } from 'react';

export default function App() {
  const [sections, setSections] = useState([]);
  const [loading, setLoading] = useState(false);

  const fetchNews = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/news');
      const data = await res.json();
      if (data.sections) setSections(data.sections);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchNews(); }, []);

  return (
    <div style={{ background: '#0f172a', color: '#f8fafc', minHeight: '100vh', padding: '16px', fontFamily: 'sans-serif' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
        <h2 style={{ margin: 0 }}>காலை செய்திகள்</h2>
        <button onClick={fetchNews} disabled={loading} style={{ padding: '8px 14px', borderRadius: '8px', background: '#3b82f6', color: '#fff', border: 'none' }}>
          {loading ? 'எடுக்கிறது...' : 'Refresh'}
        </button>
      </div>

      {sections.map((sec, idx) => (
        <div key={idx} style={{ background: '#1e293b', borderRadius: '12px', padding: '14px', marginBottom: '12px' }}>
          <h3 style={{ marginTop: 0, color: '#38bdf8', fontSize: '16px' }}>{sec.category}</h3>
          <ul style={{ margin: 0, paddingLeft: '18px', lineHeight: '1.6', fontSize: '14px' }}>
            {sec.points.map((pt, i) => <li key={i}>{pt}</li>)}
          </ul>
        </div>
      ))}
    </div>
  );
}

