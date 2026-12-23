(function () {
  'use strict';

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  // -------------------------------------------------------------------------
  // 1. Initial Black Screen Intro + Top 3 Panels Assemble (Right -> Left -> Right)
  //    Then Scroll-Triggered Reveals for Panels 4-15
  // -------------------------------------------------------------------------
  const panels = Array.from(document.querySelectorAll('[data-comic-panel]'));
  const assemblyPanels = [
    document.querySelector('[data-comic-panel="1"]'),
    document.querySelector('[data-comic-panel="2"]'),
    document.querySelector('[data-comic-panel="3"]'),
  ].filter(Boolean);
  const scrollPanels = panels.filter((panel) => !assemblyPanels.includes(panel));

  function revealPanel(panel) {
    if (panel) {
      panel.classList.add('is-revealed');
    }
  }

  function revealAllImmediately() {
    panels.forEach(revealPanel);
  }

  if (prefersReducedMotion.matches || !('IntersectionObserver' in window)) {
    revealAllImmediately();
  } else {
    // Phase A: Pause briefly on the blank black screen showing ONLY the header bar,
    // then assemble the top 3 panels in sequence: Right (1) -> Left (2) -> Right (3).
    const assemblyTimingsMs = [520, 880, 1240];
    const assemblyTimers = [];

    assemblyPanels.forEach((panel, index) => {
      const delay = assemblyTimingsMs[index] ?? 520 + index * 360;
      const timerId = window.setTimeout(() => {
        revealPanel(panel);
      }, delay);
      assemblyTimers.push(timerId);
    });

    // Phase B: Observe panels 4-15 only after the initial black-screen beat
    // so tall viewports don't bypass the dramatic black-screen header intro.
    const panelObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            revealPanel(entry.target);
            observer.unobserve(entry.target);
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
        panelObserver.observe(panel);
      });
    }, 1150);

    // Fallback: if OS reduced-motion is enabled dynamically while open
    prefersReducedMotion.addEventListener('change', (e) => {
      if (e.matches) {
        assemblyTimers.forEach((id) => window.clearTimeout(id));
        window.clearTimeout(observerStartTimer);
        panelObserver.disconnect();
        revealAllImmediately();
      }
    });
  }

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
      title: 'ISSUE #01: 2-TAP CHECKOUT RESCUE',
      meta: 'ROLE: LEAD PRODUCT DESIGNER • TIMELINE: 8 WEEKS • PLATFORM: IOS & ANDROID',
      img: 'assets/images/mission_01_fintech.jpg',
      alt: 'Fintech 2-tap mobile checkout comic screen mockup',
      metric: '+42% CONVERSION',
      outcome:
        'Reduced checkout time from 3m 10s to 24 seconds, lifting mobile completion by +42% and cutting support tickets by 28%.',
      problem:
        'First-time buyers faced 9 fragmented screens with hidden fee surprises, causing a 64% drop-off before confirming payment.',
      process:
        'Ran 14 moderated usability sessions, mapped friction points, and prototyped a single-sheet biometric confirmation flow in Figma.',
    },
    {
      title: 'ISSUE #02: PATIENT PULSE DASHBOARD',
      meta: 'ROLE: SENIOR UX DESIGNER • TIMELINE: 10 WEEKS • PLATFORM: WEB & MOBILE',
      img: 'assets/images/mission_02_health.jpg',
      alt: 'Healthcare patient pulse dashboard comic UI mockup',
      metric: '-38% DROP-OFF',
      outcome:
        'Daily check-in adherence jumped 38% within 60 days, earning a 4.8/5 patient clarity score across pilot clinics.',
      problem:
        'Patients felt overwhelmed by clinical terminology and dense charts, leading them to abandon their daily recovery log after week one.',
      process:
        'Shadowed 8 nurses and 12 patients, simplified medical jargon into plain-language cards, and tested visual streak rings.',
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
})();
