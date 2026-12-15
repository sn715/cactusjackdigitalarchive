import {
  Fragment,
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { ScrambleText } from "./ScrambleText";
import type { CaseStudy, Link } from "./data/caseStudies";

// The detail view from the Figma source (gallery left, copy right), driven by a
// case study: whichever image sits nearest the focus line picks the copy shown
// on the right. Sections run: overview (cover) → each step → sources.

const FOCUS_LINE = 0.48;

type Section =
  | { kind: "overview"; images: string[] }
  | { kind: "step"; step: number; images: string[] }
  | { kind: "sources"; images: string[] };

const pad = (n: number) => String(n).padStart(2, "0");

/** *Asterisks* mark titles to set in italics. */
function italics(text: string, keyPrefix: string): ReactNode[] {
  return text
    .split(/\*([^*]+)\*/)
    .map((part, index) =>
      index % 2 ? <em key={`${keyPrefix}-${index}`}>{part}</em> : part,
    );
}

/** Only web links are rendered as links (never javascript: and the like),
 *  since entries can now come from the site. */
function safeHref(url: string | undefined) {
  if (!url) return undefined;
  try {
    const { protocol } = new URL(url);
    return protocol === "https:" || protocol === "http:" ? url : undefined;
  } catch {
    return undefined;
  }
}

/** [Text](url) becomes a link that shows only its text. */
function rich(text: string): ReactNode {
  const parts = text.split(/\[([^\]]+)\]\(([^)\s]+)\)/);
  const nodes: ReactNode[] = [];
  for (let index = 0; index < parts.length; index += 3) {
    nodes.push(...italics(parts[index], String(index)));
    if (index + 2 < parts.length) {
      const href = safeHref(parts[index + 2]);
      nodes.push(
        href ? (
          <a key={`link-${index}`} href={href} target="_blank" rel="noreferrer">
            {parts[index + 1]}
          </a>
        ) : (
          parts[index + 1]
        ),
      );
    }
  }
  return nodes;
}

function LinkText({ link }: { link: Link }) {
  const href = safeHref(link.url);
  return href ? (
    <a href={href} target="_blank" rel="noreferrer">
      {link.label}
    </a>
  ) : (
    <span>{link.label}</span>
  );
}

function Heading({
  overline,
  title,
  animate,
}: {
  overline: string;
  title: string;
  animate: boolean;
}) {
  return animate ? (
    <>
      <p className="archive-detail__overline" aria-label={overline}>
        <ScrambleText text={overline} delay={120} />
      </p>
      <h2 aria-label={title}>
        <ScrambleText text={title} delay={200} />
      </h2>
    </>
  ) : (
    <>
      <p className="archive-detail__overline">{overline}</p>
      <h2>{title}</h2>
    </>
  );
}

function PanelCopy({
  study,
  section,
  index,
  onJump,
  animate,
}: {
  study: CaseStudy;
  section: Section;
  index: number;
  onJump: (section: number) => void;
  animate: boolean;
}) {
  const steps = study.steps ?? [];
  const sources = study.sources ?? {};
  if (section.kind === "overview") {
    return (
      <>
        <Heading animate={animate} overline="Explore" title={study.title} />
        <p className="archive-detail__meta">
          {study.kind} · {study.years.join(" / ")}
        </p>
        {study.contributor && (
          <p className="archive-detail__credit">
            By{" "}
            <LinkText
              link={{ label: study.contributor.name, url: study.contributor.url }}
            />
          </p>
        )}
        <span className="archive-detail__rule" aria-hidden="true" />
        <ol className="archive-detail__steps">
          {steps.map((step, stepIndex) => (
            <li key={step.title}>
              <button type="button" onClick={() => onJump(stepIndex + 1)}>
                <span>{pad(stepIndex + 1)}</span>
                {step.title}
              </button>
            </li>
          ))}
        </ol>
        <p className="archive-detail__hint">Scroll the images ↓</p>
      </>
    );
  }

  if (section.kind === "sources") {
    return (
      <>
        <Heading animate={animate} overline="Sources" title={study.title} />
        <span className="archive-detail__rule" aria-hidden="true" />
        <ul className="archive-detail__sources">
          {(study.sourceList ?? Object.keys(sources)).map((key) => (
            <li key={key}>
              <LinkText link={sources[key]} />
            </li>
          ))}
        </ul>
      </>
    );
  }

  const step = steps[section.step];
  return (
    <>
      <Heading
        animate={animate}
        overline={`${pad(section.step + 1)} / ${pad(steps.length)}`}
        title={step.title}
      />
      <p className="archive-detail__meta">→ {step.lesson}</p>
      <span className="archive-detail__rule" aria-hidden="true" />
      {step.paragraphs.map((paragraph) => (
        <p key={paragraph}>{rich(paragraph)}</p>
      ))}
      {step.cite.length > 0 && (
        <p className="archive-detail__cite">
          (
          {step.cite.map((key, citeIndex) => (
            <Fragment key={key}>
              {citeIndex > 0 && ", "}
              <LinkText link={sources[key] ?? { label: key }} />
            </Fragment>
          ))}
          )
        </p>
      )}
      {step.learn.length > 0 && (
        <div className="archive-detail__learn">
          <p className="archive-detail__overline">Resources</p>
          <ul>
            {step.learn.map((item) => (
              <li key={item.label}>
                <LinkText link={item} />
                {item.note && <span>{rich(item.note)}</span>}
              </li>
            ))}
          </ul>
        </div>
      )}
      <span className="sr-only">Section {index + 1}</span>
    </>
  );
}

