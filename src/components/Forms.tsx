import { useState } from 'react';
import { CATEGORIES, NODE_TYPES, REL_TYPES, type Category, type NodeType, type RelType } from '../types';
import { nodeImage, placeholderImage, processUpload } from '../lib/placeholder';
import { backend } from '../lib/backend';
import { actions, canDraft, toast, useGraph, useStore } from '../lib/store';
import { CatChip, Icon, Modal, NodePicker, Thumb } from './ui';

type LinkDraft = { otherId: string | null; type: RelType; outgoing: boolean; note: string };

export function NodeForm({ editId, connectTo, approveReviewId }: { editId?: string; connectTo?: string; approveReviewId?: string }) {
  const existing = useStore((s) => (editId ? s.db.nodes.find((n) => n.id === editId) : undefined));
  const user = useStore((s) => s.user);
  // Visitors without a contributor account can propose a node; it goes straight to review instead of a private draft.
  const drafts = useStore((s) => canDraft(s.user));
  const connectedTo = useStore((s) => (connectTo ? s.db.nodes.find((n) => n.id === connectTo) : undefined));
  const [title, setTitle] = useState(existing?.title ?? '');
  const [type, setType] = useState<NodeType>(existing?.type ?? 'Work');
  const [cats, setCats] = useState<Category[]>(existing?.categories ?? []);
  const [yearStart, setYearStart] = useState(existing?.yearStart?.toString() ?? '');
  const [yearEnd, setYearEnd] = useState(existing?.yearEnd && existing.yearEnd < 9999 ? existing.yearEnd.toString() : '');
  const [short, setShort] = useState(existing?.short ?? '');
  const [long, setLong] = useState(existing?.long ?? '');
  const [sources, setSources] = useState(existing?.sources.map((s) => `${s.label} | ${s.url}`).join('\n') ?? '');
  const [tags, setTags] = useState(existing?.tags.join(', ') ?? '');
  const [img, setImg] = useState<{ full: string; thumb?: string }>({ full: existing?.image ?? '', thumb: existing?.thumb });
  const [alt, setAlt] = useState(existing?.image ? existing.alt : '');
  const [links, setLinks] = useState<LinkDraft[]>(
    connectTo ? [{ otherId: connectTo, type: 'Inspired by', outgoing: true, note: '' }] : [],
  );
  const [submit, setSubmit] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const onFile = async (f?: File) => {
    if (!f) return;
    if (!f.type.startsWith('image/')) return setErr('Please choose an image file.');
    try {
      const { full, thumb } = await processUpload(f);
      setImg({ full, thumb });
      setErr('');
    } catch {
      setErr("Couldn't read that image.");
    }
  };

  const save = async () => {
    if (!title.trim()) return setErr('Title is required.');
    if (!cats.length) return setErr('Pick at least one category.');
    if (!img.full) return setErr('An image is required.');
    if (!alt.trim()) return setErr('Alt text is required so screen-reader users know what the image shows.');
    if (links.some((l) => !l.otherId)) return setErr('Choose a node for every connection, or remove the empty row.');
    setBusy(true);
    const id = await actions.saveNode(
      {
        id: existing?.id,
        title: title.trim(),
        type,
        categories: cats,
        yearStart: yearStart ? +yearStart : undefined,
        yearEnd: yearEnd ? +yearEnd : undefined,
        image: img.full,
        thumb: img.thumb,
        alt: alt.trim(),
        short: short.trim(),
        long: long.trim(),
        sources: sources.split('\n').map((l) => l.trim()).filter(Boolean).map((l) => {
          const [a, b] = l.split('|').map((x) => x.trim());
          return b ? { label: a, url: b } : { label: new URL(a, location.href).hostname, url: a };
        }),
        tags: tags.split(',').map((t) => t.trim()).filter(Boolean),
      },
      links.map((l) => ({ ...l, otherId: l.otherId! })),
      submit,
    );
    setBusy(false);
    if (!id) return;
    if (approveReviewId) await actions.resolve(approveReviewId, true);
    actions.close();
    if (!drafts) return; // a proposal stays hidden until approved, so there is nothing to show yet
    if (!existing && !submit) toast('Saved privately — only you can see it');
    else if (existing && !approveReviewId) toast('Saved');
    actions.select(id);
  };

  const preview = img.full || placeholderImage({ id: 'preview', title: title || '?', categories: cats.length ? cats : ['Art'], type });

  return (
    <Modal title={approveReviewId ? 'Edit & approve' : existing ? `Edit “${existing.title}”` : connectedTo ? `Add a node connected to “${connectedTo.title}”` : 'Add a node'} wide>
      <form className="form" onSubmit={(e) => (e.preventDefault(), save())}>
        <div className="form-grid">
          <div className="upload">
            <label className="drop" onDragOver={(e) => e.preventDefault()} onDrop={(e) => (e.preventDefault(), onFile(e.dataTransfer.files[0]))}>
              <img src={preview} alt="" />
              <span>{img.full ? 'Replace image' : 'Upload image (required)'}</span>
              <input type="file" accept="image/*" onChange={(e) => onFile(e.target.files?.[0])} />
            </label>
            <label>Alt text <em>required</em>
              <input value={alt} onChange={(e) => setAlt(e.target.value)} placeholder="Describe what the image shows" />
            </label>
            {!img.full && (
              <button type="button" className="btn sm" onClick={() => {
                setImg({ full: placeholderImage({ id: title || 'x', title: title || '?', categories: cats.length ? cats : ['Art'], type }) });
                setAlt(alt || `Placeholder artwork for ${title || 'this node'}`);
              }}>Use a placeholder for now</button>
            )}
          </div>
          <div className="fields">
            <label>Title<input value={title} onChange={(e) => setTitle(e.target.value)} autoFocus /></label>
            <div className="row">
              <label>Type
                <select value={type} onChange={(e) => setType(e.target.value as NodeType)}>
                  {NODE_TYPES.map((t) => <option key={t}>{t}</option>)}
                </select>
              </label>
              <label>Year<input inputMode="numeric" value={yearStart} onChange={(e) => setYearStart(e.target.value.replace(/[^\d-]/g, ''))} placeholder="1985" /></label>
              <label>Until<input inputMode="numeric" value={yearEnd} onChange={(e) => setYearEnd(e.target.value.replace(/[^\d-]/g, ''))} placeholder="optional" /></label>
            </div>
            <fieldset><legend>Categories</legend>
              <div className="chips">{CATEGORIES.map((c) => (
                <CatChip key={c} c={c} active={cats.includes(c)} onClick={() => setCats(cats.includes(c) ? cats.filter((x) => x !== c) : [...cats, c])} />
              ))}</div>
            </fieldset>
            <label>Short description <em>one line, shown on hover</em>
              <input value={short} maxLength={140} onChange={(e) => setShort(e.target.value)} /></label>
          </div>
        </div>
        <label>Long description
          <textarea rows={5} value={long} onChange={(e) => setLong(e.target.value)} placeholder="A few paragraphs. Blank lines separate paragraphs." /></label>
        <div className="row">
          <label>Source links <em>one per line — “Label | URL” or just a URL</em>
            <textarea rows={3} value={sources} onChange={(e) => setSources(e.target.value)} placeholder="Wikipedia | https://…" /></label>
          <label>Tags <em>comma separated</em>
            <textarea rows={3} value={tags} onChange={(e) => setTags(e.target.value)} placeholder="sneakers, houston" /></label>
        </div>

        {!existing && (
          <fieldset className="links">
            <legend>Connections</legend>
            {links.map((l, i) => (
              <LinkRow key={i} draft={l} onChange={(d) => setLinks(links.map((x, j) => (j === i ? d : x)))}
                onRemove={() => setLinks(links.filter((_, j) => j !== i))} thisLabel={title || 'This node'} />
            ))}
            <button type="button" className="btn sm" onClick={() => setLinks([...links, { otherId: null, type: 'Inspired by', outgoing: true, note: '' }])}>
              <Icon name="plus" size={14} />Add connection
            </button>
          </fieldset>
        )}

        {err && <p className="error" role="alert">{err}</p>}
        <footer className="form-foot">
          {!existing && drafts && (
            <label className="check">
              <input type="checkbox" checked={submit} onChange={(e) => setSubmit(e.target.checked)} />
              Submit for public review now <em>(otherwise only you can see it)</em>
            </label>
          )}
          {!existing && !drafts && <p className="muted small">An admin reviews every new node before it appears on the map.</p>}
          <span className="grow" />
          <button type="button" className="btn" onClick={actions.close}>Cancel</button>
          <button className="btn primary" disabled={busy}>
            {busy ? 'Saving…' : approveReviewId ? 'Save & approve' : existing ? 'Save' : drafts ? 'Create node' : 'Send for review'}
          </button>
        </footer>
        {user?.role === 'admin' && existing && existing.visibility !== 'public' && !approveReviewId && (
          <p className="muted">Admins: use the review queue to publish.</p>
        )}
      </form>
    </Modal>
  );
}

