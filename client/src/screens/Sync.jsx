import { useEffect, useState } from 'react';
import Shell from './Shell.jsx';
import { syncQueue, getLastError } from '../queue.js';

// Privacy summary + upload / offline queue status (retries every 4s while anything is still queued)
export default function Sync({ item, faceChecked, onDone }) {
  const [left, setLeft] = useState(null); // null = uploading, 0 = done, >0 = still queued
  const [err, setErr] = useState('');

  useEffect(() => {
    let alive = true, timer;
    const run = async () => {
      let n;
      try { n = await syncQueue(); } catch { n = 1; }
      if (!alive) return;
      setLeft(n); setErr(getLastError());
      if (n > 0) timer = setTimeout(run, 4000);
    };
    run();
    return () => { alive = false; clearTimeout(timer); };
  }, []);

  const confirmed = left === 0 && !err;
  const check = (ok, text) => (
    <li className="list-group-item d-flex align-items-center gap-2">
      <span className={`badge ${ok ? 'text-bg-success' : 'text-bg-warning'}`}>{ok ? 'OK' : '!'}</span>{text}
    </li>
  );

  return (
    <Shell title="Privacy check and upload" step={5}>
      <div className="card shadow-sm">
        <div className="card-header bg-white fw-semibold">On-device privacy cleanup</div>
        <ul className="list-group list-group-flush small">
          {check(faceChecked, faceChecked ? 'Face/eye check passed' : 'Face/eye check not available on this browser')}
          {check(true, 'EXIF, GPS, device & time stripped')}
          {check(true, <>Random code assigned: <code>{item.code}</code></>)}
          {check(true, 'No name or chart # inside the image file')}
        </ul>
      </div>
      <div className="card shadow-sm">
        <div className="card-header bg-white fw-semibold">Upload status</div>
        <div className="card-body">
          {left === null && <div className="d-flex align-items-center gap-2"><span className="spinner-border spinner-border-sm text-primary" />Uploading...</div>}
          {confirmed && <div className="alert alert-success py-2 mb-0">Uploaded and confirmed. Local copy deleted.</div>}
          {left === 0 && err && <div className="alert alert-danger py-2 mb-0">The server rejected this capture and it was removed from the queue.</div>}
          {left > 0 && <div className="alert alert-warning py-2 mb-0">Offline: held in the encrypted app-only queue. It syncs automatically when back online and is deleted after the server confirms.</div>}
          {err && <div className="small text-danger mt-2">Last error: {err}</div>}
        </div>
      </div>
      <div className="card shadow-sm">
        <div className="card-header bg-white fw-semibold">Audit event</div>
        <div className="card-body small">
          {confirmed ? <code>CAPTURE_UPLOAD | {item.code} | {item.site}</code> : <span className="text-muted">Waiting for server confirmation</span>}
        </div>
      </div>
      <button className="btn btn-primary btn-lg mt-auto" onClick={onDone}>Done, scan next visit</button>
    </Shell>
  );
}
