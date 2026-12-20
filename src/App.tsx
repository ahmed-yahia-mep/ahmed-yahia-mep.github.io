import React from 'react';
import { createPortal } from 'react-dom';
import profile from './photos/profile.jpg';
import grain from './textures/grain.png';

type SystemName = 'HVAC' | 'Firefighting' | 'Plumbing';

type Sheet = { src: string; alt: string; caption: string; system?: SystemName };

type Role = {
    title: string;
    org: string;
    dates: string;
    place?: string;
    note?: string;
    tags: string[];
};

const SYSTEM_ORDER: SystemName[] = ['HVAC', 'Firefighting', 'Plumbing'];

// The trades a project can be filtered by come from its sheets, not from its description: a chip
// only exists when at least one sheet belongs to that trade.
const sheetSystems = (project: Project): SystemName[] =>
    SYSTEM_ORDER.filter((system) => project.sheets.some((item) => item.system === system));

type Project = {
    number: string;
    name: string;
    scope: string;
    year: string;
    place: string;
    blurb: string;
    points: string[];
    // Card image. A filename resolved by the `images` map below, or any path under public/.
    // Swapping the card picture is this one line in src/content/projects.json.
    cover?: string;
    // What the cover crop actually shows, printed under the name on the card. Falls back to the
    // first sheet's caption when a project leaves it out.
    coverCaption?: string;
    sheets: Sheet[];
};

// A set of his own study notes for one discipline. `file` is a path under public/summaries.
type SummaryFile = { title: string; file: string; pages: number };
type SummarySet = { id: string; name: string; scope: string; files: SummaryFile[] };

import site from './content/site.json';
import practiceData from './content/practice.json';
import projectsData from './content/projects.json';
import cvData from './content/cv.json';
import educationData from './content/education.json';
import servicesData from './content/services.json';
import toolsData from './content/tools.json';
import summariesData from './content/summaries.json';
import arSite from './content/ar/site.json';
import arPractice from './content/ar/practice.json';
import arProjects from './content/ar/projects.json';
import arCv from './content/ar/cv.json';
import arEducation from './content/ar/education.json';
import arServices from './content/ar/services.json';
import arTools from './content/ar/tools.json';
import arSummaries from './content/ar/summaries.json';
import { copyFor, readLang, type Copy, type Lang } from './i18n';

// Photo files live in src/photos. The content files store the filename; every file in that
// folder is bundled here and keyed by its name, so a new project sheet or cover only needs the
// file plus its name in the JSON.
const images: Record<string, string> = Object.fromEntries(
    Object.entries(import.meta.glob('./photos/*.{jpg,jpeg,png}', { eager: true, import: 'default' })).map(
        ([path, url]) => [path.replace('./photos/', ''), url as string],
    ),
);

const projectsEn: Project[] = (projectsData.projects as unknown as Project[]).map((project) => ({
    ...project,
    sheets: project.sheets.map((sheet) => ({ ...sheet, src: images[sheet.src] ?? sheet.src })),
}));
const cvHref = `${import.meta.env.BASE_URL}ahmed-yahia-cv.pdf`;
// Every number the page shows is counted from the content files: add a project, a role or a
// tool and the figure moves by itself, nothing to retype.
const pad2 = (n: number) => String(n).padStart(2, '0');
const SECTIONS = ['practice', 'work', 'services', 'summaries', 'education', 'cv'];
const secNum = (id: string) => pad2(SECTIONS.indexOf(id) + 1);
const secTotal = pad2(SECTIONS.length);
const marquee = site.marquee as string[];

type ServiceCopy = { intro: string; items: { title: string; text: string; tools: string[] }[] };
type ToolboxCopy = { intro: string; items: { name: string; use: string }[] };
type SummariesCopy = { intro: string; sets: SummarySet[] };
type ProjectCopy = { scope: string; blurb: string; points: string[] };

// Everything the page reads, in the language it is being read in. A project keeps its name, its
// number and its sheets from the sheets themselves; only the writing around them is translated.
function contentFor(lang: Lang) {
    if (lang === 'ar') {
        return {
            site: { ...site, ...arSite } as typeof site,
            roles: arPractice.roles as unknown as Role[],
            courses: arCv.courses as { name: string; meta: string }[],
            software: arCv.software as string[],
            languages: arCv.languages as { name: string; level: string }[],
            alsoDesigned: arCv.alsoDesigned as string[],
            projects: projectsEn.map((project) => ({
                ...project,
                ...((arProjects as Record<string, ProjectCopy>)[project.number] ?? {}),
            })),
            services: arServices as ServiceCopy,
            toolbox: arTools as ToolboxCopy,
            summaries: arSummaries as unknown as SummariesCopy,
            education: arEducation,
        };
    }
    return {
        site,
        roles: practiceData.roles as unknown as Role[],
        courses: cvData.courses as { name: string; meta: string }[],
        software: cvData.software as string[],
        languages: cvData.languages as { name: string; level: string }[],
        alsoDesigned: cvData.alsoDesigned as string[],
        projects: projectsEn,
        services: servicesData as ServiceCopy,
        toolbox: toolsData as ToolboxCopy,
        summaries: summariesData as SummariesCopy,
        education: educationData,
    };
}

// The labels and buttons every component below needs. The language itself lives in App and is
// handed down through this context, so a nested dialog reads the same words as the page.
const CopyContext = React.createContext<Copy>(copyFor('en'));
const useCopy = () => React.useContext(CopyContext);

// Scroll reveals. Inside the Instinct viewer the page has no scroll of its own, so the
// content-height case reveals everything with a short stagger instead of never firing.
function useReveal() {
    React.useEffect(() => {
        const root = document.documentElement;
        root.classList.add('js-motion');
        const items = Array.from(document.querySelectorAll<HTMLElement>('.rv'));
        if (!items.length) return;

        let observer: IntersectionObserver | undefined;
        // Items reveal in the order they sit inside their group, so a row of cards comes in
        // one after another instead of all at once.
        const stagger = (item: HTMLElement) => {
            const siblings = Array.from(item.parentElement?.children ?? []).filter((child) =>
                child.classList.contains('rv'),
            );
            return Math.min(Math.max(siblings.indexOf(item), 0), 4) * 60;
        };
        const show = (item: HTMLElement) => {
            item.style.transitionDelay = `${stagger(item)}ms`;
            // React rewrites className wholesale whenever a class it renders changes (a project
            // row opening or closing, for one), which would wipe a class added here. The
            // attribute is never rendered by React, so a revealed block stays revealed.
            item.dataset.in = '1';
            item.classList.add('in');
        };
        const revealAll = () => {
            items.forEach((item, index) => {
                window.setTimeout(() => show(item), index * 55);
            });
        };
        // Two frames in, the viewer has sized the frame to its content: a page with no scroll
        // of its own reveals everything in a cascade instead of waiting for a scroll that never comes.
        const frame = window.requestAnimationFrame(() =>
            window.requestAnimationFrame(() => {
                const doc = document.documentElement;
                const scrolls = doc.scrollHeight - doc.clientHeight > 40;
                if (!scrolls || !('IntersectionObserver' in window)) {
                    revealAll();
                    return;
                }
                observer = new IntersectionObserver(
                    (entries) => {
                        entries.forEach((entry) => {
                            if (entry.isIntersecting) {
                                show(entry.target as HTMLElement);
                                observer?.unobserve(entry.target);
                            }
                        });
                    },
                    { rootMargin: '0px 0px 12% 0px', threshold: 0.06 },
                );
                items.forEach((item) => observer?.observe(item));
            }),
        );

        // Belt and braces: whatever has not revealed by now reveals itself, so a missed
        // observer callback can never leave a block of the page invisible.
        const safety = window.setTimeout(() => {
            items.forEach((item) => {
                item.dataset.in = '1';
                item.classList.add('in');
            });
        }, 4000);

        return () => {
            window.cancelAnimationFrame(frame);
            window.clearTimeout(safety);
            observer?.disconnect();
        };
    }, []);
}

// Section light: a soft blue wash that fades in as each section scrolls into view, so the
// page feels lit from behind the work rather than flat. Calm, and off for reduced motion.
function useScrollGlow() {
    React.useEffect(() => {
        const sections = Array.from(document.querySelectorAll<HTMLElement>('.sec'));
        if (!sections.length) return;

        let observer: IntersectionObserver | undefined;
        const lightAll = () => sections.forEach((section) => section.classList.add('lit'));

        const frame = window.requestAnimationFrame(() =>
            window.requestAnimationFrame(() => {
                const doc = document.documentElement;
                const scrolls = doc.scrollHeight - doc.clientHeight > 40;
                if (!scrolls || !('IntersectionObserver' in window)) {
                    lightAll();
                    return;
                }
                observer = new IntersectionObserver(
                    (entries) => {
                        entries.forEach((entry) => {
                            if (entry.isIntersecting) {
                                entry.target.classList.add('lit');
                                observer?.unobserve(entry.target);
                            }
                        });
                    },
                    { rootMargin: '-5% 0px -25% 0px', threshold: 0.01 },
                );
                sections.forEach((section) => observer?.observe(section));
            }),
        );

        const safety = window.setTimeout(lightAll, 4000);

        return () => {
            window.cancelAnimationFrame(frame);
            window.clearTimeout(safety);
            observer?.disconnect();
        };
    }, []);
}

