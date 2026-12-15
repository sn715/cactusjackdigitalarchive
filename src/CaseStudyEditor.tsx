import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import type { CaseStudy, Link } from "./data/caseStudies";
import {
  archiveCategories,
  archiveYears,
} from "./data/archiveIndex";
import {
  ownEntryIds,
  saveStudy,
  uploadImage,
} from "./lib/editorApi";

// Adds community entries from the site. Anyone can add one, and the browser
// that added an entry can edit it later. Cactus Jack's own entries live in
// src/data/ and are edited in code.

type ImageSlot = { key: string; url?: string; file?: File; preview: string };

type StepDraft = {
  key: string;
  title: string;
  lesson: string;
  text: string;
  /** One per line: Label | https://url */
  sources: string;
  /** One per line: Label | https://url | note */
  learn: string;
  images: ImageSlot[];
};

type Draft = {
  id?: string;
  title: string;
  kind: string;
  years: string;
  discipline: string;
  artist: string;
  contributorName: string;
  contributorUrl: string;
  cover: ImageSlot | null;
  steps: StepDraft[];
};

let keyCounter = 0;
const nextKey = () => `k${(keyCounter += 1)}`;

const emptyStep = (): StepDraft => ({
  key: nextKey(),
  title: "",
  lesson: "",
  text: "",
  sources: "",
  learn: "",
  images: [],
});

const emptyDraft = (year?: number): Draft => ({
  title: "",
  kind: "",
  years: year ? String(year) : "",
  discipline: archiveCategories[0],
  artist: "",
  contributorName: "",
  contributorUrl: "",
  cover: null,
  steps: [emptyStep()],
});

const urlSlot = (url: string): ImageSlot => ({ key: nextKey(), url, preview: url });

const linkLine = (link: Link) =>
  [
    link.label,
    link.url ?? (link.note ? "" : undefined),
    link.note?.replace(/^[.,;:]\s*/, ""),
  ]
    .filter((part) => part !== undefined)
    .join(" | ");

function draftFromStudy(study: CaseStudy): Draft {
  const sources = study.sources ?? {};
  return {
    id: study.id,
    title: study.title,
    kind: study.kind,
    years: study.years.join(", "),
    discipline: study.discipline,
    artist: study.artist,
    contributorName: study.contributor?.name ?? "",
    contributorUrl: study.contributor?.url ?? "",
    cover: study.cover ? urlSlot(study.cover) : null,
    steps: (study.steps ?? []).map((step) => ({
      key: nextKey(),
      title: step.title,
      lesson: step.lesson,
      text: step.paragraphs.join("\n\n"),
      sources: step.cite
        .map((key) => sources[key])
        .filter(Boolean)
        .map(linkLine)
        .join("\n"),
      learn: step.learn.map(linkLine).join("\n"),
      images: step.images.map(urlSlot),
    })),
  };
}

/** "Label | url | note" → Link. The note reads straight after the label. */
function parseLinks(block: string, withNote: boolean): Link[] {
  return block
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [label, url, ...rest] = line.split("|").map((part) => part.trim());
      const link: Link = { label };
      if (url) link.url = url;
      const note = rest.join(" | ");
      if (withNote && note) {
        link.note = /^[.,;:(]/.test(note) ? note : `. ${note}`;
      }
      return link;
    });
}

const isWebUrl = (value: string) => {
  try {
    const { protocol } = new URL(value);
    return protocol === "https:" || protocol === "http:";
  } catch {
    return false;
  }
};

function validate(draft: Draft): string | null {
  if (!draft.title.trim()) return "Add a title.";
  if (!draft.kind.trim()) return "Add a kind (for example Film or Sneakers).";
  const years = parseYears(draft.years);
  if (!years.length) return "Add at least one year.";
  const [first, last] = [archiveYears[0], archiveYears[archiveYears.length - 1]];
  if (years.some((year) => year < first || year > last)) {
    return `Years must be between ${first} and ${last}.`;
  }
  if (years.length > 4) return "Use at most four years.";
  if (!draft.contributorName.trim()) return "Add your name or handle.";
  if (draft.contributorUrl.trim() && !isWebUrl(draft.contributorUrl.trim())) {
    return "Your link isn't a web address (start it with https://).";
  }
  if (!draft.cover) return "Add a cover image.";
  if (!draft.steps.length) return "Add at least one step.";
  for (const [index, step] of draft.steps.entries()) {
    const label = `Step ${index + 1}`;
    if (!step.title.trim()) return `${label} needs a title.`;
    if (!step.lesson.trim()) return `${label} needs a lesson ("How to …").`;
    if (!step.images.length) return `${label} needs at least one image.`;
    for (const link of [
      ...parseLinks(step.sources, false),
      ...parseLinks(step.learn, true),
    ]) {
      if (!link.label) return `${label} has a link line without a label.`;
      if (link.url && !isWebUrl(link.url)) {
        return `${label}: "${link.url}" isn't a web address (start it with https://).`;
      }
    }
  }
  return null;
}