function LinkRow({ draft, onChange, onRemove, thisLabel, fixedOther }: {
  draft: LinkDraft; onChange: (d: LinkDraft) => void; onRemove?: () => void; thisLabel: string; fixedOther?: boolean;
}) {
  return (
    <div className="link-row">
      <div className="link-sentence">
        <select value={draft.outgoing ? 'out' : 'in'} onChange={(e) => onChange({ ...draft, outgoing: e.target.value === 'out' })} aria-label="Direction">
          <option value="out">{thisLabel.slice(0, 24)} →</option>
          <option value="in">← {thisLabel.slice(0, 24)}</option>
        </select>
        <select value={draft.type} onChange={(e) => onChange({ ...draft, type: e.target.value as RelType })} aria-label="Relationship">
          {REL_TYPES.map((t) => <option key={t}>{t}</option>)}
        </select>
        {!fixedOther && <NodePicker value={draft.otherId} onChange={(id) => onChange({ ...draft, otherId: id })} placeholder="Pick a node…" />}
        {onRemove && <button type="button" className="icon-btn sm" onClick={onRemove} aria-label="Remove connection"><Icon name="trash" size={14} /></button>}
      </div>
      <p className="muted small">
        Reads as: <b>{draft.outgoing ? thisLabel : 'the other node'}</b> {draft.type.toLowerCase()} <b>{draft.outgoing ? 'the other node' : thisLabel}</b>
      </p>
      <input value={draft.note} onChange={(e) => onChange({ ...draft, note: e.target.value })} placeholder="One-line note, e.g. “Off-White × Nike ‘The Ten’, 2017”" aria-label="Connection note" />
    </div>
  );
}

