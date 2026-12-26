(function () {
  'use strict';

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const enableMotionBtn = document.getElementById('enable-motion-btn');
  let motionForced = document.documentElement.classList.contains('force-motion');

  function shouldReduceMotion() {
    return prefersReducedMotion.matches && !motionForced;
  }

  // -------------------------------------------------------------------------
  // 1. Initial Black Screen Intro + Multi-Directional Section Assembly
  //    - Hero (1-3): Right -> Left -> Right
  //    - Intro (4-6): Left -> Right -> Left
  //    - Action (7-11): Left -> Right -> Left -> Right -> Left
  //    - Case Studies / Work (12-14): Right -> Left -> Right
  //    - About Me (15): Left
  // -------------------------------------------------------------------------
  const panels = Array.from(document.querySelectorAll('[data-comic-panel]'));
  const getPanel = (num) => document.querySelector(`[data-comic-panel="${num}"]`);

  const sectionAssemblies = {
    'hero-sequence': {
      panels: [1, 2, 3].map(getPanel).filter(Boolean),
      delays: [520, 880, 1240],
    },
    intro: {
      panels: [4, 5, 6].map(getPanel).filter(Boolean),
      delays: [120, 360, 580],
    },
    action: {
      panels: [7, 8, 9, 10, 11].map(getPanel).filter(Boolean),
      delays: [120, 340, 560, 760, 960],
    },
    'case-studies': {
      panels: [12, 13, 14].map(getPanel).filter(Boolean),
      delays: [120, 380, 640],
    },
    'about-me': {
      panels: [15].map(getPanel).filter(Boolean),
      delays: [160],
    },
  };

  const assemblyPanels = sectionAssemblies['hero-sequence'].panels;
  const scrollPanels = panels.filter((panel) => !assemblyPanels.includes(panel));
  let activeTimers = [];
  let sectionTimers = [];
  let panelObserver = null;
  const manuallyAssembling = new Set();

  function revealPanel(panel) {
    if (panel) {
      panel.classList.add('is-revealed');
    }
  }

  function revealAllImmediately() {
    panels.forEach(revealPanel);
  }

  function clearAllTimers() {
    activeTimers.forEach((id) => window.clearTimeout(id));
    activeTimers = [];
    sectionTimers.forEach((id) => window.clearTimeout(id));
    sectionTimers = [];
  }

  function runSectionAssembly(sectionId, initialDelayOffset) {
    const group = sectionAssemblies[sectionId];
    if (!group || shouldReduceMotion()) return;

    sectionTimers.forEach((id) => window.clearTimeout(id));
    sectionTimers = [];
    manuallyAssembling.clear();

    group.panels.forEach((panel) => {
      panel.classList.remove('is-revealed');
      manuallyAssembling.add(panel);
    });
    void document.body.offsetWidth;

    group.panels.forEach((panel, index) => {
      const delay = (group.delays[index] ?? 120 + index * 240) + (initialDelayOffset || 0);
      const timerId = window.setTimeout(() => {
        revealPanel(panel);
        manuallyAssembling.delete(panel);
        if (panelObserver) panelObserver.unobserve(panel);
      }, delay);
      sectionTimers.push(timerId);
    });
  }

  function startAnimations(resetPanels) {
    clearAllTimers();
    if (panelObserver) {
      panelObserver.disconnect();
      panelObserver = null;
    }
    manuallyAssembling.clear();

    if (resetPanels) {
      panels.forEach((panel) => panel.classList.remove('is-revealed'));
      void document.body.offsetWidth;
    }

    if (shouldReduceMotion() || !('IntersectionObserver' in window)) {
      revealAllImmediately();
      return;
    }

    // Phase A: Blank black screen + header bar -> top 3 panels assemble Right -> Left -> Right
    sectionAssemblies['hero-sequence'].panels.forEach((panel, index) => {
      const delay = sectionAssemblies['hero-sequence'].delays[index];
      const timerId = window.setTimeout(() => {
        revealPanel(panel);
      }, delay);
      activeTimers.push(timerId);
    });

    // Phase B: Scroll-triggered assembly for Intro, Action, Case Studies, and About Me
    const pairedTriggers = new Map([
      ['4', [getPanel(5), getPanel(6)]],
      ['7', [getPanel(8)]],
    ]);

    panelObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const target = entry.target;
            if (manuallyAssembling.has(target)) return;
            revealPanel(target);
            observer.unobserve(target);

            const panelId = target.getAttribute('data-comic-panel');
            const partners = pairedTriggers.get(panelId);
            if (partners) {
              partners.forEach((partner, idx) => {
                if (partner && !partner.classList.contains('is-revealed') && !manuallyAssembling.has(partner)) {
                  const t = window.setTimeout(() => {
                    revealPanel(partner);
                    observer.unobserve(partner);
                  }, 220 * (idx + 1));
                  activeTimers.push(t);
                }
              });
            }
          }
        });
      },
      {
        threshold: 0.14,
        rootMargin: '0px 0px -44px 0px',
      }
    );

    const observerStartTimer = window.setTimeout(() => {
      scrollPanels.forEach((panel) => {
        if (panelObserver) panelObserver.observe(panel);
      });
    }, 1150);
    activeTimers.push(observerStartTimer);
  }

  // Show the subtle override button when OS reduced-motion is active so the user
  // can still play all animations on demand in Chrome without changing OS settings.
  if (prefersReducedMotion.matches && !motionForced && enableMotionBtn) {
    enableMotionBtn.hidden = false;
    enableMotionBtn.addEventListener('click', () => {
      motionForced = true;
      document.documentElement.classList.add('force-motion', 'js-animations');
      enableMotionBtn.hidden = true;
      window.scrollTo({ top: 0, behavior: 'auto' });
      startAnimations(true);
    });
  }

  // Re-assemble any section cleanly when clicking its header shortcut button
  document.querySelectorAll('[data-nav-section]').forEach((link) => {
    link.addEventListener('click', () => {
      const targetId = link.getAttribute('data-nav-section');
      if (!targetId || !sectionAssemblies[targetId]) return;
      const offset = targetId === 'hero-sequence' ? 0 : 260;
      runSectionAssembly(targetId, offset);
    });
  });

  prefersReducedMotion.addEventListener('change', (e) => {
    if (e.matches && !motionForced) {
      clearAllTimers();
      if (panelObserver) panelObserver.disconnect();
      revealAllImmediately();
      if (enableMotionBtn) enableMotionBtn.hidden = false;
    }
  });

  startAnimations(false);

  // -------------------------------------------------------------------------
  // 2. Scroll Progress Rail & Sticky Header Scroll-Spy Navigation
  // -------------------------------------------------------------------------
  const progressBar = document.getElementById('scroll-progress');

  function updateScrollProgress() {
    if (!progressBar) return;
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    const ratio = maxScroll > 0 ? Math.min(1, Math.max(0, window.scrollY / maxScroll)) : 0;
    progressBar.style.transform = `scaleX(${ratio})`;
  }

  window.addEventListener('scroll', updateScrollProgress, { passive: true });
  window.addEventListener('resize', updateScrollProgress, { passive: true });
  updateScrollProgress();

  // Keep Panel 5's revolving holographic logos locked to the character's palm
  // across desktop, tablet, and mobile object-right-top image scaling.
  function positionPalmOrbit() {
    const img = document.getElementById('panel5-holo-img');
    const orbit = document.getElementById('palm-holo-orbit');
    if (!img || !orbit || !orbit.parentElement) return;

    const container = orbit.parentElement;
    const cw = container.clientWidth;
    const ch = container.clientHeight;
    if (!cw || !ch) return;

    const natW = img.naturalWidth || 1600;
    const natH = img.naturalHeight || 900;
    const scale = Math.max(cw / natW, ch / natH);
    const renderedW = natW * scale;
    const renderedH = natH * scale;

    // object-right-top anchors image right edge to cw and top edge to 0
    const offsetX = cw - renderedW;
    const palmX = offsetX + renderedW * 0.59;
    const palmY = renderedH * 0.41;

    orbit.style.left = `${palmX}px`;
    orbit.style.top = `${palmY}px`;
  }

  const panel5Img = document.getElementById('panel5-holo-img');
  if (panel5Img) {
    if (panel5Img.complete) {
      positionPalmOrbit();
    } else {
      panel5Img.addEventListener('load', positionPalmOrbit, { once: true });
    }
  }
  window.addEventListener('resize', positionPalmOrbit, { passive: true });
  requestAnimationFrame(positionPalmOrbit);

  const navLinks = Array.from(document.querySelectorAll('[data-nav-section]'));
  const sections = navLinks
    .map((link) => {
      const id = link.getAttribute('data-nav-section');
      const el = document.getElementById(id);
      return el ? { id, el, link } : null;
    })
    .filter(Boolean);

  function setActiveNav(activeId) {
    navLinks.forEach((link) => {
      const isMatch = link.getAttribute('data-nav-section') === activeId;
      link.classList.toggle('is-active', isMatch);
      if (isMatch) {
        link.setAttribute('aria-current', 'location');
      } else {
        link.removeAttribute('aria-current');
      }
    });
  }

  if ('IntersectionObserver' in window && sections.length > 0) {
    const navObserver = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible.length > 0) {
          setActiveNav(visible[0].target.id);
        }
      },
      {
        rootMargin: '-25% 0px -55% 0px',
        threshold: [0.05, 0.2, 0.5],
      }
    );

    sections.forEach(({ el }) => navObserver.observe(el));
  }

  // -------------------------------------------------------------------------
  // 3. Case-Study Issue Reader Modal
  // -------------------------------------------------------------------------
  const issues = [
    {
      title: 'ISSUE #01: MEJORA — HABIT TRACKER',
      meta: 'ROLE: PRODUCT & UX/UI • 15-PAGE PDF CASE STUDY • 35 SCREENS',
      img: 'assets/images/mission_01_mejora_hero_thumb.jpg',
      alt: 'Mejora Habit Tracker Hi-Fi mobile screens showing onboarding, 12-day streak home, and weekly statistics',
      metric: '35 SCREENS • 15 PAGES',
      outcome:
        'Replaces harsh all-or-nothing streak resets with forgiving Habit Strength scoring, 14-week consistency heatmaps, mood tracking, focus locks, and peer habit collabs.',
      problem:
        'Busy students and young professionals abandon self-improvement goals due to competing schedules, phone distractions, rigid streak resets, and lack of grounded peer accountability.',
      process:
        'Conducted 6 qualitative interviews, defined persona Victor, audited 4 top Play Store competitors (4.7★), synthesized 9 concepts into a full Site Map, strict 5-color system, wireframes, and 35 Hi-Fi screens.',
    },
    {
      title: 'ISSUE #02: INSTAGRAM REELS PLAYLISTS',
      meta: 'ROLE: UX/UI DESIGNER • 13-PAGE PDF CASE STUDY • 35 SCREENS',
      img: 'assets/images/mission_02_ig_playlists_hero_thumb.jpg',
      alt: 'Instagram Reels Playlists Hi-Fi screens thumbnail showing Playlist Player, Episodes Drawer, and Creator Organizer',
      metric: '35 SCREENS • 13 PAGES',
      outcome:
        'Replaces the ~150-Reels profile scroll hunt with an in-player Watch full series pill, slide-up Episodes Drawer, Auto-Next playback, and a dedicated Profile Playlists tab.',
      problem:
        'Viewers abandon multi-part Reels when searching buried Part 1 and Part 2 posts, while creators have no native way to group series without migrating audiences to YouTube.',
      process:
        'Synthesized 3 user interviews into empathy maps, 6 FigJam affinity themes, dual personas (Rohan & Dev), and a 3-platform SWOT benchmark before delivering 12 wireframes, 23 Hi-Fi screens, and an 18-token Light/Dark UI kit.',
    },
    {
      title: 'ISSUE #03: LIVE CANVAS DESIGN SYSTEM',
      meta: 'ROLE: DESIGN SYSTEMS LEAD • TIMELINE: 12 WEEKS • PLATFORM: WEB APP',
      img: 'assets/images/mission_03_collab.jpg',
      alt: 'Multiplayer collaborative design system canvas comic illustration',
      metric: '3.2X FASTER HANDOFF',
      outcome:
        'Cut design-to-engineering handoff time by 3.2x and unified 40+ reusable components across 4 product squads.',
      problem:
        'Engineers and designers maintained separate component libraries, causing visual drift and slow QA cycles before every release.',
      process:
        'Audited 180 UI screens, established shared semantic tokens, and co-built an interactive multiplayer spec inspector.',
    },
  ];

  const issueModal = document.getElementById('issue-modal');
  let activeIssueIdx = 0;

  function renderIssue(idx) {
    activeIssueIdx = (idx + issues.length) % issues.length;
    const item = issues[activeIssueIdx];
    const titleEl = document.getElementById('issue-modal-title');
    const metaEl = document.getElementById('issue-modal-meta');
    const imgEl = document.getElementById('issue-modal-img');
    const metricEl = document.getElementById('issue-modal-metric');
    const outcomeEl = document.getElementById('issue-modal-outcome');
    const problemEl = document.getElementById('issue-modal-problem');
    const processEl = document.getElementById('issue-modal-process');

    if (titleEl) titleEl.textContent = item.title;
    if (metaEl) metaEl.textContent = item.meta;
    if (imgEl) {
      imgEl.src = item.img;
      imgEl.alt = item.alt;
    }
    if (metricEl) metricEl.textContent = item.metric;
    if (outcomeEl) outcomeEl.textContent = item.outcome;
    if (problemEl) problemEl.textContent = item.problem;
    if (processEl) processEl.textContent = item.process;
  }

  document.querySelectorAll('[data-open-issue]').forEach((trigger) => {
    trigger.addEventListener('click', () => {
      const idx = Number(trigger.getAttribute('data-open-issue')) || 0;
      renderIssue(idx);
      if (issueModal && typeof issueModal.showModal === 'function') {
        issueModal.showModal();
      }
    });
  });

  document.getElementById('close-issue-modal')?.addEventListener('click', () => {
    issueModal?.close();
  });

  document.getElementById('modal-prev-issue')?.addEventListener('click', () => {
    renderIssue(activeIssueIdx - 1);
  });

  document.getElementById('modal-next-issue')?.addEventListener('click', () => {
    renderIssue(activeIssueIdx + 1);
  });

  document.querySelectorAll('dialog').forEach((dialog) => {
    dialog.addEventListener('click', (event) => {
      if (event.target === dialog) {
        dialog.close();
      }
    });
  });

  // -------------------------------------------------------------------------
  // 4. Signal / Contact Modal (Panel 15 About Me CTA)
  // -------------------------------------------------------------------------
  const signalModal = document.getElementById('signal-modal');
  const signalForm = document.getElementById('signal-form');
  const signalFeedback = document.getElementById('signal-feedback');

  document.querySelectorAll('[data-open-signal]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (signalFeedback) signalFeedback.hidden = true;
      if (signalModal && typeof signalModal.showModal === 'function') {
        signalModal.showModal();
      }
    });
  });

  document.getElementById('close-signal-modal')?.addEventListener('click', () => {
    signalModal?.close();
  });

  signalForm?.addEventListener('submit', (event) => {
    event.preventDefault();
    const nameInput = document.getElementById('signal-name');
    const sender = nameInput?.value.trim() || 'Hero';
    if (signalFeedback) {
      signalFeedback.textContent = `SIGNAL LOCKED, ${sender.toUpperCase()}! Thanks for reaching out — Ritam will reply shortly.`;
      signalFeedback.hidden = false;
    }
    signalForm.reset();
  });

  // -------------------------------------------------------------------------
  // 5. About Me Interactive Comic Photo Cards (Click / Tap Pin Toggle)
  // -------------------------------------------------------------------------
  const aboutCards = Array.from(document.querySelectorAll('[data-about-card]'));
  aboutCards.forEach((card) => {
    card.addEventListener('click', () => {
      const willPin = !card.classList.contains('is-pinned');
      aboutCards.forEach((other) => {
        other.classList.remove('is-pinned');
        other.setAttribute('aria-pressed', 'false');
      });
      if (willPin) {
        card.classList.add('is-pinned');
        card.setAttribute('aria-pressed', 'true');
      }
    });
  });
})();
