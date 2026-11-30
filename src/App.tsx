import { useEffect, useRef, useState } from 'react';
import GraphCanvas from './components/GraphCanvas';
import { graphApi } from './lib/graphApi';
import { Minimap, ZoomControls } from './components/Minimap';
import { SidePanel, neighborInDirection } from './components/SidePanel';
import { FilterBar } from './components/Filters';
import { SearchModal } from './components/Search';
import { AddEdgeModal, AuthModal, NodeForm, NotificationsModal, ReviewQueue, SuggestModal } from './components/Forms';
import { JourneyBuilder, JourneyMenu, JourneyPlayer } from './components/Journeys';
import { ContextMenu, Lightbox, ListView, Onboarding } from './components/Extras';
import { Icon } from './components/ui';
import { backend } from './lib/backend';
import { actions, getState, setState, useStore } from './lib/store';
import type { Role } from './types';

// ---------------------------------------------------------------- URL <-> state

function routeFromHash() {
  // `#/node/<id>` in the app; `#node.<id>` from a shared artifact link, which only passes plain anchors.
  const [, kind, id, stop] = location.hash.includes('/') ? location.hash.split('/') : ['#', ...location.hash.slice(1).split('.')];
  const s = getState();
  if (kind === 'node' && id && s.db.nodes.some((n) => n.id === id)) {
    if (s.selectedId !== id) actions.select(decodeURIComponent(id));
  } else if (kind === 'journey' && id) {
    const i = stop ? Math.max(0, +stop - 1) : 0;
    if (s.journey?.id !== id || s.journey.index !== i) actions.startJourney(decodeURIComponent(id), i);
  }
}
const hashFor = () => {
  const s = getState();
  if (s.journey) return `#/journey/${s.journey.id}/${s.journey.index + 1}`;
  if (s.selectedId) return `#/node/${s.selectedId}`;
  return '';
};

export default function App() {
  const ready = useStore((s) => s.ready);
  const error = useStore((s) => s.error);
  const modal = useStore((s) => s.modal);
  const listView = useStore((s) => s.listView);
  const selectedId = useStore((s) => s.selectedId);
  const journey = useStore((s) => s.journey);
  const toastMsg = useStore((s) => s.toast);
  const [ctx, setCtx] = useState<{ id: string; x: number; y: number } | null>(null);

  useEffect(() => {
    actions.init();
  }, []);

  // Deep links in, state out.
  const wroteHash = useRef('');
  useEffect(() => {
    if (!ready) return;
    routeFromHash();
    const onHash = () => location.hash !== wroteHash.current && routeFromHash();
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, [ready]);
  useEffect(() => {
    if (!ready) return;
    const h = hashFor();
    if (h !== location.hash) {
      wroteHash.current = h;
      history.replaceState(null, '', h || location.pathname + location.search);
    }
  }, [ready, selectedId, journey]);

  // Keyboard shortcuts.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const s = getState();
      const typing = /input|textarea|select/i.test((e.target as HTMLElement)?.tagName) || (e.target as HTMLElement)?.isContentEditable;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        actions.open({ kind: 'search', mode: 'search' });
        return;
      }
      if (e.key === 'Escape') {
        if (ctx) return setCtx(null);
        if (s.modal) return s.modal.kind === 'notifications' ? (actions.markRead(), actions.close()) : actions.close();
        if (s.path) return setState({ path: null });
        if (s.selectedId) return actions.closePanel();
        if (s.journey) return actions.exitJourney();
        return;
      }
      if (typing || s.modal) return;
      if (s.journey && (e.key === 'ArrowRight' || e.key === 'ArrowLeft') && e.shiftKey) {
        actions.journeyStep(e.key === 'ArrowRight' ? 1 : -1);
        return;
      }
      const dir = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key];
      if (dir && s.selectedId) {
        e.preventDefault();
        const next = neighborInDirection(s.selectedId, dir[0], dir[1], graphApi.pos);
        if (next) actions.select(next);
      }
      if (e.key === '/' ) (e.preventDefault(), actions.open({ kind: 'search', mode: 'search' }));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [ctx]);

  if (!ready) return <div className="loading"><span className="logo">Cactus Jack Digital Archive</span></div>;

  return (
    <div className={`app ${selectedId ? 'has-panel' : ''} ${journey ? 'in-journey' : ''}`}>
      {error && <div className="banner">Couldn't reach the backend ({error}). Showing what we have.</div>}
      {listView ? <ListView /> : <GraphCanvas onNodeContext={(id, x, y) => setCtx({ id, x, y })} />}
      <TopBar />
      {!listView && (
        <>
          <Minimap />
          <ZoomControls />
          <button className="fab" onClick={() => actions.open({ kind: 'nodeForm' })} aria-label="Add a node" title="Add a node">
            <Icon name="plus" size={24} />
          </button>
        </>
      )}
      <JourneyPlayer />
      <SidePanel />
      {ctx && <ContextMenu {...ctx} onClose={() => setCtx(null)} />}
      {modal?.kind === 'search' && <SearchModal mode={modal.mode} />}
      {modal?.kind === 'auth' && <AuthModal reason={modal.reason} />}
      {modal?.kind === 'nodeForm' && <NodeForm key={modal.editId ?? 'new'} {...modal} />}
      {modal?.kind === 'addEdge' && <AddEdgeModal fromId={modal.fromId} />}
      {modal?.kind === 'suggest' && <SuggestModal nodeId={modal.nodeId} />}
      {modal?.kind === 'review' && <ReviewQueue />}
      {modal?.kind === 'journeys' && <JourneyMenu />}
      {modal?.kind === 'journeyBuilder' && <JourneyBuilder editId={modal.editId} />}
      {modal?.kind === 'lightbox' && <Lightbox src={modal.src} alt={modal.alt} />}
      {modal?.kind === 'notifications' && <NotificationsModal />}
      <Onboarding />
      {toastMsg && <div className="toast" role="status">{toastMsg}</div>}
    </div>
  );
}