export function AddEdgeModal({ fromId }: { fromId: string }) {
  const { byId } = useGraph();
  const drafts = useStore((s) => canDraft(s.user));
  const from = byId.get(fromId);
  const [draft, setDraft] = useState<LinkDraft>({ otherId: null, type: 'Inspired by', outgoing: true, note: '' });
  const [submit, setSubmit] = useState(false);
  if (!from) return null;
  const save = async () => {
    if (!draft.otherId) return;
    await actions.addEdge(
      { source: draft.outgoing ? fromId : draft.otherId, target: draft.outgoing ? draft.otherId : fromId, type: draft.type, note: draft.note.trim() },
      submit,
    );
    actions.close();
  };
  return (
    <Modal title="Add a connection">
      <div className="form">
        <div className="picker-selected"><Thumb node={from} size={28} /><span>{from.title}</span></div>
        <LinkRow draft={draft} onChange={setDraft} thisLabel={from.title} />
        {drafts && (
          <button type="button" className="btn sm ghost" onClick={() => (actions.close(), actions.open({ kind: 'nodeForm', connectTo: fromId }))}>
            Or create a new node connected to {from.title} →
          </button>
        )}
        {!drafts && <p className="muted small">An admin reviews every new connection before it appears on the map.</p>}
        <footer className="form-foot">
          {drafts && <label className="check"><input type="checkbox" checked={submit} onChange={(e) => setSubmit(e.target.checked)} />Submit for public review</label>}
          <span className="grow" />
          <button className="btn" onClick={actions.close}>Cancel</button>
          <button className="btn primary" disabled={!draft.otherId} onClick={save}>{drafts ? 'Add connection' : 'Send for review'}</button>
        </footer>
      </div>
    </Modal>
  );
}

export function SuggestModal({ nodeId }: { nodeId: string }) {
  const node = useStore((s) => s.db.nodes.find((n) => n.id === nodeId));
  const [text, setText] = useState('');
  if (!node) return null;
  return (
    <Modal title={`Suggest an edit to “${node.title}”`}>
      <div className="form">
        <p className="muted">Spotted a wrong date, a missing influence or a better image? Describe it and an admin will review it.</p>
        <textarea rows={6} autoFocus value={text} onChange={(e) => setText(e.target.value)} aria-label="Your suggestion" />
        <footer className="form-foot">
          <span className="grow" />
          <button className="btn" onClick={actions.close}>Cancel</button>
          <button className="btn primary" disabled={!text.trim()} onClick={async () => (await actions.suggestEdit(nodeId, text.trim()), actions.close())}>Send suggestion</button>
        </footer>
      </div>
    </Modal>
  );
}

