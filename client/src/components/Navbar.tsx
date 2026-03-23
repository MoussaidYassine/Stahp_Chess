import { useNavigate } from 'react-router-dom';

export default function Navbar() {
  const navigate = useNavigate();

  return (
    <nav style={{
      position: 'fixed',
      top: 0, left: 0, right: 0,
      height: 56,
      background: 'var(--surface)',
      borderBottom: '1px solid var(--border)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: '0 24px',
      zIndex: 100,
    }}>
      <a
        href="/"
        style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--text)', fontWeight: 700, fontSize: 18, textDecoration: 'none' }}
        onClick={e => { e.preventDefault(); navigate('/'); }}
      >
        <span style={{ fontSize: 22 }}>♟</span>
        Chess Powers
      </a>
      <button className="btn-primary" onClick={() => navigate('/create')}>
        + New Game Type
      </button>
    </nav>
  );
}