// The scroll stage. Three things happen off one scroll frame, all of them cheap: each
// chapter header pins under the site header while its section is being read, the layers
// marked data-depth move at their own rate so the page has front and back, and a thin
// rail on the edge says which chapter you are in. Nothing here decides whether content
// is visible: the reveals own that, so a scroll frame that never runs cannot hide a page.
function useScrollStage() {
    React.useEffect(() => {
        const heads = Array.from(document.querySelectorAll<HTMLElement>('.sec > .sec-head'));
        const sections = Array.from(document.querySelectorAll<HTMLElement>('.sec'));
        const layers = Array.from(document.querySelectorAll<HTMLElement>('[data-depth]'));
        const glows = sections.map((section) => section.querySelector<HTMLElement>('.sec-glow'));
        const counters = Array.from(document.querySelectorAll<HTMLElement>('[data-count]'));
        const plot = document.querySelector<HTMLElement>('.plot');
        const plotNum = document.querySelector<HTMLElement>('.plot-head i');
        const hero = document.querySelector<HTMLElement>('.hero');
        const site = document.querySelector<HTMLElement>('.hd');
        const calm = window.matchMedia('(prefers-reduced-motion: reduce)');

        let frame = 0;
        // Every value below is written only when it actually changes. A style write on an
        // ancestor invalidates the style of everything that reads the variable, so writing
        // the same number again each frame would re-style the whole page for nothing.
        let lastPin = -1;
        let lastActive = -1;
        let lastLive: boolean | null = null;
        let lastRp = '';
        const stuckState = new Map<HTMLElement, boolean>();
        const spState = new Map<HTMLElement, string>();
        const pyState = new Map<HTMLElement, string>();

        const measure = () => {
            frame = 0;
            const vh = window.innerHeight;
            const doc = document.documentElement;
            // Phones skip the depth pass: the layers are large blurred washes, and moving
            // them every frame is the most expensive thing on the page at that width.
            const depth = window.innerWidth > 760 && !calm.matches;

            // ---- read: every layout read happens here, before any write ----
            const pin = Math.round(site?.getBoundingClientRect().height ?? 68);
            const headBoxes = heads.map((head) => {
                const box = head.getBoundingClientRect();
                return { top: box.top, bottom: box.bottom };
            });
            const secBoxes = sections.map((section) => {
                const box = section.getBoundingClientRect();
                return { top: box.top, height: box.height };
            });
            const layerBoxes = depth
                ? layers.map((layer) => {
                      const box = layer.getBoundingClientRect();
                      return { top: box.top, height: box.height };
                  })
                : [];
            const heroBottom = hero ? hero.getBoundingClientRect().bottom : 0;
            const span = doc.scrollHeight - doc.clientHeight;
            const page = span > 0 ? Math.min(1, Math.max(0, doc.scrollTop / span)) : 0;

            // ---- write ----
            if (pin !== lastPin) {
                doc.style.setProperty('--pin', `${pin}px`);
                lastPin = pin;
            }

            let active = 0;
            let pinned = -1;
            heads.forEach((head, index) => {
                const box = headBoxes[index];
                // Pinned while the header sits at the pin line and the section still runs
                // below it; released once the section's end pushes the header away.
                const stuck = box.top <= pin + 1 && box.bottom > pin + 1;
                // A data attribute rather than a class: React owns the class list on these
                // nodes and a re-render would quietly drop a class set from here.
                if (stuckState.get(head) !== stuck) {
                    stuckState.set(head, stuck);
                    if (stuck) head.dataset.stuck = '1';
                    else delete head.dataset.stuck;
                }
                if (stuck) pinned = index;
                if (box.top <= vh * 0.42) active = index;
            });
            // The pinned chapter is the one the reader is in, so it wins over the last
            // heading that merely passed the top of the screen.
            if (pinned >= 0) active = pinned;

            // --sp is written on the glow layer itself, not on the section: a custom
            // property inherits, so setting it on the section would re-style every node
            // in that chapter on every frame. The glow is its only consumer, and on phones
            // that layer is static, so nothing needs the value there at all.
            sections.forEach((section, index) => {
                const box = secBoxes[index];
                const travel = (vh - box.top) / (vh + box.height);
                const value = Math.max(0, Math.min(1, travel)).toFixed(3);
                const glow = glows[index];
                if (depth === false && window.innerWidth <= 760) return;
                if (glow && spState.get(glow) !== value) {
                    spState.set(glow, value);
                    glow.style.setProperty('--sp', value);
                }
            });

            if (depth) {
                layers.forEach((layer, index) => {
                    const box = layerBoxes[index];
                    if (box.bottom < -320 || box.top > vh + 320) return;
                    const rate = parseFloat(layer.dataset.depth || '0');
                    const fromCentre = box.top + box.height / 2 - vh / 2;
                    const shift = Math.max(-90, Math.min(90, -fromCentre * rate));
                    const value = `${shift.toFixed(1)}px`;
                    if (pyState.get(layer) !== value) {
                        pyState.set(layer, value);
                        layer.style.setProperty('--py', value);
                    }
                });
            }

            if (plot) {
                const value = page.toFixed(4);
                if (value !== lastRp) {
                    lastRp = value;
                    plot.style.setProperty('--rp', value);
                }
                const live = heroBottom < vh * 0.62;
                if (live !== lastLive) {
                    lastLive = live;
                    plot.classList.toggle('is-live', live);
                }
                if (plotNum && active !== lastActive) {
                    lastActive = active;
                    plotNum.textContent = String(active + 1).padStart(2, '0');
                }
            }
        };

        // One measure per frame while the page moves, plus one after it settles: the
        // last scroll event can land before the sticky positions are recomputed.
        let settle = 0;
        const onScroll = () => {
            if (!frame) frame = window.requestAnimationFrame(measure);
            window.clearTimeout(settle);
            settle = window.setTimeout(measure, 160);
        };
        window.addEventListener('scroll', onScroll, { passive: true });
        window.addEventListener('resize', onScroll);
        measure();

        // The numbers in the hero count up once, when they are actually on screen.
        let counterObserver: IntersectionObserver | undefined;
        const runCounter = (node: HTMLElement) => {
            const final = node.dataset.count || '';
            if (!/^\d+$/.test(final)) return;
            if (calm.matches) return;
            const target = parseInt(final, 10);
            const width = final.length;
            const started = performance.now();
            const step = (now: number) => {
                const t = Math.min(1, (now - started) / 900);
                const eased = 1 - Math.pow(1 - t, 3);
                node.textContent = String(Math.round(target * eased)).padStart(width, '0');
                if (t < 1) window.requestAnimationFrame(step);
                else node.textContent = final;
            };
            window.requestAnimationFrame(step);
        };
        if (counters.length && 'IntersectionObserver' in window) {
            counterObserver = new IntersectionObserver(
                (entries) => {
                    entries.forEach((entry) => {
                        if (!entry.isIntersecting) return;
                        runCounter(entry.target as HTMLElement);
                        counterObserver?.unobserve(entry.target);
                    });
                },
                { threshold: 0.6 },
            );
            counters.forEach((node) => counterObserver?.observe(node));
        }

        return () => {
            window.removeEventListener('scroll', onScroll);
            window.removeEventListener('resize', onScroll);
            if (frame) window.cancelAnimationFrame(frame);
            window.clearTimeout(settle);
            counterObserver?.disconnect();
        };
    }, []);
}

// The plot rail: the page drawn as one line down its edge, with a head that travels
// as you read and names the chapter you are in. Decorative, so it stays out of the
// accessibility tree and out of the tab order.
function PlotRail() {
    return (
        <div className="plot" aria-hidden="true">
            <span className="plot-line" />
            <span className="plot-fill" />
            <span className="plot-head">
                <i>01</i>
            </span>
        </div>
    );
}