const parseYears = (value: string) =>
  value
    .split(/[\s,/]+/)
    .map((part) => Number(part))
    .filter((year) => Number.isInteger(year) && year > 0);

const imageAspect = (src: string) =>
  new Promise<number>((resolve) => {
    const image = new Image();
    image.onload = () =>
      resolve(image.naturalWidth / Math.max(1, image.naturalHeight));
    image.onerror = () => resolve(1);
    image.src = src;
  });

type View = "list" | "form";

export default function CaseStudyEditor({
  studies,
  startYear,
  onChange,
  onClose,
}: {
  studies: CaseStudy[];
  /** Opens straight on a new entry for this year (from a + slot). */
  startYear?: number;
  onChange: (studies: CaseStudy[]) => void;
  onClose: () => void;
}) {
  const titleId = useId();
  const [ownIds, setOwnIds] = useState(ownEntryIds);
  const ownStudies = studies.filter((study) => ownIds.has(study.id));
  // Opens on a new entry, unless the visitor has entries of their own to
  // come back to (and didn't come from a year's + slot).
  const opensOnForm = startYear !== undefined || ownStudies.length === 0;
  const [view, setView] = useState<View>(opensOnForm ? "form" : "list");
  const [draft, setDraft] = useState<Draft | null>(() =>
    opensOnForm ? emptyDraft(startYear) : null,
  );
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const objectUrls = useRef<string[]>([]);

  useEffect(() => {
    // Escape closes, except mid-form, where it would throw away the draft.
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !busy && view !== "form") onClose();
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [busy, onClose, view]);

  useEffect(
    () => () => objectUrls.current.forEach((url) => URL.revokeObjectURL(url)),
    [],
  );

  const fail = (caught: unknown) => {
    setError(caught instanceof Error ? caught.message : String(caught));
  };

  const fileSlots = (files: FileList | null) =>
    [...(files ?? [])].map((file) => {
      const preview = URL.createObjectURL(file);
      objectUrls.current.push(preview);
      return { key: nextKey(), file, preview };
    });

  const updateDraft = (change: Partial<Draft>) =>
    setDraft((current) => (current ? { ...current, ...change } : current));

  const updateStep = (key: string, change: Partial<StepDraft>) =>
    setDraft((current) =>
      current
        ? {
            ...current,
            steps: current.steps.map((step) =>
              step.key === key ? { ...step, ...change } : step,
            ),
          }
        : current,
    );

  const moveStep = (index: number, offset: number) =>
    setDraft((current) => {
      if (!current) return current;
      const steps = [...current.steps];
      const target = index + offset;
      if (target < 0 || target >= steps.length) return current;
      [steps[index], steps[target]] = [steps[target], steps[index]];
      return { ...current, steps };
    });

  const save = async (event: FormEvent) => {
    event.preventDefault();
    if (!draft) return;
    const problem = validate(draft);
    if (problem) {
      setError(problem);
      return;
    }
    setError(null);

    try {
      // Upload new images first, in order, keeping already-uploaded URLs.
      const pending = [draft.cover!, ...draft.steps.flatMap((step) => step.images)]
        .filter((slot) => slot.file);
      const uploaded = new Map<string, string>();
      for (const [index, slot] of pending.entries()) {
        setBusy(`Uploading image ${index + 1} of ${pending.length}…`);
        uploaded.set(slot.key, await uploadImage(slot.file!));
      }
      const urlOf = (slot: ImageSlot) => slot.url ?? uploaded.get(slot.key)!;

      setBusy("Saving…");
      const coverAspect = await imageAspect(draft.cover!.preview);

      const sources: Record<string, Link> = {};
      const sourceKey = (link: Link) => {
        const existing = Object.entries(sources).find(
          ([, known]) => known.label === link.label && known.url === link.url,
        );
        if (existing) return existing[0];
        const key = `s${Object.keys(sources).length + 1}`;
        sources[key] = link;
        return key;
      };

      const study: Partial<CaseStudy> = {
        ...(draft.id ? { id: draft.id } : {}),
        title: draft.title.trim(),
        kind: draft.kind.trim(),
        years: parseYears(draft.years),
        discipline: draft.discipline,
        artist: draft.artist,
        contributor: {
          name: draft.contributorName.trim(),
          ...(draft.contributorUrl.trim()
            ? { url: draft.contributorUrl.trim() }
            : {}),
        },
        cover: urlOf(draft.cover!),
        coverAspect,
        steps: draft.steps.map((step) => ({
          title: step.title.trim(),
          lesson: step.lesson.trim(),
          paragraphs: step.text
            .split(/\n\s*\n/)
            .map((paragraph) => paragraph.trim())
            .filter(Boolean),
          cite: parseLinks(step.sources, false).map(sourceKey),
          learn: parseLinks(step.learn, true),
          images: step.images.map(urlOf),
        })),
      };
      study.sources = sources;
      study.sourceList = Object.keys(sources);

      const saved = await saveStudy(study);
      const others = studies.filter((existing) => existing.id !== saved.id);
      onChange([...others, saved]);
      setOwnIds(ownEntryIds());
      setNotice(
        draft.id
          ? `Saved “${saved.title}”.`
          : `“${saved.title}” is live. Find it in the Community view, in ${saved.years[0]}.`,
      );
      setDraft(null);
      setView("list");
    } catch (caught) {
      fail(caught);
    } finally {
      setBusy(null);
    }
  };

  const imagePicker = (
    label: string,
    slots: ImageSlot[],
    onPick: (slots: ImageSlot[]) => void,
    onRemove: (key: string) => void,
    multiple: boolean,
  ) => (
    <div className="archive-editor__images">
      {slots.map((slot, index) => (
        <figure key={slot.key}>
          <img src={slot.preview} alt="" />
          <button
            type="button"
            onClick={() => onRemove(slot.key)}
            aria-label={`Remove ${label.toLowerCase()} ${index + 1}`}
          >
            ×
          </button>
        </figure>
      ))}
      {(multiple || slots.length === 0) && (
        <label className="archive-editor__pick">
          <span>{slots.length ? "+ Add" : `+ ${label}`}</span>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
            multiple={multiple}
            onChange={(event) => {
              onPick(fileSlots(event.target.files));
              event.target.value = "";
            }}
          />
        </label>
      )}
    </div>
  );

  return (
    <div
      className="archive-editor"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
    >
      <div className="archive-editor__panel">
        <header className="archive-editor__header">
          <h2 id={titleId}>
            {view === "form"
              ? draft?.id
                ? "Edit entry"
                : "Add an entry"
              : "Your entries"}
          </h2>
          <button
            type="button"
            className="archive-editor__close"
            onClick={onClose}
            disabled={Boolean(busy)}
          >
            Close
          </button>
        </header>

        {error && (
          <p className="archive-editor__error" role="alert">
            {error}
          </p>
        )}
        {notice && !error && view !== "form" && (
          <p className="archive-editor__notice" role="status">
            {notice}
          </p>
        )}
        {busy && (
          <p className="archive-editor__status" role="status">
            {busy}
          </p>
        )}

        {view === "list" && (
          <div className="archive-editor__list">
            <button
              type="button"
              className="archive-editor__primary"
              onClick={() => {
                setError(null);
                setNotice(null);
                setDraft(emptyDraft());
                setView("form");
              }}
            >
              + Add an entry
            </button>
            {ownStudies.length === 0 ? (
              <p className="archive-editor__hint">
                Entries you add from this browser show up here, so you can edit them later.
              </p>
            ) : (
              <ul>
                {ownStudies.map((study) => (
                  <li key={study.id}>
                    {study.cover && <img src={study.cover} alt="" />}
                    <span>
                      <strong>{study.title}</strong>
                      {study.kind} · {study.years.join(" / ")}
                    </span>
                    <button
                      type="button"
                      disabled={Boolean(busy)}
                      onClick={() => {
                        setError(null);
                        setNotice(null);
                        setDraft(draftFromStudy(study));
                        setView("form");
                      }}
                    >
                      Edit
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {view === "form" && draft && (
          <form className="archive-editor__form" onSubmit={save} noValidate>
            <fieldset disabled={Boolean(busy)}>
              <div className="archive-editor__grid">
                <label className="archive-editor__wide">
                  Title
                  <input
                    autoFocus
                    value={draft.title}
                    onChange={(event) => updateDraft({ title: event.target.value })}
                  />
                </label>
                <label>
                  Kind
                  <input
                    placeholder="Film, Sneakers, Label…"
                    value={draft.kind}
                    onChange={(event) => updateDraft({ kind: event.target.value })}
                  />
                </label>
                <label>
                  Years
                  <input
                    placeholder="2019, 2025"
                    value={draft.years}
                    onChange={(event) => updateDraft({ years: event.target.value })}
                  />
                </label>
                <label>
                  Category
                  <select
                    value={draft.discipline}
                    onChange={(event) =>
                      updateDraft({ discipline: event.target.value })
                    }
                  >
                    {archiveCategories.map((category) => (
                      <option key={category}>{category}</option>
                    ))}
                  </select>
                </label>
                <label>
                  Your name or handle
                  <input
                    placeholder="Shown as “By …” on your entry"
                    autoComplete="name"
                    value={draft.contributorName}
                    onChange={(event) =>
                      updateDraft({ contributorName: event.target.value })
                    }
                  />
                </label>
                <label>
                  Your link (optional)
                  <input
                    type="url"
                    placeholder="https://instagram.com/…"
                    value={draft.contributorUrl}
                    onChange={(event) =>
                      updateDraft({ contributorUrl: event.target.value })
                    }
                  />
                </label>
              </div>

              <div className="archive-editor__field">
                <span>Cover image (also the tile on the archive)</span>
                {imagePicker(
                  "Cover",
                  draft.cover ? [draft.cover] : [],
                  ([slot]) => slot && updateDraft({ cover: slot }),
                  () => updateDraft({ cover: null }),
                  false,
                )}
              </div>

              <p className="archive-editor__hint">
                Text: leave a blank line between paragraphs. Wrap titles in
                *asterisks* for italics, and write [link text](https://…) for
                a link inside a paragraph. Sources and Resources links go one
                per line as <code>Label | https://…</code>; Resources lines can
                add <code>| a short note</code>.
              </p>

              {draft.steps.map((step, index) => (
                <section className="archive-editor__step" key={step.key}>
                  <header>
                    <h3>Step {String(index + 1).padStart(2, "0")}</h3>
                    <div>
                      <button
                        type="button"
                        onClick={() => moveStep(index, -1)}
                        disabled={index === 0}
                        aria-label={`Move step ${index + 1} up`}
                      >
                        ↑
                      </button>
                      <button
                        type="button"
                        onClick={() => moveStep(index, 1)}
                        disabled={index === draft.steps.length - 1}
                        aria-label={`Move step ${index + 1} down`}
                      >
                        ↓
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          updateDraft({
                            steps: draft.steps.filter((s) => s.key !== step.key),
                          })
                        }
                        disabled={draft.steps.length === 1}
                      >
                        Remove
                      </button>
                    </div>
                  </header>
                  <div className="archive-editor__grid">
                    <label>
                      Step title
                      <input
                        placeholder="Inspiration"
                        value={step.title}
                        onChange={(event) =>
                          updateStep(step.key, { title: event.target.value })
                        }
                      />
                    </label>
                    <label>
                      Lesson
                      <input
                        placeholder="How to gather inspiration for a film"
                        value={step.lesson}
                        onChange={(event) =>
                          updateStep(step.key, { lesson: event.target.value })
                        }
                      />
                    </label>
                    <label className="archive-editor__wide">
                      Text
                      <textarea
                        rows={6}
                        value={step.text}
                        onChange={(event) =>
                          updateStep(step.key, { text: event.target.value })
                        }
                      />
                    </label>
                    <label>
                      Sources
                      <textarea
                        rows={3}
                        placeholder="Complex | https://www.complex.com/…"
                        value={step.sources}
                        onChange={(event) =>
                          updateStep(step.key, { sources: event.target.value })
                        }
                      />
                    </label>
                    <label>
                      Resources
                      <textarea
                        rows={3}
                        placeholder="StudioBinder: Film Lookbooks | https://… | It covers…"
                        value={step.learn}
                        onChange={(event) =>
                          updateStep(step.key, { learn: event.target.value })
                        }
                      />
                    </label>
                  </div>
                  <div className="archive-editor__field">
                    <span>Images (top to bottom in the gallery)</span>
                    {imagePicker(
                      "Images",
                      step.images,
                      (slots) =>
                        updateStep(step.key, { images: [...step.images, ...slots] }),
                      (key) =>
                        updateStep(step.key, {
                          images: step.images.filter((slot) => slot.key !== key),
                        }),
                      true,
                    )}
                  </div>
                </section>
              ))}

              <button
                type="button"
                className="archive-editor__add-step"
                onClick={() => updateDraft({ steps: [...draft.steps, emptyStep()] })}
              >
                + Add step
              </button>

              <div className="archive-editor__actions">
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setDraft(null);
                    // A visitor with nothing saved has no list to go back to.
                    if (ownStudies.length === 0) onClose();
                    else setView("list");
                  }}
                >
                  Cancel
                </button>
                <button type="submit" className="archive-editor__primary">
                  {draft.id ? "Save changes" : "Add to archive"}
                </button>
              </div>
            </fieldset>
          </form>
        )}
      </div>
    </div>
  );
}
