import { useEffect, useRef, useState } from 'react';
import Shell from './Shell.jsx';
import { enqueue } from '../queue.js';
import { describeCameraError } from '../camera.js';

const makeCode = () => 'PS-' + Array.from(crypto.getRandomValues(new Uint8Array(5)), (b) => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[b % 32]).join('');
const toDataUrl = (blob) => new Promise((r) => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(blob); });
const IDLE_FACE = { cls: 'ok', text: 'Face/eye check runs on capture' };

// In-app camera only (no file input, so no gallery pick). Capture -> preview -> retake or submit.
export default function Camera({ visit, onBack, onCaptured }) {
  const video = useRef(null);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [face, setFace] = useState(IDLE_FACE);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0); // bump to retry the camera after a permission error
  const [shot, setShot] = useState(null); // { blob, url, checked } while previewing

  useEffect(() => {
    let stream, alive = true;
    setError(''); setReady(false);
    if (!navigator.mediaDevices?.getUserMedia) { setError(describeCameraError(null)); return; }
    navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 } }, audio: false })
      .then(async (s) => {
        stream = s;
        if (!alive) return s.getTracks().forEach((t) => t.stop());
        video.current.srcObject = s; await video.current.play(); setReady(true);
      })
      .catch((e) => alive && setError(describeCameraError(e)));
    return () => { alive = false; stream?.getTracks().forEach((t) => t.stop()); };
  }, [attempt]);

  const capture = async () => {
    setBusy(true);
    const v = video.current, c = document.createElement('canvas');
    c.width = v.videoWidth; c.height = v.videoHeight;
    c.getContext('2d').drawImage(v, 0, 0);

    let checked = false, faces = 0;
    if ('FaceDetector' in window) { try { faces = (await new FaceDetector().detect(c)).length; checked = true; } catch { /* unsupported */ } }
    if (faces) { setFace({ cls: 'bad', text: 'Face/Eye Check: face detected, reframe on the mouth only' }); return setBusy(false); }
    setFace(checked ? { cls: 'ok', text: 'Face/Eye Check: Clear (No face or eyes)' } : { cls: 'ok', text: 'Face/Eye Check: not supported on this browser, staff must confirm' });

    // Re-encoding through a canvas drops EXIF, GPS, device and time metadata
    const blob = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.85));
    setShot({ blob, url: URL.createObjectURL(blob), checked });
    setBusy(false);
  };

  const retake = () => { URL.revokeObjectURL(shot.url); setShot(null); setFace(IDLE_FACE); };

  const submit = async () => {
    setBusy(true);
    const item = { code: makeCode(), chart: visit.chart, site: visit.site, answers: visit.answers, image: await toDataUrl(shot.blob) };
    await enqueue(item); // always queue first, so nothing is lost if the upload fails
    URL.revokeObjectURL(shot.url);
    onCaptured({ item, faceChecked: shot.checked });
  };

  return (
    <Shell title={shot ? 'Check the photo' : 'Capture the photo'} step={4}>
      <div>
        <span className="badge text-bg-secondary me-1">Chart #{visit.chart}</span>
        <span className="badge text-bg-primary">{visit.site}</span>
      </div>
      <div className="cam">
        <video ref={video} playsInline muted className={shot ? 'd-none' : ''} />
        {shot && <img src={shot.url} alt="Captured preview" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />}
        {!shot && <div className="guide"><span>Mouth guide</span></div>}
        {!shot && <div className="ruler">0 5mm 10mm (ruler card)</div>}
      </div>
      <div className={`alert py-2 mb-0 small ${face.cls === 'bad' ? 'alert-danger' : 'alert-success'}`}>{face.text}</div>
      {!shot && <div className="small text-muted">Gallery save: OFF | Gallery pick: OFF</div>}
      {error && (
        <div className="alert alert-danger py-2 mb-0 small">
          {error}
          <button className="btn btn-sm btn-outline-danger ms-2" onClick={() => setAttempt((a) => a + 1)}>Retry</button>
        </div>
      )}
      <div className="mt-auto d-grid gap-2">
        {shot ? (
          <>
            <button className="btn btn-success btn-lg" disabled={busy} onClick={submit}>
              {busy && <span className="spinner-border spinner-border-sm me-2" />}Use this photo &amp; upload
            </button>
            <button className="btn btn-outline-danger" disabled={busy} onClick={retake}>Retake</button>
          </>
        ) : (
          <>
            <button className="btn btn-success btn-lg" disabled={!ready || busy} onClick={capture}>
              {busy && <span className="spinner-border spinner-border-sm me-2" />}Capture photo
            </button>
            <button className="btn btn-outline-secondary" onClick={onBack}>Back</button>
          </>
        )}
      </div>
    </Shell>
  );
}