// A soft blue light that follows a fine pointer, so the page feels lit rather than flat.
function Spotlight() {
    const ref = React.useRef<HTMLDivElement>(null);
    React.useEffect(() => {
        const node = ref.current;
        if (!node) return;
        const fine = window.matchMedia('(pointer: fine)');
        const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
        if (!fine.matches || calm.matches) return;
        let frame = 0;
        let x = 0;
        let y = 0;
        const paint = () => {
            frame = 0;
            node.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%)`;
        };
        const onMove = (event: PointerEvent) => {
            x = event.clientX + window.scrollX;
            y = event.clientY + window.scrollY;
            node.style.opacity = '1';
            if (!frame) frame = window.requestAnimationFrame(paint);
        };
        window.addEventListener('pointermove', onMove, { passive: true });
        return () => {
            window.removeEventListener('pointermove', onMove);
            if (frame) window.cancelAnimationFrame(frame);
        };
    }, []);
    return <div className="spotlight" ref={ref} aria-hidden="true" />;
}

function ScrollProgress() {
    const ref = React.useRef<HTMLDivElement>(null);
    React.useEffect(() => {
        let frame = 0;
        const update = () => {
            frame = 0;
            const doc = document.documentElement;
            const span = doc.scrollHeight - doc.clientHeight;
            const progress = span > 0 ? Math.min(1, Math.max(0, doc.scrollTop / span)) : 0;
            if (ref.current) ref.current.style.transform = `scaleX(${progress})`;
        };
        const onScroll = () => {
            if (!frame) frame = window.requestAnimationFrame(update);
        };
        window.addEventListener('scroll', onScroll, { passive: true });
        window.addEventListener('resize', onScroll);
        update();
        return () => {
            window.removeEventListener('scroll', onScroll);
            window.removeEventListener('resize', onScroll);
        };
    }, []);
    return (
        <div className="progress" aria-hidden="true">
            <div className="progress-fill" ref={ref} />
        </div>
    );
}

type Theme = 'dark' | 'light';

// Two-state switch: the icon that is lit is the theme in use. Role "switch" keeps the state
// machine-readable, and the label names what it controls rather than the action.
function ThemeToggle({ theme, onToggle }: { theme: Theme; onToggle: () => void }) {
    const copy = useCopy();
    return (
        <button
            type="button"
            className="theme-toggle"
            role="switch"
            aria-checked={theme === 'light'}
            aria-label={copy.theme.label}
            title={theme === 'light' ? copy.theme.toDark : copy.theme.toLight}
            onClick={onToggle}
        >
            <span className={`theme-ico ${theme === 'light' ? 'is-on' : ''}`} aria-hidden="true">
                ☀
            </span>
            <span className={`theme-ico ${theme === 'dark' ? 'is-on' : ''}`} aria-hidden="true">
                ☾
            </span>
        </button>
    );
}

// The language switch sits beside the theme switch. Both languages are on it, and the one in use
// is the lit half, so the control reads the same way as the theme switch next to it.
function LanguageToggle({ lang, onToggle }: { lang: Lang; onToggle: () => void }) {
    const copy = useCopy();
    return (
        <button
            type="button"
            className="lang-toggle"
            role="switch"
            aria-checked={lang === 'ar'}
            aria-label={copy.language.label}
            title={copy.language.switchTo}
            onClick={onToggle}
        >
            <span className={`lang-ico ${lang === 'en' ? 'is-on' : ''}`} aria-hidden="true">
                EN
            </span>
            <span className={`lang-ico ${lang === 'ar' ? 'is-on' : ''}`} aria-hidden="true">
                ع
            </span>
        </button>
    );
}

const MAX_ZOOM = 3;

// Full-screen drawing viewer: the sheet large enough to read, with zoom, pan and arrows between
// the sheets of the same project. Esc, the close button, a click on the backdrop or the browser
// back gesture all close it.
function SheetViewer({
    project,
    index,
    onIndex,
    onClose,
}: {
    project: Project;
    index: number;
    onIndex: (next: number) => void;
    onClose: () => void;
}) {
    const copy = useCopy();
    const sheet = project.sheets[index];
    const total = project.sheets.length;
    const [zoom, setZoom] = React.useState(1);
    const [pos, setPos] = React.useState({ x: 0, y: 0 });
    const [dragging, setDragging] = React.useState(false);
    const stageRef = React.useRef<HTMLDivElement>(null);
    const imgRef = React.useRef<HTMLImageElement>(null);
    const panelRef = React.useRef<HTMLDivElement>(null);
    const closeRef = React.useRef<HTMLButtonElement>(null);
    const dragRef = React.useRef<{ x: number; y: number; px: number; py: number } | null>(null);

    const clampPos = React.useCallback((scale: number, next: { x: number; y: number }) => {
        const stage = stageRef.current;
        if (!stage) return next;
        // The sheet fits inside the stage, so pan limits come from the sheet itself, not the stage.
        const sheet = imgRef.current;
        const maxX = ((sheet?.offsetWidth || stage.clientWidth) * (scale - 1)) / 2;
        const maxY = ((sheet?.offsetHeight || stage.clientHeight) * (scale - 1)) / 2;
        return {
            x: Math.max(-maxX, Math.min(maxX, next.x)),
            y: Math.max(-maxY, Math.min(maxY, next.y)),
        };
    }, []);

    React.useEffect(() => {
        setZoom(1);
        setPos({ x: 0, y: 0 });
    }, [index]);

    // The page behind stays put while the viewer is open, and focus comes back to the sheet after.
    // The project dialog behind also pulls focus to its own close button shortly after it mounts,
    // so the viewer takes focus a beat later and keeps it.
    React.useEffect(() => {
        const previous = document.activeElement as HTMLElement | null;
        const overflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        const timer = window.setTimeout(() => closeRef.current?.focus(), 120);
        return () => {
            window.clearTimeout(timer);
            document.body.style.overflow = overflow;
            previous?.focus?.();
        };
    }, []);

    const zoomTo = (next: number) => {
        const scale = Math.max(1, Math.min(MAX_ZOOM, Math.round(next * 100) / 100));
        setZoom(scale);
        setPos((current) => (scale === 1 ? { x: 0, y: 0 } : clampPos(scale, current)));
    };

    // The keys are read on the document, not on the dialog: the dialog is opened from a button in
    // the page behind and nothing inside it is guaranteed to hold focus yet. Escape stays with the
    // project dialog, which closes both.
    const onKeyDown = (event: KeyboardEvent) => {
        if (event.key === 'Escape') {
            return;
        }
        if (event.key === 'ArrowRight' && total > 1) {
            event.preventDefault();
            onIndex((index + 1) % total);
            return;
        }
        if (event.key === 'ArrowLeft' && total > 1) {
            event.preventDefault();
            onIndex((index - 1 + total) % total);
            return;
        }
        if (event.key === '+' || event.key === '=') {
            event.preventDefault();
            zoomTo(zoom + 0.5);
            return;
        }
        if (event.key === '-' || event.key === '_') {
            event.preventDefault();
            zoomTo(zoom - 0.5);
            return;
        }
        if (event.key === '0') {
            event.preventDefault();
            zoomTo(1);
            return;
        }
        if (event.key === 'Tab') {
            const panel = panelRef.current;
            if (!panel) return;
            const nodes = Array.from(
                panel.querySelectorAll<HTMLElement>('button:not(:disabled)'),
            ).filter((node) => node.offsetParent !== null);
            if (!nodes.length) return;
            const first = nodes[0];
            const last = nodes[nodes.length - 1];
            if (!event.shiftKey && document.activeElement === last) {
                event.preventDefault();
                first.focus();
            } else if (event.shiftKey && document.activeElement === first) {
                event.preventDefault();
                last.focus();
            }
        }
    };

    React.useEffect(() => {
        document.addEventListener('keydown', onKeyDown);
        return () => document.removeEventListener('keydown', onKeyDown);
    });

    const startDrag = (event: React.PointerEvent<HTMLDivElement>) => {
        if (zoom <= 1) return;
        dragRef.current = { x: event.clientX, y: event.clientY, px: pos.x, py: pos.y };
        setDragging(true);
        event.currentTarget.setPointerCapture(event.pointerId);
    };

    const moveDrag = (event: React.PointerEvent<HTMLDivElement>) => {
        const start = dragRef.current;
        if (!start) return;
        setPos(
            clampPos(zoom, {
                x: start.px + (event.clientX - start.x),
                y: start.py + (event.clientY - start.y),
            }),
        );
    };

    const endDrag = () => {
        dragRef.current = null;
        setDragging(false);
    };

    // A thumb swipe across the sheet changes it, as long as the sheet is not zoomed in.
    const swipeRef = React.useRef<{ x: number; y: number } | null>(null);
    const onSwipeStart = (event: React.TouchEvent) => {
        if (zoom > 1) return;
        const point = event.touches[0];
        swipeRef.current = point ? { x: point.clientX, y: point.clientY } : null;
    };
    const onSwipeEnd = (event: React.TouchEvent) => {
        const start = swipeRef.current;
        swipeRef.current = null;
        if (!start || zoom > 1) return;
        const point = event.changedTouches[0];
        if (!point) return;
        const dx = point.clientX - start.x;
        const dy = point.clientY - start.y;
        if (Math.abs(dx) < 50 || Math.abs(dx) <= Math.abs(dy)) return;
        onIndex(dx < 0 ? (index + 1) % total : (index - 1 + total) % total);
    };

    // The viewer is portalled to <body> so the page's stacking contexts and section overflow
    // cannot sit on top of it.
    return createPortal(
        <div
            className="viewer"
            role="dialog"
            aria-modal="true"
            aria-label={copy.viewer.dialog(project.name)}
        >
            <button type="button" className="viewer-bg" aria-label={copy.viewer.close} tabIndex={-1} onClick={onClose} />
            <div className="viewer-panel" ref={panelRef}>
                <div className="viewer-bar">
                    <span className="viewer-file">
                        {copy.viewer.sheet(`${project.number}.${index + 1}`)}
                    </span>
                    <span className="viewer-title">{sheet.caption}</span>
                    <span className="viewer-count" dir="ltr">
                        {index + 1} / {total}
                    </span>
                    <div className="viewer-tools">
                        <button
                            type="button"
                            className="viewer-btn"
                            onClick={() => zoomTo(zoom - 0.5)}
                            disabled={zoom <= 1}
                            aria-label={copy.viewer.zoomOut}
                        >
                            <span aria-hidden="true">−</span>
                        </button>
                        <button
                            type="button"
                            className="viewer-btn"
                            onClick={() => zoomTo(zoom + 0.5)}
                            disabled={zoom >= MAX_ZOOM}
                            aria-label={copy.viewer.zoomIn}
                        >
                            <span aria-hidden="true">+</span>
                        </button>
                        <button
                            type="button"
                            className="viewer-btn viewer-fit"
                            onClick={() => zoomTo(1)}
                            disabled={zoom === 1}
                        >
                            {copy.viewer.fit}
                        </button>
                        <button
                            type="button"
                            className="viewer-btn viewer-close"
                            ref={closeRef}
                            onClick={onClose}
                            aria-label={copy.viewer.close}
                        >
                            <span aria-hidden="true">✕</span>
                        </button>
                    </div>
                </div>
                <div
                    className={`viewer-stage ${zoom > 1 ? 'is-zoomed' : ''} ${dragging ? 'is-dragging' : ''}`}
                    ref={stageRef}
                    onPointerDown={startDrag}
                    onPointerMove={moveDrag}
                    onPointerUp={endDrag}
                    onPointerCancel={endDrag}
                    onTouchStart={onSwipeStart}
                    onTouchEnd={onSwipeEnd}
                    onDoubleClick={() => zoomTo(zoom > 1 ? 1 : 2)}
                >
                    <img
                        key={sheet.src}
                        ref={imgRef}
                        src={sheet.src}
                        alt={sheet.alt}
                        draggable={false}
                        style={{ transform: `translate3d(${pos.x}px, ${pos.y}px, 0) scale(${zoom})` }}
                    />
                    {total > 1 && (
                        <>
                            <button
                                type="button"
                                className="viewer-nav prev"
                                aria-label={copy.viewer.prev(project.name)}
                                onPointerDown={(event) => event.stopPropagation()}
                                onClick={() => onIndex((index - 1 + total) % total)}
                            >
                                <span aria-hidden="true">‹</span>
                            </button>
                            <button
                                type="button"
                                className="viewer-nav next"
                                aria-label={copy.viewer.next(project.name)}
                                onPointerDown={(event) => event.stopPropagation()}
                                onClick={() => onIndex((index + 1) % total)}
                            >
                                <span aria-hidden="true">›</span>
                            </button>
                        </>
                    )}
                </div>
                <div className="viewer-foot">
                    <span>{project.name}</span>
                    <span className="viewer-hint">
                        <span className="hint-desktop">{copy.viewer.hintDesktop}</span>
                        <span className="hint-touch">{copy.viewer.hintTouch}</span>
                    </span>
                </div>
            </div>
        </div>,
        document.body,
    );
}

// The project itself. The first sheet is the hero and the biggest thing on screen; the rest of the
// sheets stay one tap away, and a sheet tap hands it to the full-screen viewer, where it gets read.
function ProjectView({
    project,
    onOpenSheet,
    onClose,
}: {
    project: Project;
    onOpenSheet: (index: number) => void;
    onClose: () => void;
}) {
    const copy = useCopy();
    const sheet = project.sheets[0];
    // A project with no sheets yet shows only its copy and tags: the card image never stands in.
    const kind = sheet ? sheet.caption.split(' / ')[0] : project.scope.split(' / ')[0];
    const closeRef = React.useRef<HTMLButtonElement>(null);
    // Filtering the sheets is view state only: it never touches history, so back still closes the project.
    const [sheetFilter, setSheetFilter] = React.useState<'All' | SystemName>('All');
    const systems = sheetSystems(project);
    const canFilter = systems.length > 1;
    const shown = sheetFilter === 'All' ? project.sheets : project.sheets.filter((item) => item.system === sheetFilter);

    // Esc closes, and closing hands focus back to the card that opened it.
    React.useEffect(() => {
        const previous = document.activeElement as HTMLElement | null;
        const timer = window.setTimeout(() => closeRef.current?.focus(), 40);
        const onKey = (event: KeyboardEvent) => {
            if (event.key !== 'Escape') return;
            event.preventDefault();
            onClose();
        };
        document.addEventListener('keydown', onKey);
        return () => {
            window.clearTimeout(timer);
            document.removeEventListener('keydown', onKey);
            previous?.focus?.();
        };
    }, [onClose]);

    return createPortal(
        <div className="pview" role="dialog" aria-modal="true" aria-label={project.name}>
            <button type="button" className="pview-bg" aria-label={copy.view.close(project.name)} onClick={onClose} />
            <div className="pview-panel">
                <div className="pview-bar">
                    <span className="pview-file">{project.number}</span>
                    <span className="pview-title">{project.name}</span>
                    <button
                        ref={closeRef}
                        type="button"
                        className="pview-close"
                        onClick={onClose}
                        aria-label={copy.view.close(project.name)}
                    >
                        <span aria-hidden="true">✕</span>
                    </button>
                </div>
                <div className="pview-body">
                    {project.sheets.length > 0 && (
                    <div className="pview-sheets">
                        <span className="pview-sheets-h">
                            {copy.view.sheets} <i aria-hidden="true">{copy.view.sheetTotal(project.sheets.length)}</i>
                        </span>
                        {canFilter && (
                            <div className="sheet-filter" role="group" aria-label={copy.view.filter}>
                                {(['All', ...systems] as const).map((option) => (
                                    <button
                                        key={option}
                                        type="button"
                                        aria-pressed={sheetFilter === option}
                                        className={sheetFilter === option ? 'is-on' : undefined}
                                        onClick={() => setSheetFilter(option)}
                                    >
                                        {option === 'All' ? copy.view.allLabel : option}
                                    </button>
                                ))}
                            </div>
                        )}
                        {canFilter && (
                            <span className="sheet-count" aria-live="polite">
                                {sheetFilter === 'All'
                                    ? copy.view.all(shown.length)
                                    : copy.view.filtered(sheetFilter, shown.length, project.sheets.length)}
                            </span>
                        )}
                        <div className={`pview-strip${shown.length === 1 && project.sheets.length > 1 ? ' is-single' : ''}`}>
                            {shown.map((item) => (
                                <button
                                    key={item.src}
                                    type="button"
                                    className="pview-thumb"
                                    onClick={() => onOpenSheet(project.sheets.indexOf(item))}
                                    aria-label={copy.view.openSheet(item.caption)}
                                >
                                    <img src={item.src} alt={item.alt} loading="lazy" />
                                    <span>{item.caption}</span>
                                </button>
                            ))}
                        </div>
                    </div>
                    )}

                    <div className="pview-copy">
                        <h3>{copy.view.whatIDid}</h3>
                        <ul>
                            {project.points.map((point) => (
                                <li key={point}>{point}</li>
                            ))}
                        </ul>
                        {!canFilter && systems.length > 0 && (
                            <ul className="chips pview-sys">
                                {systems.map((system) => (
                                    <li key={system}>{system}</li>
                                ))}
                            </ul>
                        )}
                        <div className="pview-meta">
                            <span>{kind}</span>
                            <span>{project.year}</span>
                            {project.place && <span>{project.place}</span>}
                        </div>
                    </div>
                </div>
            </div>
        </div>,
        document.body,
    );
}

function ProjectCard({
    project,
    index,
    onOpen,
}: {
    project: Project;
    index: number;
    onOpen: (project: Project) => void;
}) {
    const copy = useCopy();
    const sheet = project.sheets[0];
    const coverSrc = project.cover ? images[project.cover] ?? project.cover : sheet.src;
    const kind = project.coverCaption ?? sheet.caption.split(' / ')[0];
    return (
        <button
            type="button"
            className="work-card rv"
            style={{ ['--i' as string]: index }}
            onClick={() => onOpen(project)}
            aria-label={`${project.name}: open the drawings`}
        >
            <img src={coverSrc} alt={sheet.alt} loading="lazy" />
            <span className="work-card-scrim" aria-hidden="true" />
            <span className="work-card-txt">
                <span className="work-card-num">
                    {project.number} <i aria-hidden="true">/ {copy.card.sheets(project.sheets.length)}</i>
                </span>
                <span className="work-card-name">{project.name}</span>
                <span className="work-card-line">
                    {kind} · {project.year}
                </span>
            </span>
            <span className="work-card-open" aria-hidden="true">
                ⤢
            </span>
        </button>
    );
}
function ContactPanel({ open, onClose }: { open: boolean; onClose: () => void }) {
    const copy = useCopy();
    const panelRef = React.useRef<HTMLDivElement | null>(null);
    const closeRef = React.useRef<HTMLButtonElement | null>(null);

    // Focus moves into the panel, Tab stays inside it, Esc closes it, and closing hands focus
    // back to whatever opened it.
    React.useEffect(() => {
        if (!open) return;
        const previous = document.activeElement as HTMLElement | null;
        const timer = window.setTimeout(() => closeRef.current?.focus(), 40);
        const onKey = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                event.preventDefault();
                onClose();
                return;
            }
            if (event.key !== 'Tab' || !panelRef.current) return;
            const nodes = Array.from(
                panelRef.current.querySelectorAll<HTMLElement>('a[href], button:not([disabled])'),
            ).filter((node) => node.offsetParent !== null);
            if (!nodes.length) return;
            const first = nodes[0];
            const last = nodes[nodes.length - 1];
            if (event.shiftKey && document.activeElement === first) {
                event.preventDefault();
                last.focus();
            } else if (!event.shiftKey && document.activeElement === last) {
                event.preventDefault();
                first.focus();
            }
        };
        document.addEventListener('keydown', onKey);
        return () => {
            window.clearTimeout(timer);
            document.removeEventListener('keydown', onKey);
            previous?.focus?.();
        };
    }, [open, onClose]);

    if (!open) return null;

    const waNumber = site.contact.phone.replace(/[^0-9]/g, '');
    const mailto = `mailto:${site.contact.email}?subject=${encodeURIComponent(copy.contact.subject)}`;

    return (
        <div className="cp" role="dialog" aria-modal="true" aria-labelledby="cp-title">
            <button type="button" className="cp-bg" aria-label={copy.contact.close} tabIndex={-1} onClick={onClose} />
            <div className="cp-panel" ref={panelRef}>
                <div className="cp-head">
                    <span className="cp-kicker">{copy.contact.kicker}</span>
                    <button type="button" className="cp-close" ref={closeRef} onClick={onClose} aria-label={copy.contact.close}>
                        <span aria-hidden="true">✕</span>
                    </button>
                </div>
                <h2 className="cp-title" id="cp-title">
                    {copy.contact.title}
                </h2>
                <p className="cp-sub">{copy.contact.sub}</p>
                <div className="cp-opts">
                    <a className="cp-opt" href={mailto}>
                        <span className="cp-ico" aria-hidden="true">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
                                <rect x="3" y="5" width="18" height="14" rx="2.5" />
                                <path d="m3.8 7.2 8.2 5.8 8.2-5.8" strokeLinecap="round" />
                            </svg>
                        </span>
                        <span className="cp-txt">
                            <span className="cp-label">{copy.contact.email}</span>
                            <span className="cp-value">{site.contact.email}</span>
                        </span>
                        <span className="cp-go" aria-hidden="true">
                            ↗
                        </span>
                    </a>
                    <a
                        className="cp-opt"
                        href={`https://wa.me/${waNumber}`}
                        target="_blank"
                        rel="noopener noreferrer"
                    >
                        <span className="cp-ico" aria-hidden="true">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
                                <path
                                    d="M21 11.6a8.6 8.6 0 0 1-12.7 7.6L3 20.9l1.8-5.1A8.6 8.6 0 1 1 21 11.6Z"
                                    strokeLinejoin="round"
                                />
                                <path d="M8.6 8.4c.3-.6.6-.6.9-.6h.5c.2 0 .4.1.5.4l.6 1.4c.1.2 0 .4-.1.5l-.5.5c-.1.1-.2.3-.1.5.4.8 1.1 1.5 2 1.9.2.1.4 0 .5-.1l.5-.5c.1-.2.3-.2.5-.1l1.4.6c.3.1.4.3.4.5v.5c0 .3 0 .6-.6.9-.6.3-1.4.4-2.2.1-1.9-.6-3.6-2.3-4.3-4.2-.3-.8-.2-1.6.1-2.2Z" />
                            </svg>
                        </span>
                        <span className="cp-txt">
                            <span className="cp-label">{copy.contact.whatsapp}</span>
                            <span className="cp-value">{site.contact.phoneLabel}</span>
                        </span>
                        <span className="cp-go" aria-hidden="true">
                            ↗
                        </span>
                    </a>
                    <a
                        className="cp-opt"
                        href="https://www.linkedin.com/in/ahmed-yahia-10y6y"
                        target="_blank"
                        rel="noopener noreferrer"
                    >
                        <span className="cp-ico" aria-hidden="true">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
                                <rect x="3.6" y="3.6" width="16.8" height="16.8" rx="3.2" strokeLinejoin="round" />
                                <circle cx="7.9" cy="8.1" r="1.05" />
                                <path d="M7.9 10.8v5.8" strokeLinecap="round" />
                                <path d="M11.8 16.6v-5.8" strokeLinecap="round" />
                                <path
                                    d="M11.8 13.4c0-1.5 1-2.6 2.6-2.6s2.5 1.1 2.5 2.9v2.9"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                />
                            </svg>
                        </span>
                        <span className="cp-txt">
                            <span className="cp-label">{copy.contact.linkedin}</span>
                            <span className="cp-value">/in/ahmed-yahia-10y6y</span>
                        </span>
                        <span className="cp-go" aria-hidden="true">
                            ↗
                        </span>
                    </a>
                </div>
            </div>
        </div>
    );
}

// A bar that carries the call to action once the hero is behind you, and steps aside again
// where the footer already says the same thing. It shows at every width.
function StickyCta({ open, onOpen }: { open: boolean; onOpen: () => void }) {
    const copy = useCopy();
    const [live, setLive] = React.useState(false);

    React.useEffect(() => {
        const hero = document.getElementById('top');
        const foot = document.querySelector('.ft');
        let frame = 0;
        const measure = () => {
            frame = 0;
            const y = window.scrollY || document.documentElement.scrollTop || 0;
            const pastHero = hero ? y > hero.offsetHeight * 0.8 : y > 360;
            const footTop = foot ? foot.getBoundingClientRect().top : Number.POSITIVE_INFINITY;
            setLive(pastHero && footTop > window.innerHeight * 0.9);
        };
        const onScroll = () => {
            if (!frame) frame = window.requestAnimationFrame(measure);
        };
        measure();
        window.addEventListener('scroll', onScroll, { passive: true });
        window.addEventListener('resize', onScroll);
        return () => {
            window.removeEventListener('scroll', onScroll);
            window.removeEventListener('resize', onScroll);
            if (frame) window.cancelAnimationFrame(frame);
        };
    }, []);

    const shown = live && !open;

    return (
        <div className={`cta-bar${shown ? ' is-in' : ''}`} aria-hidden={!shown} {...(shown ? {} : { inert: '' })}>
            <div className="cta-bar-in">
                <span className="cta-bar-status">
                    <i className="pulse" aria-hidden="true" />
                    {copy.status}
                </span>
                <span className="cta-bar-role">{copy.cta.role}</span>
                <div className="cta-bar-actions">
                    <button type="button" className="btn btn-sm" aria-haspopup="dialog" onClick={onOpen}>
                        {copy.cta.get}
                    </button>
                </div>
            </div>
        </div>
    );
}

// Desktop only: one floating pill in the bottom-right corner. It arrives once the reader
// has left the hero and steps out of the way for the footer, so it never covers the last
// thing on the page. Phones keep the full-width bar instead of this.
// The endless decorative loops (drifting glows, the spinning halo, the sheet scan) keep
// re-styling and re-rastering their layers on every frame, on every chapter, whether or
// not anyone can see them. A chapter that is off screen has its animations paused: the
// motion is identical where it is watched, and the frames it used to cost are gone.
// True while the viewport is wide enough for the three-column layout.
function useWideLayout(query: string) {
    const [wide, setWide] = React.useState(() =>
        typeof window === 'undefined' ? true : window.matchMedia(query).matches
    );
    React.useEffect(() => {
        const mq = window.matchMedia(query);
        const onChange = () => setWide(mq.matches);
        onChange();
        mq.addEventListener('change', onChange);
        return () => mq.removeEventListener('change', onChange);
    }, [query]);
    return wide;
}

function useSleepOffscreen() {
    React.useEffect(() => {
        const nodes = Array.from(document.querySelectorAll<HTMLElement>('.hero, .sec, .ft'));
        if (!nodes.length || !('IntersectionObserver' in window)) return;
        const io = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) entry.target.removeAttribute('data-asleep');
                    else entry.target.setAttribute('data-asleep', '');
                });
            },
            { rootMargin: '300px 0px' }
        );
        nodes.forEach((node) => io.observe(node));
        return () => io.disconnect();
    }, []);
}

