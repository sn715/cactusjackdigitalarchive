import { useState } from 'react';
import { nodeImage } from '../lib/placeholder';
import { actions, canSee, useGraph, useStore } from '../lib/store';
import { Icon, Modal, NodePicker, Thumb } from './ui';
import { copyLink, shareUrl } from './SidePanel';

export function JourneyMenu() {
  const user = useStore((s) => s.user);
  const journeys = useStore((s) => s.db.journeys).filter((j) => canSee({ user }, j));
  const { byId } = useGraph();
  return (
    <Modal title="Journeys" wide>
      <p className="muted">Curated walks through the graph — like a guided tour or a playlist.</p>
      <div className="journey-grid">
        {journeys.map((j) => {
          const cover = byId.get(j.cover ?? j.stops[0]?.nodeId ?? '');
          const mine = user && j.ownerId === user.id;
          return (
            <article key={j.id} className="journey-card">
              <button className="jc-main" onClick={() => actions.startJourney(j.id)} aria-label={`Start journey ${j.title}`}>
                {cover && <img src={nodeImage(cover)} alt={cover.alt} />}
                <div className="jc-body">
                  <h3>{j.title}</h3>
                  <small>{j.curator} · {j.stops.length} stops</small>
                  <p>{j.description}</p>
                </div>
              </button>
              <div className="jc-foot">
                {j.visibility !== 'public' && <span className={`status ${j.visibility}`}>{j.visibility}</span>}
                <span className="grow" />
                <button className="btn sm ghost" onClick={async () => {
                  await copyLink(shareUrl(`#/journey/${j.id}`), 'Journey link copied');
                }}><Icon name="share" size={14} />Share</button>
                {mine && <button className="btn sm ghost" onClick={() => actions.open({ kind: 'journeyBuilder', editId: j.id })}>Edit</button>}
                {mine && j.visibility === 'private' && <button className="btn sm" onClick={() => actions.submit('journey', j.id)}>Submit</button>}
              </div>
            </article>
          );
        })}
        <button className="journey-card new" onClick={() => actions.requireUser('Sign in to build your own journey.') && actions.open({ kind: 'journeyBuilder' })}>
          <Icon name="plus" size={28} />
          <span>Build a journey</span>
        </button>
      </div>
    </Modal>
  );
}

export function JourneyPlayer() {
  const js = useStore((s) => s.journey);
  const journey = useStore((s) => s.db.journeys.find((j) => j.id === s.journey?.id));
  if (!js || !journey) return null;
  const n = journey.stops.length;
  return (
    <div className="journey-player glass" role="region" aria-label={`Journey: ${journey.title}`}>
      <div className="jp-head">
        <b>{journey.title}</b>
        <small>Stop {js.index + 1} of {n}</small>
        <span className="grow" />
        <button className="btn sm ghost" onClick={actions.exitJourney}>Exit</button>
      </div>
      <div className="progress" role="progressbar" aria-valuemin={1} aria-valuemax={n} aria-valuenow={js.index + 1}>
        {journey.stops.map((_, i) => (
          <button key={i} className={i <= js.index ? 'done' : ''} onClick={() => actions.startJourney(journey.id, i)} aria-label={`Go to stop ${i + 1}`} />
        ))}
      </div>
      <div className="jp-nav">
        <button className="btn" disabled={js.index === 0} onClick={() => actions.journeyStep(-1)}><Icon name="back" size={16} />Back</button>
        {js.index < n - 1 ? (
          <button className="btn primary" onClick={() => actions.journeyStep(1)}>Next<Icon name="fwd" size={16} /></button>
        ) : (
          <button className="btn primary" onClick={actions.exitJourney}>Finish</button>
        )}
      </div>
    </div>
  );
}

export function JourneyBuilder({ editId }: { editId?: string }) {
  const existing = useStore((s) => s.db.journeys.find((j) => j.id === editId));
  const user = useStore((s) => s.user)!;
  const { byId } = useGraph();
  const [title, setTitle] = useState(existing?.title ?? '');
  const [description, setDescription] = useState(existing?.description ?? '');
  const [curator, setCurator] = useState(existing?.curator ?? user.name);
  const [stops, setStops] = useState(existing?.stops ?? []);
  const [submit, setSubmit] = useState(false);
  const [err, setErr] = useState('');

  const move = (i: number, d: number) => {
    const next = [...stops];
    [next[i], next[i + d]] = [next[i + d], next[i]];
    setStops(next);
  };

  const save = async () => {
    if (!title.trim()) return setErr('Give your journey a title.');
    if (stops.length < 2) return setErr('Add at least two stops.');
    const id = await actions.saveJourney(
      { id: existing?.id, title: title.trim(), description: description.trim(), curator: curator.trim() || user.name, cover: stops[0].nodeId, stops },
      submit,
    );
    if (id) actions.startJourney(id);
  };

  return (
    <Modal title={existing ? 'Edit journey' : 'Build a journey'} wide>
      <div className="form">
        <div className="row">
          <label>Title<input value={title} onChange={(e) => setTitle(e.target.value)} autoFocus /></label>
          <label>Curator<input value={curator} onChange={(e) => setCurator(e.target.value)} /></label>
        </div>
        <label>Description<textarea rows={2} value={description} onChange={(e) => setDescription(e.target.value)} /></label>
        <fieldset>
          <legend>Stops, in order</legend>
          <ol className="stops">
            {stops.map((s, i) => {
              const n = byId.get(s.nodeId);
              return (
                <li key={s.nodeId + i}>
                  <div className="stop-head">
                    <span className="num">{i + 1}</span>
                    {n && <Thumb node={n} size={32} />}
                    <b>{n?.title ?? s.nodeId}</b>
                    <span className="grow" />
                    <button className="icon-btn sm" disabled={i === 0} onClick={() => move(i, -1)} aria-label="Move up"><Icon name="up" size={14} /></button>
                    <button className="icon-btn sm" disabled={i === stops.length - 1} onClick={() => move(i, 1)} aria-label="Move down"><Icon name="down" size={14} /></button>
                    <button className="icon-btn sm" onClick={() => setStops(stops.filter((_, j) => j !== i))} aria-label="Remove stop"><Icon name="trash" size={14} /></button>
                  </div>
                  <textarea rows={2} value={s.note} placeholder="Curator's note for this stop"
                    onChange={(e) => setStops(stops.map((x, j) => (j === i ? { ...x, note: e.target.value } : x)))} aria-label={`Note for stop ${i + 1}`} />
                </li>
              );
            })}
          </ol>
          <NodePicker value={null} onChange={(id) => id && setStops([...stops, { nodeId: id, note: '' }])} placeholder="Add a stop — search nodes…" />
        </fieldset>
        {err && <p className="error" role="alert">{err}</p>}
        <footer className="form-foot">
          {existing?.visibility !== 'public' && (
            <label className="check"><input type="checkbox" checked={submit} onChange={(e) => setSubmit(e.target.checked)} />Submit for public review</label>
          )}
          <span className="grow" />
          <button className="btn" onClick={actions.close}>Cancel</button>
          <button className="btn primary" onClick={save}>Save & play</button>
        </footer>
      </div>
    </Modal>
  );
}
