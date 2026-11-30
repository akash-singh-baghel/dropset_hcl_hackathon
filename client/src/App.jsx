import { useEffect, useState } from 'react';
import { api } from './api.js';
import { CheckIcon, ListIcon, Mark } from './Icons.jsx';
import CheckScreen from './CheckScreen.jsx';
import SavedScreen from './SavedScreen.jsx';

const SCREENS = [
  { id: 'check', label: 'Check an application', Icon: CheckIcon },
  { id: 'saved', label: 'Saved applications', Icon: ListIcon }
];

export default function App() {
  const [screen, setScreen] = useState('check');
  const [catalog, setCatalog] = useState(null);
  const [catalogError, setCatalogError] = useState(null);

  useEffect(() => {
    api.schemes().then(setCatalog).catch((e) => setCatalogError(e.message));
  }, []);

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand">
          <Mark />
          <div>
            <div className="brand-name">SchemeCheck</div>
            <div className="brand-scope">Village help desk (demo)</div>
          </div>
        </div>
        <nav aria-label="Main" style={{ '--i': SCREENS.findIndex((x) => x.id === screen) }}>
          <span className="nav-pill" aria-hidden="true" />
          {SCREENS.map(({ id, label, Icon }) => (
            <button key={id} className="nav-item" aria-current={screen === id ? 'page' : undefined} onClick={() => setScreen(id)}>
              <Icon />
              {label}
            </button>
          ))}
        </nav>
        <p className="sidebar-note">Synthetic schemes and people. Not official advice.</p>
      </aside>

      <main className="canvas">
        {catalogError && <p className="banner banner-bad" role="alert">{catalogError}</p>}
        <div className="screen" key={screen}>
          {screen === 'check' && <CheckScreen catalog={catalog} onOpenSaved={() => setScreen('saved')} />}
          {screen === 'saved' && <SavedScreen catalog={catalog} />}
        </div>
      </main>
    </div>
  );
}