function FloatingCta({ open, onOpen }: { open: boolean; onOpen: () => void }) {
    const copy = useCopy();
    const [live, setLive] = React.useState(false);

    React.useEffect(() => {
        const foot = document.querySelector('.ft');
        let frame = 0;
        let settle = 0;
        // The footer's position is measured once and re-measured when the page settles,
        // not on every scroll frame: a rect read inside a scroll frame forces a fresh
        // layout of the whole page, which is exactly what makes scrolling stutter.
        let footTopDoc = Number.POSITIVE_INFINITY;
        const cache = () => {
            footTopDoc = foot
                ? foot.getBoundingClientRect().top + (window.scrollY || 0)
                : Number.POSITIVE_INFINITY;
        };
        const measure = () => {
            frame = 0;
            const y = window.scrollY || document.documentElement.scrollTop || 0;
            setLive(y > 120 && footTopDoc - y > window.innerHeight - 150);
        };
        const onScroll = () => {
            if (!frame) frame = window.requestAnimationFrame(measure);
            window.clearTimeout(settle);
            settle = window.setTimeout(cache, 200);
        };
        cache();
        measure();
        window.addEventListener('scroll', onScroll, { passive: true });
        window.addEventListener('resize', onScroll);
        window.addEventListener('load', cache);
        return () => {
            window.removeEventListener('scroll', onScroll);
            window.removeEventListener('resize', onScroll);
            window.removeEventListener('load', cache);
            window.clearTimeout(settle);
            if (frame) window.cancelAnimationFrame(frame);
        };
    }, []);

    const shown = live && !open;

    return (
        <button
            type="button"
            className={`float-cta${shown ? ' is-in' : ''}`}
            aria-haspopup="dialog"
            aria-hidden={!shown}
            tabIndex={shown ? 0 : -1}
            onClick={onOpen}
        >
            <span className="float-cta-dot" aria-hidden="true" />
            {copy.cta.get}
            <span className="float-cta-go" aria-hidden="true">
                ↗
            </span>
        </button>
    );
}