export function ReviewQueue() {
  const db = useStore((s) => s.db);
  const [rejecting, setRejecting] = useState<string | null>(null);
  const [reason, setReason] = useState('');
  const [showDone, setShowDone] = useState(false);
  const items = db.review.filter((r) => (showDone ? r.status !== 'pending' : r.status === 'pending')).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const node = (id: string) => db.nodes.find((n) => n.id === id);

  return (
    <Modal title="Review queue" wide>
      <div className="tabs">
        <button className={!showDone ? 'on' : ''} onClick={() => setShowDone(false)}>Pending ({db.review.filter((r) => r.status === 'pending').length})</button>
        <button className={showDone ? 'on' : ''} onClick={() => setShowDone(true)}>Resolved</button>
      </div>
      {!items.length && <p className="muted empty">{showDone ? 'Nothing resolved yet.' : 'All clear — nothing waiting for review.'}</p>}
      <ul className="review-list">
        {items.map((r) => {
          let body: React.ReactNode = null;
          if (r.kind === 'node') {
            const n = node(r.targetId);
            body = n && (
              <div className="rv-node">
                <img src={nodeImage(n)} alt={n.alt} />
                <div><b>{n.title}</b><small>{n.type} · {n.categories.join(', ')} · {n.yearStart ?? 'no year'}</small><p>{n.short}</p>
                  <small>{db.edges.filter((e) => e.source === n.id || e.target === n.id).length} connection(s) · alt: “{n.alt}”</small></div>
              </div>
            );
          } else if (r.kind === 'edge') {
            const e = db.edges.find((x) => x.id === r.targetId);
            body = e && <p><b>{node(e.source)?.title}</b> <em>{e.type.toLowerCase()}</em> <b>{node(e.target)?.title}</b>{e.note && <><br /><small>{e.note}</small></>}</p>;
          } else if (r.kind === 'journey') {
            const j = db.journeys.find((x) => x.id === r.targetId);
            body = j && <p><b>{j.title}</b> by {j.curator} · {j.stops.length} stops<br /><small>{j.stops.map((s) => node(s.nodeId)?.title).join(' → ')}</small></p>;
          } else {
            body = <p>On <b>{node(r.targetId)?.title}</b>: “{r.message}”</p>;
          }
          return (
            <li key={r.id} className="review-item glass">
              <header><span className={`kind ${r.kind}`}>{r.kind}</span><small>from {r.submitterName} · {new Date(r.createdAt).toLocaleDateString()}</small>
                {r.status !== 'pending' && <span className={`status ${r.status}`}>{r.status}{r.reason ? `: ${r.reason}` : ''}</span>}</header>
              {body ?? <p className="muted">This item no longer exists.</p>}
              {r.status === 'pending' && (
                rejecting === r.id ? (
                  <div className="reject">
                    <input autoFocus value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Reason (sent to the submitter)" aria-label="Rejection reason" />
                    <button className="btn" onClick={() => setRejecting(null)}>Cancel</button>
                    <button className="btn danger" disabled={!reason.trim()} onClick={async () => (await actions.resolve(r.id, false, reason.trim()), setRejecting(null), setReason(''))}>Reject</button>
                  </div>
                ) : (
                  <div className="rv-actions">
                    {r.kind === 'node' && <button className="btn sm" onClick={() => actions.open({ kind: 'nodeForm', editId: r.targetId, approveReviewId: r.id })}>Edit before approving</button>}
                    {(r.kind === 'node' || r.kind === 'suggestion') && <button className="btn sm" onClick={() => (actions.close(), actions.select(r.targetId))}>View on graph</button>}
                    <span className="grow" />
                    <button className="btn sm danger" onClick={() => setRejecting(r.id)}>Reject</button>
                    <button className="btn sm primary" onClick={() => actions.resolve(r.id, true)}>{r.kind === 'suggestion' ? 'Accept' : 'Approve'}</button>
                  </div>
                )
              )}
            </li>
          );
        })}
      </ul>
    </Modal>
  );
}

export function AuthModal({ reason }: { reason?: string }) {
  const [email, setEmail] = useState('');
  const [msg, setMsg] = useState('');
  return (
    <Modal title="Sign in">
      <div className="form auth">
        {reason && <p>{reason}</p>}
        <p className="muted">Browsing, search, filters and journeys never need an account. Sign in to add nodes, links and journeys.</p>
        <button className="btn block google" onClick={async () => setMsg((await actions.signInGoogle()) ?? '')}>
          <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>
          Continue with Google
        </button>
        <div className="or"><span>or</span></div>
        <form onSubmit={async (e) => (e.preventDefault(), setMsg((await actions.signInEmail(email.trim())) ?? ''))}>
          <label>Email<input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@school.edu" /></label>
          <button className="btn primary block">Continue with email</button>
        </form>
        {msg && <p className="muted" role="status">{msg}</p>}
        {backend.mode === 'local' && (
          <p className="muted small">Demo mode: accounts live in this browser only. Connect Supabase in <code>.env</code> for real email and Google sign-in.</p>
        )}
      </div>
    </Modal>
  );
}

export function NotificationsModal() {
  const user = useStore((s) => s.user);
  const list = useStore((s) => s.db.notifications).filter((n) => n.userId === user?.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return (
    <Modal title="Notifications" onClose={() => (actions.markRead(), actions.close())}>
      {!list.length && <p className="muted empty">No notifications yet. You'll hear here when something you submitted is reviewed.</p>}
      <ul className="notes">
        {list.map((n) => <li key={n.id} className={n.read ? '' : 'unread'}>{n.text}<small>{new Date(n.createdAt).toLocaleString()}</small></li>)}
      </ul>
    </Modal>
  );
}
