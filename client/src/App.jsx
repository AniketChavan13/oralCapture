import { useEffect, useState } from 'react';
import { hasToken, setToken, setAuthLostHandler } from './api.js';
import { syncQueue } from './queue.js';
import Login from './screens/Login.jsx';
import Scan from './screens/Scan.jsx';
import SiteMap from './screens/SiteMap.jsx';
import Camera from './screens/Camera.jsx';
import Sync from './screens/Sync.jsx';
import { AuthContext } from './auth-context.js';

const EMPTY_VISIT = { chart: '', site: '', answers: [null, null, null] };

export default function App() {
  const [screen, setScreen] = useState(hasToken() ? 'scan' : 'login'); // login | scan | sites | camera | sync
  const [visit, setVisit] = useState(EMPTY_VISIT);
  const [result, setResult] = useState(null); // { item, faceChecked } handed from Camera to Sync

  useEffect(() => {
    setAuthLostHandler(() => setScreen('login'));
    const run = () => hasToken() && syncQueue();
    run();
    window.addEventListener('online', run);
    const id = setInterval(run, 15000);
    return () => { window.removeEventListener('online', run); clearInterval(id); };
  }, []);

  const patch = (p) => setVisit((v) => ({ ...v, ...p }));
  const logout = () => { setToken(null); setVisit(EMPTY_VISIT); setResult(null); setScreen('login'); };
  const nextVisit = () => { setVisit(EMPTY_VISIT); setScreen('scan'); };

  let view = null;
  switch (screen) {
    case 'login': view = <Login onDone={(t) => { setToken(t); nextVisit(); }} />; break;
    case 'scan': view = <Scan onChart={(chart) => { patch({ chart }); setScreen('sites'); }} />; break;
    case 'sites': view = <SiteMap visit={visit} onChange={patch} onNext={() => setScreen('camera')} />; break;
    case 'camera': view = <Camera visit={visit} onBack={() => setScreen('sites')} onCaptured={(r) => { setResult(r); setScreen('sync'); }} />; break;
    case 'sync': view = <Sync item={result.item} faceChecked={result.faceChecked} onDone={nextVisit} />; break;
    default: break;
  }
  return <AuthContext.Provider value={{ logout: screen === 'login' ? null : logout }}>{view}</AuthContext.Provider>;
}