function SummaryFiles({ files }: { files: SummaryFile[] }) {
    const copy = useCopy();
    return (
        <ul className="note-list">
            {files.map((file, fileIndex) => {
                const href = `${import.meta.env.BASE_URL}summaries/${file.file}`;
                return (
                    <li className="note-row" key={file.file}>
                        <span className="note-no">{String(fileIndex + 1).padStart(2, '0')}</span>
                        <span className="note-text">
                            <span className="note-title">{file.title}</span>
                            <span className="note-meta">{copy.summary.pages(file.pages)}</span>
                        </span>
                        <span className="note-act">
                            <a
                                className="btn btn-sm"
                                href={href}
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label={copy.summary.open(file.title)}
                            >
                                {copy.summary.openLabel} <span aria-hidden="true">↗</span>
                            </a>
                            <a
                                className="btn btn-sm btn-ghost"
                                href={href}
                                download={`${file.title}.pdf`}
                                aria-label={copy.summary.download(file.title)}
                            >
                                {copy.summary.downloadLabel} <span aria-hidden="true">↓</span>
                            </a>
                        </span>
                    </li>
                );
            })}
        </ul>
    );
}

export function App() {
    // The language the page is read in. It is saved like the theme, and the inline script in
    // index.html has already set it on <html> before paint, so the first render matches.
    const [lang, setLang] = React.useState<Lang>(() => readLang());
    const copy = copyFor(lang);
    const content = React.useMemo(() => contentFor(lang), [lang]);
    const { site: siteCopy, roles, projects, services, toolbox, summaries, education } = content;
    const { courses, software, languages, alsoDesigned } = content;

    React.useEffect(() => {
        const root = document.documentElement;
        root.setAttribute('data-lang', lang);
        root.setAttribute('lang', lang === 'ar' ? 'ar' : 'en');
        root.setAttribute('dir', copy.dir);
        try {
            window.localStorage.setItem('lang', lang);
        } catch (error) {
            /* storage blocked: the choice lasts for this visit */
        }
    }, [lang, copy.dir]);

    const summaryTotal = summaries.sets.reduce((total, set) => total + set.files.length, 0);
    const stats: { value: string; label: string }[] = [
        { value: pad2(roles.length), label: copy.stats.practice },
        { value: pad2(projects.length), label: copy.stats.projects },
        { value: pad2(toolbox.items.length), label: copy.stats.tools },
    ];

    useReveal();
    useScrollGlow();
    useScrollStage();
    useSleepOffscreen();
    const [viewerProject, setViewerProject] = React.useState<Project | null>(null);
    const [openProject, setOpenProject] = React.useState<Project | null>(null);
    // Wide: three columns with the summaries already showing. Narrow: three closed rows, one open at a time.
    const [openSet, setOpenSet] = React.useState<string | null>(null);
    const notesWide = useWideLayout('(min-width: 981px)');
    // Every layer we open pushes one history entry, so a back press (mouse, Android gesture, iOS
    // swipe) closes the topmost layer instead of leaving the site. Closing with X or Esc pops the
    // same entry through `closingRef`, so history never grows junk entries.
    const closingRef = React.useRef(false);

    // A back press closes the topmost open layer and leaves the page as it was.
    const layersRef = React.useRef({ project: false, viewer: false });
    layersRef.current = { project: !!openProject, viewer: !!viewerProject };

    React.useEffect(() => {
        const onPop = () => {
            if (closingRef.current) {
                closingRef.current = false;
                return;
            }
            if (layersRef.current.viewer) {
                setViewerProject(null);
                return;
            }
            if (layersRef.current.project) setOpenProject(null);
        };
        window.addEventListener('popstate', onPop);
        return () => window.removeEventListener('popstate', onPop);
    }, []);
    const [viewerIndex, setViewerIndex] = React.useState(0);
    const [menu, setMenu] = React.useState(false);
    const [contact, setContact] = React.useState(false);
    const closeContact = React.useCallback(() => setContact(false), []);
    // The inline script in index.html has already put the saved theme on <html> before paint,
    // so the first render matches what is on screen.
    const [theme, setTheme] = React.useState<Theme>(() =>
        typeof document !== 'undefined' && document.documentElement.getAttribute('data-theme') === 'light'
            ? 'light'
            : 'dark',
    );

    React.useEffect(() => {
        document.documentElement.setAttribute('data-theme', theme);
        try {
            window.localStorage.setItem('theme', theme);
        } catch (error) {
            /* storage blocked: the choice lasts for this visit */
        }
    }, [theme]);

    // The compact header keeps its sections behind one button on small screens. Esc closes it,
    // and it folds away by itself if the window grows back to the full navigation.
    React.useEffect(() => {
        if (!menu) return;
        const onKey = (event: KeyboardEvent) => {
            if (event.key === 'Escape') setMenu(false);
        };
        const onResize = () => {
            if (window.innerWidth > 980) setMenu(false);
        };
        document.addEventListener('keydown', onKey);
        window.addEventListener('resize', onResize);
        return () => {
            document.removeEventListener('keydown', onKey);
            window.removeEventListener('resize', onResize);
        };
    }, [menu]);

    // In-page links jump instantly. Inside the Instinct viewer the frame has no scroll of its
    // own, and a smooth scroll there stalls after a few pixels, so the jump is done explicitly.
    React.useEffect(() => {
        const onClick = (event: MouseEvent) => {
            const node = event.target as HTMLElement | null;
            const anchor = node?.closest?.('a[href^="#"]') as HTMLAnchorElement | null;
            if (!anchor) return;
            const id = (anchor.getAttribute('href') || '').slice(1);
            const target = id ? document.getElementById(id) : null;
            if (!target) return;
            event.preventDefault();
            const jump = () => {
                try {
                    target.scrollIntoView({ behavior: 'instant' as ScrollBehavior, block: 'start' });
                } catch {
                    target.scrollIntoView();
                }
            };
            jump();
            // The viewer finishes sizing its frame a moment after load and can clamp the first
            // jump, so one correction is made once the layout has settled.
            window.setTimeout(jump, 320);
            if (history.replaceState) history.replaceState(null, '', `#${id}`);
        };
        document.addEventListener('click', onClick);
        return () => document.removeEventListener('click', onClick);
    }, []);

    return (
        <CopyContext.Provider value={copy}>
        <>
            <div className="site">
                <ScrollProgress />
                <PlotRail />
                <div className="bg-grid" aria-hidden="true" />
                <Spotlight />
                <div
                    className="bg-grain"
                    aria-hidden="true"
                    style={{ backgroundImage: `url(${grain})` }}
                />

                <header className={`hd ${menu ? 'is-menu' : ''}`}>
                    <div className="hd-in">
                        <a className="hd-brand" href="#top" onClick={() => setMenu(false)}>
                            <span className="hd-mark">AY</span>
                            <span className="hd-brand-text">
                                {siteCopy.footer.name}
                                <em>{copy.brandRole}</em>
                            </span>
                        </a>
                        <nav className="hd-nav" aria-label="Sections">
                            <a href="#practice">{copy.nav.practice}</a>
                            <a href="#work">{copy.nav.work}</a>
                            <a href="#services">{copy.nav.services}</a>
                            <a href="#summaries">{copy.nav.summaries}</a>
                            <a href="#education">{copy.nav.education}</a>
                            <a href="#cv">{copy.nav.cv}</a>
                        </nav>
                        <div className="hd-side">
                            <span className="hd-status">
                                <i className="pulse" aria-hidden="true" />
                                {copy.status}
                            </span>
                            <LanguageToggle lang={lang} onToggle={() => setLang(lang === 'ar' ? 'en' : 'ar')} />
                            <ThemeToggle theme={theme} onToggle={() => setTheme(theme === 'dark' ? 'light' : 'dark')} />
                            <button
                                type="button"
                                className="hd-menu"
                                aria-expanded={menu}
                                aria-controls="hd-menu"
                                aria-label={menu ? copy.menu.close : copy.menu.open}
                                onClick={() => setMenu((value) => !value)}
                            >
                                <span className={`hd-burger ${menu ? 'is-x' : ''}`} aria-hidden="true">
                                    <i />
                                    <i />
                                    <i />
                                </span>
                            </button>
                        </div>
                    </div>
                    {menu && (
                        <div className="hd-panel" id="hd-menu">
                            <nav aria-label="Sections">
                                <a href="#practice" onClick={() => setMenu(false)}>
                                    <span>{copy.nav.practice}</span>
                                    <span className="hd-panel-num" aria-hidden="true">01</span>
                                </a>
                                <a href="#work" onClick={() => setMenu(false)}>
                                    <span>{copy.nav.work}</span>
                                    <span className="hd-panel-num" aria-hidden="true">02</span>
                                </a>
                                <a href="#services" onClick={() => setMenu(false)}>
                                    <span>{copy.nav.services}</span>
                                    <span className="hd-panel-num" aria-hidden="true">03</span>
                                </a>
                                <a href="#summaries" onClick={() => setMenu(false)}>
                                    <span>{copy.nav.summaries}</span>
                                    <span className="hd-panel-num" aria-hidden="true">04</span>
                                </a>
                                <a href="#education" onClick={() => setMenu(false)}>
                                    <span>{copy.nav.education}</span>
                                    <span className="hd-panel-num" aria-hidden="true">05</span>
                                </a>
                                <a href="#cv" onClick={() => setMenu(false)}>
                                    <span>{copy.nav.cv}</span>
                                    <span className="hd-panel-num" aria-hidden="true">06</span>
                                </a>
                            </nav>
                            <div className="hd-panel-foot">
                                <span className="hd-status">
                                    <i className="pulse" aria-hidden="true" />
                                    {copy.status}
                                </span>
                                <button
                                    type="button"
                                    className="btn"
                                    aria-haspopup="dialog"
                                    onClick={() => {
                                        setMenu(false);
                                        setContact(true);
                                    }}
                                >
                                    {copy.cta.get}
                                </button>
                            </div>
                        </div>
                    )}
                </header>

                <ContactPanel open={contact} onClose={closeContact} />
                <StickyCta open={contact} onOpen={() => setContact(true)} />
                <FloatingCta open={contact} onOpen={() => setContact(true)} />

                <main>
                    <section className="hero" id="top">
                        <div className="hero-beam" aria-hidden="true" />
                        <div className="glow g1" aria-hidden="true" />
                        <div className="glow g2" aria-hidden="true" />
                        <div className="hero-in">
                            <div className="hero-copy" data-depth="0.07">
                                <div className="kicker">
                                    <span className="kicker-line" aria-hidden="true" />
                                    {siteCopy.eyebrow}
                                </div>
                                <h1>
                                    <span className="hl">{(siteCopy.headline as string[])[0]}</span>
                                    <span className="hl">{(siteCopy.headline as string[])[1]}</span>
                                    <span className="hl">
                                        {(siteCopy.headline as string[])[2]}
                                        <span className="accent">.</span>
                                    </span>
                                </h1>
                                <p className="lead">{siteCopy.lead}</p>
                                <div className="hero-cta">
                                    <div className="hero-cta-txt">
                                        <span className="hero-cta-label">{copy.hero.cta}</span>
                                        <span className="hero-cta-mail">{copy.hero.ctaSub}</span>
                                    </div>
                                    <div className="hero-cta-ways">
                                        <a
                                            className="hero-way"
                                            href={`https://wa.me/${site.contact.phone.replace(/[^0-9]/g, '')}`}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            aria-label={`${copy.hero.whatsapp} ${site.contact.phoneLabel}`}
                                        >
                                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                                                <path d="M21 11.6a8.6 8.6 0 0 1-12.7 7.6L3 20.9l1.8-5.1A8.6 8.6 0 1 1 21 11.6Z" strokeLinejoin="round" />
                                                <path d="M8.6 8.4c.3-.6.6-.6.9-.6h.5c.2 0 .4.1.5.4l.6 1.4c.1.2 0 .4-.1.5l-.5.5c-.1.1-.2.3-.1.5.4.8 1.1 1.5 2 1.9.2.1.4 0 .5-.1l.5-.5c.1-.2.3-.2.5-.1l1.4.6c.3.1.4.3.4.5v.5c0 .3 0 .6-.6.9-.6.3-1.4.4-2.2.1-1.9-.6-3.6-2.3-4.3-4.2-.3-.8-.2-1.6.1-2.2Z" />
                                            </svg>
                                        </a>
                                        <a
                                            className="hero-way"
                                            href="https://www.linkedin.com/in/ahmed-yahia-10y6y"
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            aria-label={copy.hero.linkedin}
                                        >
                                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                                                <rect x="3.6" y="3.6" width="16.8" height="16.8" rx="3.2" strokeLinejoin="round" />
                                                <circle cx="7.8" cy="8" r="1.05" />
                                                <path d="M7.8 10.7v5.9" strokeLinecap="round" />
                                                <path d="M11.7 16.6v-5.9" strokeLinecap="round" />
                                                <path d="M11.7 13.3c0-1.5 1-2.6 2.6-2.6s2.5 1.1 2.5 2.9v3" strokeLinecap="round" strokeLinejoin="round" />
                                            </svg>
                                        </a>
                                        <a
                                            className="hero-way"
                                            href={`mailto:${site.contact.email}`}
                                            aria-label={`${copy.hero.email} ${site.contact.email}`}
                                        >
                                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                                                <rect x="3" y="5" width="18" height="14" rx="2.5" />
                                                <path d="m3.8 7.2 8.2 5.8 8.2-5.8" strokeLinecap="round" />
                                            </svg>
                                        </a>
                                    </div>
                                </div>
                                <div className="hero-actions">
                                    <div className="hero-row">
                                        <a className="btn" href="#work">
                                            {copy.hero.work}
                                            <span aria-hidden="true">↓</span>
                                        </a>
                                        <a className="btn btn-ghost" href="#summaries">
                                            {copy.hero.summaries}
                                            <span aria-hidden="true">↓</span>
                                        </a>
                                        <a className="btn btn-ghost" href="#cv">
                                            {copy.hero.cv}
                                            <span aria-hidden="true">↓</span>
                                        </a>
                                    </div>
                                </div>
                            </div>
                            <div className="hero-side" data-depth="0.13">
                                <figure className="portrait rv">
                                    <span className="portrait-halo" aria-hidden="true" />
                                    <img src={profile} alt={copy.hero.portraitAlt} />
                                    <span className="portrait-frame" aria-hidden="true" />
                                    <figcaption>
                                        <span>{siteCopy.footer.name}</span>
                                        <span>{copy.hero.portraitRole}</span>
                                    </figcaption>
                                </figure>
                            </div>
                        </div>

                        <div className="stats">
                            {stats.map((stat) => (
                                <div className="stat" key={stat.label}>
                                    <span className="stat-value" data-count={stat.value}>
                                        {stat.value}
                                    </span>
                                    <span className="stat-label">{stat.label}</span>
                                </div>
                            ))}
                        </div>
                    </section>

                    <div className="marquee" aria-hidden="true">
                        <div className="marquee-track">
                            {[0, 1].map((copy) => (
                                <div className="marquee-run" key={copy}>
                                    {marquee.map((item) => (
                                        <span key={item}>
                                            {item}
                                            <i>◆</i>
                                        </span>
                                    ))}
                                </div>
                            ))}
                        </div>
                    </div>

                    <section className="sec" id="practice">
                        <div className="sec-glow sec-glow--a" data-depth="0.03" aria-hidden="true" />
                        <span className="sec-ghost" aria-hidden="true" data-depth="0.06">01</span>
                        <div className="sec-head rv">
                            <span className="sec-num" dir="ltr"><b>{secNum('practice')}</b><i aria-hidden="true">/ {secTotal}</i></span>
                            <h2>{copy.practice.title}</h2>
                            <span className="sec-meta">{copy.practice.meta(roles.length)}</span>
                        </div>
                        <div className="tl">
                            <span className="tl-spine" aria-hidden="true" />
                            {roles.map((role, index) => (
                                <article className="tl-item rv" key={role.title + role.dates}>
                                    <div className="tl-date">
                                        {role.dates}
                                        {role.place && <span>{role.place}</span>}
                                    </div>
                                    <span className="tl-dot" aria-hidden="true" style={{ ['--i' as string]: index }} />
                                    <div className="tl-body">
                                        <h3>{role.title}</h3>
                                        <div className="tl-org">{role.org}</div>
                                        {role.note && <p>{role.note}</p>}
                                        <ul className="chips">
                                            {role.tags.map((tag) => (
                                                <li key={tag}>{tag}</li>
                                            ))}
                                        </ul>
                                    </div>
                                </article>
                            ))}
                        </div>
                    </section>

                    <section className="sec" id="work">
                        <div className="sec-glow sec-glow--b" data-depth="0.03" aria-hidden="true" />
                        <span className="sec-ghost" aria-hidden="true" data-depth="0.06">02</span>
                        <div className="sec-head rv">
                            <span className="sec-num" dir="ltr"><b>{secNum('work')}</b><i aria-hidden="true">/ {secTotal}</i></span>
                            <h2>{copy.work.title}</h2>
                            <span className="sec-meta">{copy.work.meta(projects.length)}</span>
                        </div>
                        <p className="sec-note rv">{copy.work.note}</p>
                        <div className="work-grid">
                            {projects.map((project, index) => (
                                <ProjectCard
                                    key={project.number}
                                    project={project}
                                    index={index}
                                    onOpen={(chosen) => {
                                        window.history.pushState({ pview: chosen.number }, '');
                                        setOpenProject(chosen);
                                    }}
                                />
                            ))}
                        </div>
                        {openProject && (
                            <ProjectView
                                project={openProject}
                                onOpenSheet={(index) => {
                                    window.history.pushState({ sheet: index }, '');
                                    setViewerIndex(index);
                                    setViewerProject(openProject);
                                }}
                                onClose={() => {
                                    closingRef.current = true;
                                    setOpenProject(null);
                                    window.history.back();
                                }}
                            />
                        )}
                        {viewerProject && (
                            <SheetViewer
                                project={viewerProject}
                                index={viewerIndex}
                                onIndex={setViewerIndex}
                                onClose={() => {
                                    closingRef.current = true;
                                    setViewerProject(null);
                                    window.history.back();
                                }}
                            />
                        )}
                    </section>

                    <section className="sec" id="services">
                        <div className="sec-glow sec-glow--a" data-depth="0.03" aria-hidden="true" />
                        <span className="sec-ghost" aria-hidden="true" data-depth="0.06">03</span>
                        <div className="sec-head rv">
                            <span className="sec-num" dir="ltr"><b>{secNum('services')}</b><i aria-hidden="true">/ {secTotal}</i></span>
                            <h2>{copy.services.title}</h2>
                            <span className="sec-meta">{copy.services.meta}</span>
                        </div>
                        <p className="sec-note rv">{services.intro}</p>
                        <div className="svc">
                            {services.items.map((item, itemIndex) => (
                                <article className="svc-item rv" key={item.title}>
                                    <span className="svc-num">{String(itemIndex + 1).padStart(2, '0')}</span>
                                    <h3>{item.title}</h3>
                                    <p>{item.text}</p>
                                    <ul className="chips">
                                        {item.tools.map((tool) => (
                                            <li key={tool}>{tool}</li>
                                        ))}
                                    </ul>
                                </article>
                            ))}
                        </div>
                        <p className="tools-line rv">
                            <span>{copy.services.software}</span>
                            {toolbox.items.map((tool) => tool.name).join(' · ')}
                        </p>
                    </section>

                    <section className="sec" id="summaries">
                        <div className="sec-glow sec-glow--b" data-depth="0.03" aria-hidden="true" />
                        <span className="sec-ghost" aria-hidden="true" data-depth="0.06">04</span>
                        <div className="sec-head rv">
                            <span className="sec-num" dir="ltr"><b>{secNum('summaries')}</b><i aria-hidden="true">/ {secTotal}</i></span>
                            <h2>{copy.summaries.title}</h2>
                            <span className="sec-meta">{copy.summaries.meta(summaryTotal, summaries.sets.length)}</span>
                        </div>
                        <p className="sec-note rv">{summaries.intro}</p>
                        <div className={`notes${notesWide ? ' notes--cols' : ''}`}>
                            {summaries.sets.map((set, setIndex) => {
                                const hasFiles = set.files.length > 0;
                                const isOpen = hasFiles && openSet === set.id;
                                const panelId = `summary-set-${set.id}`;
                                const headId = `summary-head-${set.id}`;
                                const count = hasFiles ? copy.summaries.files(set.files.length) : copy.summaries.none;
                                const headText = (
                                    <div className="note-head-text">
                                        <h3>{set.name}</h3>
                                        <p className="note-scope">{set.scope}</p>
                                    </div>
                                );
                                if (notesWide) {
                                    return (
                                        <article className="note-set rv" key={set.id}>
                                            <div className="note-head note-head--static">
                                                <span className="note-set-no">
                                                    {copy.summaries.set(String(setIndex + 1).padStart(2, '0'))}
                                                </span>
                                                {headText}
                                                <span className="note-count">{count}</span>
                                            </div>
                                            {hasFiles ? (
                                                <SummaryFiles files={set.files} />
                                            ) : (
                                                <p className="note-empty">{copy.summaries.empty}</p>
                                            )}
                                        </article>
                                    );
                                }
                                return (
                                    <article
                                        className={`note-set rv${isOpen ? ' is-open' : ''}`}
                                        key={set.id}
                                    >
                                        {hasFiles ? (
                                            <button
                                                type="button"
                                                className="note-head"
                                                id={headId}
                                                aria-expanded={isOpen}
                                                aria-controls={panelId}
                                                onClick={() => setOpenSet(isOpen ? null : set.id)}
                                            >
                                                <span className="note-set-no">
                                                    {copy.summaries.set(String(setIndex + 1).padStart(2, '0'))}
                                                </span>
                                                {headText}
                                                <span className="note-count">{count}</span>
                                                <span className="note-chev" aria-hidden="true" />
                                            </button>
                                        ) : (
                                            <div className="note-head note-head--static">
                                                <span className="note-set-no">
                                                    {copy.summaries.set(String(setIndex + 1).padStart(2, '0'))}
                                                </span>
                                                {headText}
                                                <span className="note-count">{count}</span>
                                            </div>
                                        )}
                                        {hasFiles && (
                                            <div
                                                className="note-panel"
                                                id={panelId}
                                                role="region"
                                                aria-labelledby={headId}
                                            >
                                                <SummaryFiles files={set.files} />
                                            </div>
                                        )}
                                    </article>
                                );
                            })}
                        </div>
                    </section>

                    <section className="sec" id="education">
                        <div className="sec-glow sec-glow--a" data-depth="0.03" aria-hidden="true" />
                        <span className="sec-ghost" aria-hidden="true" data-depth="0.06">05</span>
                        <div className="sec-head rv">
                            <span className="sec-num" dir="ltr"><b>{secNum('education')}</b><i aria-hidden="true">/ {secTotal}</i></span>
                            <h2>{copy.education.title}</h2>
                            <span className="sec-meta">{copy.education.meta}</span>
                        </div>
                        <div className="edu rv">
                            <div className="edu-when">
                                <span className="spec-label">{copy.education.cgpa}</span>
                                <span className="edu-year">{education.cgpa}</span>
                            </div>
                            <div className="edu-body">
                                <h3>{education.school}</h3>
                                <div className="tl-org">{education.program}</div>
                                <ul className="chips">
                                    {(education.tags as string[]).map((tag) => (
                                        <li key={tag}>{tag}</li>
                                    ))}
                                </ul>
                            </div>
                            <div className="edu-place">{education.place}</div>
                        </div>
                    </section>

                    <section className="sec" id="cv">
                        <div className="sec-glow sec-glow--b" data-depth="0.03" aria-hidden="true" />
                        <span className="sec-ghost" aria-hidden="true" data-depth="0.06">06</span>
                        <div className="sec-head rv">
                            <span className="sec-num" dir="ltr"><b>{secNum('cv')}</b><i aria-hidden="true">/ {secTotal}</i></span>
                            <h2>{copy.cv.title}</h2>
                            <span className="sec-meta">{copy.cv.meta}</span>
                        </div>
                        <p className="sec-note rv">{siteCopy.cvNote}</p>
                        <div className="cv-open rv">
                            <a className="btn" href={cvHref} target="_blank" rel="noopener noreferrer">
                                {copy.cv.open} <span aria-hidden="true">↗</span>
                            </a>
                            <a className="btn btn-ghost" href={cvHref} download="Ahmed Yahia - CV.pdf">
                                {copy.cv.download} <span aria-hidden="true">↓</span>
                            </a>
                        </div>
                        <div className="cv-grid">
                            <div className="cv-card rv">
                                <span className="spec-label">{copy.cv.courses}</span>
                                <ul className="cv-list">
                                    {courses.map((course) => (
                                        <li key={course.name}>
                                            <span>{course.name}</span>
                                            <em>{course.meta}</em>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                            <div className="cv-card rv">
                                <span className="spec-label">{copy.cv.software}</span>
                                <ul className="chips">
                                    {software.map((tool) => (
                                        <li key={tool}>{tool}</li>
                                    ))}
                                </ul>
                                <div className="cv-note">{copy.cv.softwareNote}</div>
                            </div>
                            <div className="cv-card rv">
                                <span className="spec-label">{copy.cv.languages}</span>
                                <ul className="cv-list">
                                    {languages.map((language) => (
                                        <li key={language.name}>
                                            <span>{language.name}</span>
                                            <em>{language.level}</em>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                            <div className="cv-card rv">
                                <span className="spec-label">{copy.cv.alsoDesigned}</span>
                                <ul className="cv-list">
                                    {alsoDesigned.map((item) => (
                                        <li key={item}>
                                            <span>{item}</span>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        </div>
                    </section>
                </main>

                <footer className="ft">
                    <div className="glow g3" aria-hidden="true" />
                    <div className="ft-in">
                        <div className="ft-top">
                            <div>
                                <div className="kicker">
                                    <span className="kicker-line" aria-hidden="true" />
                                    {siteCopy.eyebrow}
                                </div>
                                <h2>{siteCopy.footer.name}</h2>
                                <p>{siteCopy.footer.about}</p>
                            </div>
                            <div className="ft-contact">
                                <a href="#cv">
                                    <span className="ft-label">{copy.footer.cv}</span>
                                    <span className="ft-value">{copy.footer.cvValue}</span>
                                    <span className="ft-arrow" aria-hidden="true">↗</span>
                                </a>
                                <a href={site.contact.linkedin}>
                                    <span className="ft-label">{copy.footer.linkedin}</span>
                                    <span className="ft-value">{site.contact.linkedinLabel}</span>
                                    <span className="ft-arrow" aria-hidden="true">↗</span>
                                </a>
                                <a href={`mailto:${site.contact.email}`}>
                                    <span className="ft-label">{copy.footer.email}</span>
                                    <span className="ft-value">{site.contact.email}</span>
                                    <span className="ft-arrow" aria-hidden="true">→</span>
                                </a>
                                <a href={`tel:${site.contact.phone}`}>
                                    <span className="ft-label">{copy.footer.phone}</span>
                                    <span className="ft-value">{site.contact.phoneLabel}</span>
                                    <span className="ft-arrow" aria-hidden="true">→</span>
                                </a>
                            </div>
                        </div>
                        <div className="ft-bottom">
                            <span>{siteCopy.footer.copyright}</span>
                            <span>{siteCopy.footer.role}</span>
                        </div>
                    </div>
                </footer>
            </div>
        </>
        </CopyContext.Provider>
    );
}