function TopBar() {
  const user = useStore((s) => s.user);
  const myNodes = useStore((s) => s.myNodes);
  const listView = useStore((s) => s.listView);
  const pending = useStore((s) => s.db.review.filter((r) => r.status === 'pending').length);
  const unread = useStore((s) => s.db.notifications.filter((n) => n.userId === s.user?.id && !n.read).length);
  const [menu, setMenu] = useState(false);
  const isMac = /Mac|iPhone|iPad/.test(navigator.platform);

  return (
    <header className="topbar">
      <div className="brand">
        <button className="logo" onClick={() => (setState({ listView: false, path: null }), actions.closePanel(), actions.fit())} aria-label="Cactus Jack Digital Archive — reset view">
          Cactus Jack Digital Archive
        </button>
      </div>
      <FilterBar />
      <nav className="actions">
        <button className="pill glass" onClick={() => actions.open({ kind: 'search', mode: 'search' })} aria-label="Search">
          <Icon name="search" size={16} /><span className="hide-sm">Search</span><kbd className="hide-sm">{isMac ? '⌘' : 'Ctrl'} K</kbd>
        </button>
        <button className="pill glass" onClick={() => actions.open({ kind: 'journeys' })}><Icon name="route" size={16} /><span className="hide-sm">Journeys</span></button>
        <button className={`icon-btn glass ${listView ? 'on' : ''}`} onClick={() => setState({ listView: !listView })} aria-pressed={listView} aria-label="List view" title="List view">
          <Icon name="list" size={17} />
        </button>
        {user && (
          <button className={`icon-btn glass ${myNodes ? 'on' : ''}`} onClick={() => setState({ myNodes: !myNodes })} aria-pressed={myNodes} aria-label="My nodes" title="My nodes">
            <Icon name="layers" size={17} />
          </button>
        )}
        {user?.role === 'admin' && (
          <button className="icon-btn glass badge-wrap" onClick={() => actions.open({ kind: 'review' })} aria-label={`Review queue, ${pending} pending`} title="Review queue">
            <Icon name="inbox" size={17} />{pending > 0 && <b className="badge">{pending}</b>}
          </button>
        )}
        {user && (
          <button className="icon-btn glass badge-wrap" onClick={() => actions.open({ kind: 'notifications' })} aria-label={`Notifications, ${unread} unread`} title="Notifications">
            <Icon name="bell" size={17} />{unread > 0 && <b className="badge">{unread}</b>}
          </button>
        )}
        {user ? (
          <div className="account">
            <button className="avatar" onClick={() => setMenu(!menu)} aria-expanded={menu} aria-label="Account menu">{user.name[0]?.toUpperCase()}</button>
            {menu && (
              <div className="popover glass right" onMouseLeave={() => setMenu(false)}>
                <p><b>{user.name}</b><br /><small>{user.email} · {user.role}</small></p>
                {backend.mode === 'local' && (
                  <label>Demo role
                    <select value={user.role} onChange={(e) => actions.setRole(e.target.value as Role)}>
                      <option value="viewer">Viewer</option>
                      <option value="contributor">Contributor</option>
                      <option value="admin">Admin</option>
                    </select>
                  </label>
                )}
                <button className="btn sm block" onClick={() => (setMenu(false), actions.open({ kind: 'journeyBuilder' }))}>New journey</button>
                <button className="btn sm block" onClick={() => (setMenu(false), actions.signOut())}>Sign out</button>
              </div>
            )}
          </div>
        ) : (
          <button className="pill glass" onClick={() => actions.open({ kind: 'auth' })}><Icon name="user" size={16} /><span className="hide-sm">Sign in</span></button>
        )}
      </nav>
    </header>
  );
}
