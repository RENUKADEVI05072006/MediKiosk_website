import { useState } from 'react';
import { Kiosk } from './pages/Kiosk';
import { Doctor } from './pages/Doctor';

function App() {
  const [view, setView] = useState<'kiosk' | 'doctor'>('kiosk');
  return view === 'kiosk' ? <Kiosk onExit={() => setView('doctor')} /> : <Doctor onExit={() => setView('kiosk')} />;
}

export default App;