export default function CaseStudyDetail({
  study,
  onClose,
}: {
  study: CaseStudy;
  onClose: () => void;
}) {
  const steps = study.steps ?? [];
  const sections: Section[] = [
    { kind: "overview", images: study.cover ? [study.cover] : [] },
    ...steps.map(
      (step, index): Section => ({ kind: "step", step: index, images: step.images }),
    ),
    { kind: "sources", images: [] },
  ];
  const galleryImages = sections.flatMap((section) => section.images);
  const lastSection = sections.length - 1;

  const [isClosing, setIsClosing] = useState(false);
  const [activeSection, setActiveSection] = useState(0);
  const [ambientLayers, setAmbientLayers] = useState<{
    current: number;
    previous: number | null;
    revision: number;
  }>({ current: 0, previous: null, revision: 0 });

  const smoothScroll = useRef<{
    element: HTMLElement | null;
    target: number;
    frame: number;
  }>({ element: null, target: 0, frame: 0 });

  const detailLayoutRef = useRef<HTMLDivElement>(null);
  const detailGalleryRef = useRef<HTMLDivElement>(null);
  const informationRef = useRef<HTMLElement>(null);
  const closeTimer = useRef<number | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const isPhone = () => window.matchMedia("(max-width: 640px)").matches;
  const scroller = () =>
    isPhone() ? detailLayoutRef.current : detailGalleryRef.current;

  const closeDetail = useCallback(() => {
    if (closeTimer.current) return;
    setIsClosing(true);
    window.cancelAnimationFrame(smoothScroll.current.frame);
    closeTimer.current = window.setTimeout(
      () => onCloseRef.current(),
      760,
    );
  }, []);

  useEffect(() => {
    const closeOnEscape = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") closeDetail();
    };

    window.addEventListener("keydown", closeOnEscape);
    return () => {
      window.removeEventListener("keydown", closeOnEscape);
      if (closeTimer.current) {
        window.clearTimeout(closeTimer.current);
      }
    };
  }, [closeDetail]);

  const easeTo = (element: HTMLElement, target: number) => {
    const scroll = smoothScroll.current;
    if (scroll.element !== element) {
      window.cancelAnimationFrame(scroll.frame);
      scroll.element = element;
      scroll.frame = 0;
    }
    scroll.target = Math.max(
      0,
      Math.min(element.scrollHeight - element.clientHeight, target),
    );

    if (scroll.frame) return;

    const easeToTarget = () => {
      if (!scroll.element) return;
      const distance = scroll.target - scroll.element.scrollTop;

      if (Math.abs(distance) > 0.15) {
        scroll.element.scrollTop += distance * 0.105;
        scroll.frame = window.requestAnimationFrame(easeToTarget);
      } else {
        scroll.element.scrollTop = scroll.target;
        scroll.frame = 0;
      }
    };

    scroll.frame = window.requestAnimationFrame(easeToTarget);
  };

  const slowDetailScroll = (event: globalThis.WheelEvent) => {
    // Long step copy can overflow the panel; let the panel scroll itself.
    const information = informationRef.current;
    if (
      !isPhone() &&
      information &&
      information.contains(event.target as Node) &&
      information.scrollHeight > information.clientHeight
    ) {
      return;
    }

    const element = scroller();
    if (!element || element.scrollHeight <= element.clientHeight) {
      return;
    }

    event.preventDefault();

    const deltaUnit =
      event.deltaMode === 1
        ? 16
        : event.deltaMode === 2
          ? element.clientHeight
          : 1;
    const input = event.deltaY * deltaUnit;
    const scroll = smoothScroll.current;

    if (scroll.element !== element) {
      scroll.target = element.scrollTop;
    }

    const currentDirection = Math.sign(
      scroll.target - element.scrollTop,
    );
    const inputDirection = Math.sign(input);

    if (currentDirection && currentDirection !== inputDirection) {
      scroll.target =
        element.scrollTop + (scroll.target - element.scrollTop) * 0.2;
    }

    easeTo(element, scroll.target + input * 0.72);
  };

  /** Scroll the gallery until a section's first image sits on the focus line. */
  const jumpToSection = (section: number) => {
    const element = scroller();
    const target = element?.querySelector<HTMLElement>(
      `[data-section="${section}"]`,
    );
    if (!element || !target) return;

    const bounds = target.getBoundingClientRect();
    const offset =
      bounds.top +
      bounds.height / 2 -
      window.innerHeight * FOCUS_LINE;
    smoothScroll.current.target = element.scrollTop;
    easeTo(element, element.scrollTop + offset);
  };

  useEffect(() => {
    const layout = detailLayoutRef.current;
    if (!layout) return;

    layout.addEventListener("wheel", slowDetailScroll, {
      passive: false,
    });

    return () => {
      layout.removeEventListener("wheel", slowDetailScroll);
      window.cancelAnimationFrame(smoothScroll.current.frame);
    };
  }, []);

  useEffect(() => {
    const gallery = detailGalleryRef.current;
    const layout = detailLayoutRef.current;
    if (!gallery || !layout) return;

    let frame = 0;
    let switchTimer = 0;
    let pendingIndex = 0;
    let lastSwitchTime = 0;

    const switchAmbientImage = (index: number) => {
      lastSwitchTime = performance.now();
      setAmbientLayers((current) =>
        current.current === index
          ? current
          : {
              current: index,
              previous: current.current,
              revision: current.revision + 1,
            },
      );
    };

    const update = () => {
      window.cancelAnimationFrame(frame);
      frame = window.requestAnimationFrame(() => {
        const focusLine = window.innerHeight * FOCUS_LINE;
        const targets =
          gallery.querySelectorAll<HTMLElement>("[data-section]");

        let closestImage = 0;
        let closestSection = 0;
        let closestDistance = Infinity;

        targets.forEach((target) => {
          const bounds = target.getBoundingClientRect();
          const distance = Math.abs(
            bounds.top + bounds.height / 2 - focusLine,
          );

          if (distance < closestDistance) {
            closestDistance = distance;
            closestSection = Number(target.dataset.section);
            if (target.dataset.ambientIndex) {
              closestImage = Number(target.dataset.ambientIndex);
            }
          }
        });

        // Fix: the top of the gallery always shows the overview ("Explore").
        // Images slide in from below on open, so during that animation a
        // step's image could sit nearer the focus line and open on step 1.
        const element = scroller();
        const atTop = !element || element.scrollTop < 24;
        if (atTop) {
          closestSection = 0;
          closestImage = 0;
        }

        // The end of the gallery always shows the sources.
        if (
          element &&
          !atTop &&
          element.scrollHeight > element.clientHeight &&
          element.scrollTop + element.clientHeight >=
            element.scrollHeight - 4
        ) {
          closestSection = lastSection;
        }

        setActiveSection(closestSection);

        pendingIndex = closestImage;
        const elapsed = performance.now() - lastSwitchTime;
        const remainingDelay = Math.max(0, 900 - elapsed);

        if (remainingDelay === 0) {
          window.clearTimeout(switchTimer);
          switchTimer = 0;
          switchAmbientImage(pendingIndex);
        } else if (!switchTimer) {
          switchTimer = window.setTimeout(() => {
            switchTimer = 0;
            switchAmbientImage(pendingIndex);
          }, remainingDelay);
        }
      });
    };

    gallery.addEventListener("scroll", update, { passive: true });
    layout.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);

    update();

    return () => {
      window.cancelAnimationFrame(frame);
      window.clearTimeout(switchTimer);
      gallery.removeEventListener("scroll", update);
      layout.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [lastSection]);

  let imageIndex = -1;
  let supportIndex = 0;

  return (
    <div
      className={`archive-detail archive-detail--case${isClosing ? " archive-detail--closing" : ""}`}
      role="dialog"
      aria-modal="true"
      aria-label={`${study.title}, ${study.kind}`}
      onClick={closeDetail}
    >
      <div className="archive-detail__shade" aria-hidden="true" />

      <button
        className="archive-detail__back"
        type="button"
        onClick={closeDetail}
      >
        Back
      </button>

      <div
        className="archive-detail__scroll"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="archive-detail__layout" ref={detailLayoutRef}>
          <div className="archive-detail__gallery" ref={detailGalleryRef}>
            <div className="archive-detail__ambience" aria-hidden="true">
              {ambientLayers.previous !== null && (
                <div
                  className="archive-detail__ambient-layer archive-detail__ambient-layer--previous"
                  key={`previous-${ambientLayers.revision}`}
                  style={
                    {
                      "--ambient-image": `url(${galleryImages[ambientLayers.previous]})`,
                    } as CSSProperties
                  }
                />
              )}
              <div
                className={`archive-detail__ambient-layer archive-detail__ambient-layer--current${ambientLayers.revision === 0 ? " archive-detail__ambient-layer--initial" : ""}`}
                key={`current-${ambientLayers.revision}`}
                style={
                  {
                    "--ambient-image": `url(${galleryImages[ambientLayers.current]})`,
                  } as CSSProperties
                }
              />
            </div>

            {sections.map((section, sectionIndex) => (
              <section
                className="archive-detail__section"
                key={sectionIndex}
                aria-label={
                  section.kind === "step"
                    ? steps[section.step].title
                    : section.kind === "overview"
                      ? study.title
                      : "Sources"
                }
              >
                {section.images.map((image) => {
                  imageIndex += 1;
                  const isCover = section.kind === "overview";
                  const variant = isCover ? 0 : (supportIndex++ % 4) + 1;
                  return (
                    <figure
                      className={
                        isCover
                          ? "archive-detail__hero archive-detail__figure--natural"
                          : `archive-detail__support archive-detail__support--${variant} archive-detail__figure--natural`
                      }
                      data-ambient-index={imageIndex}
                      data-section={sectionIndex}
                      key={`${sectionIndex}-${image}-${imageIndex}`}
                    >
                      <img
                        src={image}
                        alt={
                          isCover
                            ? `${study.title}, ${study.kind}`
                            : ""
                        }
                        loading={isCover ? "eager" : "lazy"}
                      />
                    </figure>
                  );
                })}

                {/* A step without a picture still needs a place in the
                    gallery, so scrolling (and the step index) can reach its
                    copy. It gets a quiet card with its number and title. */}
                {section.kind === "step" && section.images.length === 0 && (
                  <div
                    className="archive-detail__text-step"
                    data-section={sectionIndex}
                    aria-hidden="true"
                  >
                    <span>{pad(section.step + 1)}</span>
                    {steps[section.step].title}
                  </div>
                )}

                {section.kind === "sources" && (
                  <div
                    className="archive-detail__end"
                    data-section={sectionIndex}
                    aria-hidden="true"
                  />
                )}

                {/* Phones stack the copy under each section's images. */}
                <div className="archive-detail__copy archive-detail__copy--inline">
                  <PanelCopy
                    study={study}
                    section={section}
                    index={sectionIndex}
                    onJump={jumpToSection}
                    animate={false}
                  />
                </div>
              </section>
            ))}
          </div>

          <aside
            className="archive-detail__information"
            ref={informationRef}
            aria-live="polite"
          >
            <div className="archive-detail__copy" key={activeSection}>
              <PanelCopy
                study={study}
                section={sections[activeSection]}
                index={activeSection}
                onJump={jumpToSection}
                animate
              />
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
