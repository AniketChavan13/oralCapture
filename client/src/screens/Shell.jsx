import { useContext } from 'react';
import { AuthContext } from '../auth-context.js';

// Common frame: navbar, 5-step progress bar, title, privacy notice
export default function Shell({ title, step, children }) {
  const { logout } = useContext(AuthContext);
  return (
    <>
      <nav className="navbar navbar-dark bg-primary shadow-sm">
        <div className="container" style={{ maxWidth: 480 }}>
          <span className="navbar-brand mb-0 h1">🦷 Oral Capture</span>
          <div className="d-flex align-items-center gap-2">
            <span className="badge text-bg-light">Step {step} of 5</span>
            {logout && <button className="btn btn-sm btn-outline-light" onClick={logout}>Logout</button>}
          </div>
        </div>
      </nav>
      <main className="container py-3 d-flex flex-column gap-3" style={{ maxWidth: 480, minHeight: 'calc(100vh - 56px)' }}>
        <div className="progress" style={{ height: 6 }}>
          <div className="progress-bar bg-success" style={{ width: `${step * 20}%` }} />
        </div>
        <h1 className="h5 mb-0">{title}</h1>
        <div className="alert alert-warning py-2 small mb-0">Capture tool only. No AI diagnosis in production.</div>
        {children}
      </main>
    </>
  );
}
