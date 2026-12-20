import { useEffect, useRef, useState } from 'react';
import jsQR from 'jsqr';
import Shell from './Shell.jsx';
import { queueSize } from '../queue.js';
import { describeCameraError } from '../camera.js';

// Find the visit: scan a QR code (native BarcodeDetector if present, jsQR otherwise) or type the chart number
export default function Scan({ onChart }) {
  const video = useRef(null);
  const [chart, setChart] = useState('');
  const [msg, setMsg] = useState('Matches visit ID without storing a name');
  const [queued, setQueued] = useState(0);
  const [camError, setCamError] = useState('');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => { queueSize().then(setQueued).catch(() => {}); }, []);

  useEffect(() => {
    setCamError('');
    if (!navigator.mediaDevices?.getUserMedia) { setCamError(describeCameraError(null)); return; }
    let stream, alive = true;
    const canvas = document.createElement('canvas');
    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
        if (!alive) return stream.getTracks().forEach((t) => t.stop());
        const v = video.current;
        v.srcObject = stream; await v.play();
        setMsg('Point the camera at the visit QR code');
        const native = 'BarcodeDetector' in window ? new BarcodeDetector({ formats: ['qr_code'] }) : null;
        const read = async () => {
          if (native) return (await native.detect(v).catch(() => []))[0]?.rawValue;
          if (!v.videoWidth) return null;
          const scale = Math.min(1, 640 / v.videoWidth); // downscale so decoding stays fast
          canvas.width = v.videoWidth * scale; canvas.height = v.videoHeight * scale;
          const ctx = canvas.getContext('2d', { willReadFrequently: true });
          ctx.drawImage(v, 0, 0, canvas.width, canvas.height);
          return jsQR(ctx.getImageData(0, 0, canvas.width, canvas.height).data, canvas.width, canvas.height)?.data;
        };
        const tick = async () => {
          if (!alive) return;
          const value = await read();
          if (value) return onChart(value.slice(0, 20).replace(/[^\w-]/g, ''));
          setTimeout(tick, 250);
        };
        tick();
      } catch (e) { if (alive) setCamError(describeCameraError(e)); }
    })();
    return () => { alive = false; stream?.getTracks().forEach((t) => t.stop()); };
  }, [attempt]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <Shell title="Find the visit" step={2}>
      <div className="card shadow-sm">
        <div className="card-body">
          <h2 className="h6">Option A: scan the visit QR code</h2>
          <div className="cam"><video ref={video} playsInline muted /></div>
          {camError ? (
            <div className="alert alert-danger py-2 mt-2 mb-0 small">
              {camError} You can still type the chart number below.
              <button className="btn btn-sm btn-outline-danger ms-2" onClick={() => setAttempt((a) => a + 1)}>Retry</button>
            </div>
          ) : <div className="form-text mt-2">{msg}</div>}
        </div>
      </div>
      <form className="card shadow-sm" onSubmit={(e) => { e.preventDefault(); onChart(chart.trim()); }}>
        <div className="card-body">
          <h2 className="h6">Option B: type the chart number</h2>
          <div className="input-group">
            <span className="input-group-text">Chart #</span>
            <input className="form-control" placeholder="48291" value={chart} onChange={(e) => setChart(e.target.value)} pattern="[A-Za-z0-9-]{3,20}" required />
            <button className="btn btn-primary">Next</button>
          </div>
          <div className="form-text">No patient name search on mobile.</div>
        </div>
      </form>
      {queued > 0 && <div className="alert alert-info py-2 mb-0 small">{queued} capture(s) waiting to sync</div>}
    </Shell>
  );
}
