/**
 * PM Work Translator - App logic
 * Transforms raw product notes into structured PM deliverables (no external API).
 * Includes Translator Mode, PRD Generator Mode, and AI PRD Generator (mock API for now).
 */

(function () {
  'use strict';

  const STORAGE_KEY = 'pm-translator-input';
  const MODE_STORAGE_KEY = 'pm-translator-mode';

  const SECTION_IDS = [
    'problem',
    'goals',
    'risks',
    'assumptions',
    'epics',
    'userStories',
    'stakeholders'
  ];

  const SECTION_LABELS = {
    problem: 'Problem Statement',
    goals: 'Goals',
    risks: 'Risks',
    assumptions: 'Assumptions',
    epics: 'Epics',
    userStories: 'User Stories',
    stakeholders: 'Stakeholder Summary'
  };

  const SECTION_HEADERS = {
    problem: ['problem statement', 'problem:', 'problems:', 'the problem', 'context'],
    goals: ['goals:', 'goal:', 'objectives:', 'objectives', 'success criteria'],
    risks: ['risks:', 'risk:', 'risk factors'],
    assumptions: ['assumptions:', 'assumption:', 'we assume'],
    epics: ['epics:', 'epic:', 'theme:'],
    userStories: ['user stories:', 'user story:', 'stories:', 'as a ', 'as an '],
    stakeholders: ['stakeholders:', 'stakeholder:', 'stakeholder summary', 'team:', 'contacts']
  };

  const SAMPLE_DATA = `Project: Customer Portal Migration
We're moving from Legacy Portal v2 to the new Cloud Platform. Target launch Q2.

Problem Statement:
The old portal is slow and has no mobile support. Support tickets are piling up about login and password reset issues. Sales says we're losing deals because the demo looks outdated.

Goals:
- Migrate 100% of active users by end of Q2
- Zero data loss; maintenance window under 2 hours
- New portal must meet WCAG 2.1 AA for accessibility
- Reduce support tickets related to login by 50% within 90 days

Risks:
- Legacy API deprecation timeline might slip; we have a fallback plan
- Support team training not yet scheduled
- Possible resistance from power users who know the old UI

Assumptions:
- New platform can handle 2x current peak load (confirmed by platform team)
- SSO will be ready by March
- No custom integrations in first release; we'll add top 3 in phase 2
- Budget for training and comms is approved

Epics:
E1: Auth & SSO integration
E2: Data migration pipeline and validation
E3: UI parity and responsive design
E4: Training, comms, and cutover

User Stories:
- As a customer I want to log in with SSO so that I use one password across tools.
- As support I want to see migration status per account so that I can help users.
- As an admin I want to run migration in batches so that we control risk.
- As a sales rep I want updated demo scripts so that I can show the new portal.

Stakeholder Summary:
- Product: Jane (lead), owns scope and timeline
- Engineering: Mike (migration), Sarah (platform)
- Support: Tom (training and rollout)
- Sales: Lisa (demo and customer comms)`;

  const PRD_SECTION_IDS = [
    'title',
    'problem',
    'background',
    'goals',
    'nonGoals',
    'usersStakeholders',
    'proposedSolution',
    'functionalReqs',
    'nonFunctionalReqs',
    'risks',
    'assumptions',
    'dependencies',
    'successMetrics',
    'openQuestions'
  ];

  const PRD_SECTION_LABELS = {
    title: 'Title',
    problem: 'Problem Statement',
    background: 'Background / Context',
    goals: 'Goals',
    nonGoals: 'Non-Goals',
    usersStakeholders: 'Users / Stakeholders',
    proposedSolution: 'Proposed Solution',
    functionalReqs: 'Functional Requirements',
    nonFunctionalReqs: 'Non-Functional Requirements',
    risks: 'Risks',
    assumptions: 'Assumptions',
    dependencies: 'Dependencies',
    successMetrics: 'Success Metrics',
    openQuestions: 'Open Questions'
  };

  const PRD_HEADERS = {
    title: ['title:', 'product:', 'feature:', 'name:'],
    problem: ['problem statement', 'problem:', 'problems:'],
    background: ['background', 'context:', 'background / context', 'overview'],
    goals: ['goals:', 'goal:', 'objectives:'],
    nonGoals: ['non-goals', 'out of scope', 'not in scope'],
    usersStakeholders: ['users', 'stakeholders:', 'users / stakeholders', 'audience'],
    proposedSolution: ['proposed solution', 'solution:', 'approach'],
    functionalReqs: ['functional requirements', 'functional reqs', 'requirements:'],
    nonFunctionalReqs: ['non-functional', 'nfr', 'non-functional requirements'],
    risks: ['risks:', 'risk:'],
    assumptions: ['assumptions:', 'assumption:'],
    dependencies: ['dependencies:', 'dependency:'],
    successMetrics: ['success metrics', 'metrics:', 'success criteria'],
    openQuestions: ['open questions', 'questions:', 'tbd']
  };

  const SAMPLE_PRD_DATA = `Feature: In-App Notification Center

Title: In-App Notification Center for Web & Mobile

Problem Statement:
Users miss important updates (order status, messages, deadlines) because we only send email. Support tickets show confusion about "where to see alerts" and low engagement with email digests.

Background / Context:
We're a B2B platform with web and mobile apps. Email is the only notification channel today. Product and support have requested a centralized in-app notification center for 2+ years. This is a Q2 priority.

Goals:
- Let users view and manage all notifications in one place (web and mobile)
- Support at least: order updates, messages @mention, and deadline reminders
- Reduce "where is my update?" support tickets by 40%
- Lay foundation for push notifications in a later phase

Non-Goals:
- Push notifications (phase 2)
- Email digest changes (separate initiative)
- Custom notification rules by user (future)

Users / Stakeholders:
- End users: need to see and act on notifications without checking email
- Support: fewer "I didn't get it" tickets
- Product: single place to measure notification engagement

Proposed Solution:
Add a notification bell icon in the header (web and mobile) that opens a dropdown/panel. List notifications newest first, with read/unread state and optional "Mark all read." Link each item to the relevant object (order, thread, etc.). No new backend; use existing event pipeline and a new notifications API read endpoint.

Functional Requirements:
- Bell icon in header; badge count for unread
- List: title, body snippet, timestamp, deep link; max 50 visible, "Load more" if needed
- Mark as read on open or via action; mark all read
- Filter or tab: All / Unread (optional for v1)
- Real-time updates via existing WebSocket where available

Non-Functional Requirements:
- List load < 500ms p95; mark-read < 200ms
- Accessible (keyboard, screen reader, WCAG 2.1 AA)
- Works offline: show cached list; sync when back online

Risks:
- Backend event pipeline may need scaling if we add more event types
- Mobile WebSocket usage could affect battery; we'll monitor

Assumptions:
- Existing auth and tenant context are sufficient for scoping notifications
- Design will re-use existing list and empty-state patterns
- One backend team can deliver read API and event wiring in 4–6 weeks

Dependencies:
- Backend: notifications read API and event emission
- Design: final UI for bell, list, empty state
- Analytics: events for open, click, mark read

Success Metrics:
- % of DAU opening notification center at least once (target: 30% within 90 days)
- Reduction in support tickets containing "notification" or "alert" (target: 40%)
- Time to first notification read after creation (target: < 24h for 80% of notifications)

Open Questions:
- Do we need in-app preferences (e.g. mute by type) in v1?
- Should we show notifications from all workspaces or only current?`;

  /** Mock AI PRD response for UI/backend integration. Replace with real API call later. */
  const MOCK_AI_PRD_RESPONSE = {
    title: 'In-App Notification Center for Web & Mobile',
    problem: 'Users miss important updates (order status, messages, deadlines) because we only send email. Support tickets show confusion about "where to see alerts" and low engagement with email digests.',
    background: 'We\'re a B2B platform with web and mobile apps. Email is the only notification channel today. Product and support have requested a centralized in-app notification center for 2+ years. This is a Q2 priority.',
    goals: '• Let users view and manage all notifications in one place (web and mobile)\n• Support at least: order updates, messages @mention, and deadline reminders\n• Reduce "where is my update?" support tickets by 40%\n• Lay foundation for push notifications in a later phase',
    nonGoals: '• Push notifications (phase 2)\n• Email digest changes (separate initiative)\n• Custom notification rules by user (future)',
    usersStakeholders: '• End users: need to see and act on notifications without checking email\n• Support: fewer "I didn\'t get it" tickets\n• Product: single place to measure notification engagement',
    proposedSolution: 'Add a notification bell icon in the header (web and mobile) that opens a dropdown/panel. List notifications newest first, with read/unread state and optional "Mark all read." Link each item to the relevant object (order, thread, etc.). Use existing event pipeline and a new notifications API read endpoint.',
    functionalReqs: '• Bell icon in header; badge count for unread\n• List: title, body snippet, timestamp, deep link; max 50 visible, "Load more" if needed\n• Mark as read on open or via action; mark all read\n• Filter or tab: All / Unread (optional for v1)\n• Real-time updates via existing WebSocket where available',
    nonFunctionalReqs: '• List load < 500ms p95; mark-read < 200ms\n• Accessible (keyboard, screen reader, WCAG 2.1 AA)\n• Works offline: show cached list; sync when back online',
    risks: '• Backend event pipeline may need scaling if we add more event types\n• Mobile WebSocket usage could affect battery; we\'ll monitor',
    assumptions: '• Existing auth and tenant context are sufficient for scoping notifications\n• Design will re-use existing list and empty-state patterns\n• One backend team can deliver read API and event wiring in 4–6 weeks',
    dependencies: '• Backend: notifications read API and event emission\n• Design: final UI for bell, list, empty state\n• Analytics: events for open, click, mark read',
    successMetrics: '• % of DAU opening notification center at least once (target: 30% within 90 days)\n• Reduction in support tickets containing "notification" or "alert" (target: 40%)\n• Time to first notification read after creation (target: < 24h for 80% of notifications)',
    openQuestions: '• Do we need in-app preferences (e.g. mute by type) in v1?\n• Should we show notifications from all workspaces or only current?'
  };

  const AI_PRD_SAMPLE_NOTES = `Rough idea: in-app notification center

We only have email today. Users miss updates, support gets "where do I see this?" all the time. Sales says we look outdated.

Want: one place in the app (web + mobile) to see all notifications - orders, messages, deadlines. Bell icon, list, read/unread. Maybe mark all read.
Goals: fewer support tickets, one place for alerts, pave the way for push later.
Out of scope for now: push, changing email digests, custom rules.
Need: backend read API, design for bell + list, analytics.`;

  const elements = {};
  var lastGeneratedPRD = null;
  var lastGeneratedAIPRD = null;

  function getElements() {
    elements.rawNotes = document.getElementById('raw-notes');
    elements.btnTranslate = document.getElementById('btn-translate');
    elements.btnSample = document.getElementById('btn-sample');
    elements.btnClear = document.getElementById('btn-clear');
    elements.outputCards = document.getElementById('output-cards');
    elements.placeholder = document.getElementById('output-placeholder');
    elements.modeTranslator = document.getElementById('mode-translator');
    elements.modePrd = document.getElementById('mode-prd');
    elements.translatorActions = document.querySelector('.translator-actions');
    elements.prdActions = document.querySelector('.prd-actions');
    elements.translatorOutput = document.querySelector('.translator-output');
    elements.prdOutput = document.querySelector('.prd-output');
    elements.btnGeneratePrd = document.getElementById('btn-generate-prd');
    elements.btnSamplePrd = document.getElementById('btn-sample-prd');
    elements.btnClearPrd = document.getElementById('btn-clear-prd');
    elements.btnCopyPrd = document.getElementById('btn-copy-prd');
    elements.btnExportMd = document.getElementById('btn-export-md');
    elements.prdDocument = document.getElementById('prd-document');
    elements.prdPlaceholder = document.getElementById('prd-placeholder');
    elements.modeAiPrd = document.getElementById('mode-ai-prd');
    elements.aiPrdActions = document.querySelector('.ai-prd-actions');
    elements.aiPrdOutput = document.querySelector('.ai-prd-output');
    elements.btnGenerateAiPrd = document.getElementById('btn-generate-ai-prd');
    elements.btnSampleAiPrd = document.getElementById('btn-sample-ai-prd');
    elements.btnClearAiPrd = document.getElementById('btn-clear-ai-prd');
    elements.btnCopyAiPrd = document.getElementById('btn-copy-ai-prd');
    elements.btnExportAiMd = document.getElementById('btn-export-ai-md');
    elements.aiPrdDocument = document.getElementById('ai-prd-document');
    elements.aiPrdPlaceholder = document.getElementById('ai-prd-placeholder');
    elements.aiPrdLoading = document.getElementById('ai-prd-loading');
    elements.aiPrdError = document.getElementById('ai-prd-error');
    elements.aiPrdErrorMessage = document.getElementById('ai-prd-error-message');
    elements.btnAiPrdRetry = document.getElementById('btn-ai-prd-retry');
  }

  function getSectionForLinePRD(line) {
    const lower = line.toLowerCase().trim();
    if (!lower) return null;
    for (const [sectionId, headers] of Object.entries(PRD_HEADERS)) {
      for (const header of headers) {
        if (lower === header || lower === header + ':') return sectionId;
        if (lower.startsWith(header) && (lower.endsWith(':') || header.length > 6)) return sectionId;
        if (lower.includes(header) && lower.length < 60) return sectionId;
      }
    }
    return null;
  }

  function parsePRDSections(rawText) {
    const result = {};
    PRD_SECTION_IDS.forEach(function (id) { result[id] = []; });
    const lines = rawText.split(/\r?\n/);
    let currentSection = null;
    let currentLines = [];
    let leadingLines = [];

    function flush() {
      if (currentSection && currentLines.length) {
        const text = currentLines.join('\n').trim();
        if (text) result[currentSection].push(text);
      }
    }

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const section = getSectionForLinePRD(line);
      if (section) {
        flush();
        if (leadingLines.length && !result.title.length) {
          result.title.push(leadingLines.join('\n').trim());
          leadingLines = [];
        }
        currentSection = section;
        const afterColon = line.replace(/^[^:]*:\s*/, '').trim();
        currentLines = afterColon ? [afterColon] : [];
      } else if (currentSection) {
        currentLines.push(line);
      } else {
        leadingLines.push(line);
      }
    }
    flush();
    if (leadingLines.length && !result.title.length) result.title.push(leadingLines.join('\n').trim());
    return result;
  }

  function formatPRDSectionContent(lines) {
    if (!lines || !lines.length) return '';
    const text = Array.isArray(lines) ? lines.join('\n') : String(lines);
    const trimmed = text.trim();
    if (!trimmed) return '';
    const out = [];
    trimmed.split(/\n+/).forEach(function (p) {
      const line = p.trim();
      if (!line) return;
      if (line.startsWith('- ') || line.startsWith('* ') || /^\d+\.\s/.test(line)) out.push(line);
      else out.push('• ' + line);
    });
    return out.join('\n');
  }

  /**
   * Detects which section a line belongs to (e.g. "Goals:", "Risks:").
   * Only treats a line as a section header if it looks like a title, not full content.
   */
  function getSectionForLine(line) {
    const lower = line.toLowerCase().trim();
    if (!lower) return null;
    for (const [sectionId, headers] of Object.entries(SECTION_HEADERS)) {
      for (const header of headers) {
        if (lower === header || lower === header + ':') return sectionId;
        if (lower.startsWith(header) && (lower.endsWith(':') || header.length > 8)) return sectionId;
        if (sectionId === 'userStories' && (header === 'as a ' || header === 'as an ')) {
          if (lower.startsWith(header) && lower.length < 50) return sectionId;
          continue;
        }
        if (lower.includes(header) && lower.length < 45) return sectionId;
      }
    }
    return null;
  }

  /**
   * Checks if a line looks like a section header (short, ends with colon, or is a known header).
   */
  function isSectionHeader(line, currentSection) {
    const t = line.trim();
    if (!t) return false;
    const section = getSectionForLine(line);
    if (section) return true;
    if (currentSection && t.length < 60 && (t.endsWith(':') || /^[A-Z][a-z]+(\s+[A-Z][a-z]+)*:?\s*$/.test(t)))
      return getSectionForLine(t) != null;
    return false;
  }

  /**
   * Parses raw text into a map of section id -> content (plain text for display).
   */
  function parseSections(rawText) {
    const result = {};
    SECTION_IDS.forEach(function (id) { result[id] = []; });

    const lines = rawText.split(/\r?\n/);
    let currentSection = null;
    let currentLines = [];
    let leadingLines = [];

    function flush() {
      if (currentSection && currentLines.length) {
        const text = currentLines.join('\n').trim();
        if (text) result[currentSection].push(text);
      }
    }

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const section = getSectionForLine(line);

      if (section) {
        flush();
        if (leadingLines.length && !result.problem.length) {
          result.problem.push(leadingLines.join('\n').trim());
          leadingLines = [];
        }
        currentSection = section;
        const afterColon = line.replace(/^[^:]*:\s*/, '').trim();
        currentLines = afterColon ? [afterColon] : [];
      } else if (currentSection) {
        currentLines.push(line);
      } else {
        leadingLines.push(line);
      }
    }
    flush();
    if (leadingLines.length && !result.problem.length) {
      result.problem.push(leadingLines.join('\n').trim());
    }

    return result;
  }

  /**
   * Formats a section's content for display (bullets, paragraphs).
   */
  function formatSectionContent(lines) {
    if (!lines || !lines.length) return '';
    const text = Array.isArray(lines) ? lines.join('\n') : String(lines);
    const trimmed = text.trim();
    if (!trimmed) return '';

    const out = [];
    const parts = trimmed.split(/\n+/);
    for (const p of parts) {
      const line = p.trim();
      if (!line) continue;
      if (line.startsWith('- ') || line.startsWith('* ') || /^\d+\.\s/.test(line))
        out.push(line);
      else if (line.startsWith('As a ') || line.startsWith('As an '))
        out.push('• ' + line);
      else
        out.push('• ' + line);
    }
    return out.join('\n');
  }

  /**
   * Builds the structured output object from raw text.
   */
  function translate(rawText) {
    const parsed = parseSections(rawText);
    const output = {};
    SECTION_IDS.forEach(function (id) {
      const content = formatSectionContent(parsed[id]);
      output[id] = content || '(No content extracted for this section. Add a section header like "' + SECTION_LABELS[id] + ':" in your notes.)';
    });
    return output;
  }

  /**
   * Builds a structured PRD object from raw text.
   */
  function generatePRD(rawText) {
    const parsed = parsePRDSections(rawText);
    const prd = {};
    PRD_SECTION_IDS.forEach(function (id) {
      const content = formatPRDSectionContent(parsed[id]);
      prd[id] = content || '(No content extracted. Add a section header like "' + PRD_SECTION_LABELS[id] + ':" in your notes.)';
    });
    return prd;
  }

  /**
   * Renders the PRD document into the DOM.
   */
  function renderPRD(prd) {
    if (!elements.prdPlaceholder || !elements.prdDocument) return;
    elements.prdPlaceholder.classList.add('hidden');
    const wrap = document.createElement('div');
    wrap.className = 'prd-content';
    var html = '';
    PRD_SECTION_IDS.forEach(function (id) {
      const label = PRD_SECTION_LABELS[id];
      const body = prd[id] || '';
      if (id === 'title') {
        var titleText = (body.replace(/^[•\-*]\s*/, '').trim() || 'Untitled');
        html += '<h1 class="prd-doc-title">' + escapeHtml(titleText) + '</h1>';
      } else {
        html += '<div class="prd-section" data-prd-section="' + id + '">';
        html += '<h2 class="prd-section-title">' + escapeHtml(label) + '</h2>';
        html += '<div class="prd-section-body">' + formatCardBody(body) + '</div>';
        html += '</div>';
      }
    });
    wrap.innerHTML = html;
    elements.prdDocument.innerHTML = '';
    elements.prdDocument.appendChild(wrap);
  }

  /**
   * Renders output cards into the DOM and wires copy buttons.
   */
  function renderOutput(output) {
    elements.placeholder.classList.add('hidden');
    elements.outputCards.innerHTML = '';

    SECTION_IDS.forEach(id => {
      const card = document.createElement('div');
      card.className = 'output-card';
      card.setAttribute('data-section', id);

      const title = SECTION_LABELS[id];
      const body = output[id] || '';

      card.innerHTML =
        '<div class="card-header">' +
          '<h2 class="card-title">' + escapeHtml(title) + '</h2>' +
          '<button type="button" class="btn btn-copy" data-copy="' + id + '" aria-label="Copy ' + escapeHtml(title) + '">Copy</button>' +
        '</div>' +
        '<div class="card-body">' + formatCardBody(body) + '</div>';

      elements.outputCards.appendChild(card);
    });

    elements.outputCards.querySelectorAll('[data-copy]').forEach(btn => {
      btn.addEventListener('click', handleCopy);
    });
  }

  function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  /**
   * Converts plain text with newlines and bullets into simple HTML for the card body.
   */
  function formatCardBody(text) {
    if (!text) return '';
    const lines = text.split(/\n/).map(function (line) {
      return line.trim();
    }).filter(Boolean);
    const parts = [];
    let i = 0;
    while (i < lines.length) {
      const line = lines[i];
      const isBullet = /^[•\-*]\s/.test(line) || /^\d+\.\s/.test(line);
      if (isBullet) {
        const listItems = [];
        while (i < lines.length && (/^[•\-*]\s/.test(lines[i]) || /^\d+\.\s/.test(lines[i]))) {
          listItems.push('<li>' + escapeHtml(lines[i].replace(/^[•\-*]\s*|\d+\.\s*/, '')) + '</li>');
          i++;
        }
        parts.push('<ul>' + listItems.join('') + '</ul>');
      } else {
        parts.push('<p>' + escapeHtml(line) + '</p>');
        i++;
      }
    }
    return parts.join('');
  }

  function handleCopy(evt) {
    const btn = evt.target;
    const sectionId = btn.getAttribute('data-copy');
    const card = btn.closest('.output-card');
    const body = card && card.querySelector('.card-body');
    const text = body ? body.innerText : '';

    if (!text) return;

    navigator.clipboard.writeText(text).then(
      function () {
        btn.textContent = 'Copied!';
        btn.classList.add('copied');
        setTimeout(function () {
          btn.textContent = 'Copy';
          btn.classList.remove('copied');
        }, 2000);
      },
      function () {
        btn.textContent = 'Copy failed';
        setTimeout(function () { btn.textContent = 'Copy'; }, 2000);
      }
    );
  }

  function runTranslate() {
    const raw = (elements.rawNotes && elements.rawNotes.value) || '';
    if (!raw.trim()) {
      if (elements.placeholder) {
        elements.placeholder.classList.remove('hidden');
        elements.placeholder.innerHTML = '<p>Enter or paste your product notes, then click <strong>Translate</strong>.</p>';
      }
      if (elements.outputCards) elements.outputCards.innerHTML = '';
      return;
    }
    const output = translate(raw);
    renderOutput(output);
  }

  function runGeneratePRD() {
    const raw = (elements.rawNotes && elements.rawNotes.value) || '';
    if (!raw.trim()) {
      if (elements.prdPlaceholder) {
        elements.prdPlaceholder.classList.remove('hidden');
        elements.prdPlaceholder.innerHTML = '<p>Enter or paste your feature notes, then click <strong>Generate PRD</strong>.</p>';
      }
      if (elements.prdDocument) elements.prdDocument.innerHTML = '';
      elements.prdDocument.appendChild(elements.prdPlaceholder);
      lastGeneratedPRD = null;
      return;
    }
    lastGeneratedPRD = generatePRD(raw);
    renderPRD(lastGeneratedPRD);
  }

  function getPRDAsPlainText() {
    if (!lastGeneratedPRD) return '';
    var parts = [];
    PRD_SECTION_IDS.forEach(function (id) {
      const label = PRD_SECTION_LABELS[id];
      const body = (lastGeneratedPRD[id] || '').trim().replace(/^[•\-*]\s*/gm, '- ');
      parts.push(label + '\n' + (body || '(None)') + '\n');
    });
    return parts.join('\n');
  }

  function getPRDAsMarkdown() {
    if (!lastGeneratedPRD) return '';
    var parts = [];
    PRD_SECTION_IDS.forEach(function (id) {
      const label = PRD_SECTION_LABELS[id];
      const body = (lastGeneratedPRD[id] || '').trim();
      if (id === 'title') {
        parts.push('# ' + body.replace(/^[•\-*]\s*/, '') + '\n');
      } else {
        parts.push('## ' + label + '\n\n');
        parts.push(body ? body.replace(/^[•\-*]\s*/gm, '- ') + '\n\n' : '(None)\n\n');
      }
    });
    return parts.join('');
  }

  function copyPRD() {
    const text = getPRDAsPlainText();
    if (!text) return;
    navigator.clipboard.writeText(text).then(
      function () {
        var btn = elements.btnCopyPrd;
        if (btn) { btn.textContent = 'Copied!'; setTimeout(function () { btn.textContent = 'Copy PRD'; }, 2000); }
      },
      function () {
        if (elements.btnCopyPrd) elements.btnCopyPrd.textContent = 'Copy failed';
      }
    );
  }

  function exportPRDMarkdown() {
    const md = getPRDAsMarkdown();
    if (!md) return;
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'prd-draft.md';
    a.click();
    URL.revokeObjectURL(url);
  }

  /**
   * Simulates an AI API call. Replace with real fetch() when backend is ready.
   * To test error state, include "simulate fail" in your notes.
   */
  function mockGenerateAIPRD(notes) {
    return new Promise(function (resolve, reject) {
      var delay = 1500 + Math.random() * 500;
      setTimeout(function () {
        if (notes && notes.toLowerCase().indexOf('simulate fail') !== -1) {
          reject(new Error('Simulated failure: API unavailable. Remove "simulate fail" from your notes to succeed.'));
          return;
        }
        resolve(MOCK_AI_PRD_RESPONSE);
      }, delay);
    });
  }

  function showAIPRDLoading(show) {
    if (show && elements.aiPrdDocument) {
      elements.aiPrdDocument.innerHTML = '';
      if (elements.aiPrdLoading) elements.aiPrdDocument.appendChild(elements.aiPrdLoading);
    }
    if (elements.aiPrdPlaceholder) elements.aiPrdPlaceholder.classList.toggle('hidden', show);
    if (elements.aiPrdLoading) elements.aiPrdLoading.classList.toggle('hidden', !show);
    if (elements.aiPrdError) elements.aiPrdError.classList.add('hidden');
    if (elements.btnGenerateAiPrd) elements.btnGenerateAiPrd.disabled = show;
  }

  function showAIPRDError(message) {
    if (elements.aiPrdDocument) {
      elements.aiPrdDocument.innerHTML = '';
      if (elements.aiPrdError) elements.aiPrdDocument.appendChild(elements.aiPrdError);
    }
    if (elements.aiPrdPlaceholder) elements.aiPrdPlaceholder.classList.add('hidden');
    if (elements.aiPrdLoading) elements.aiPrdLoading.classList.add('hidden');
    if (elements.aiPrdError) elements.aiPrdError.classList.remove('hidden');
    if (elements.aiPrdErrorMessage) elements.aiPrdErrorMessage.textContent = message || 'Something went wrong. Please try again.';
    if (elements.btnGenerateAiPrd) elements.btnGenerateAiPrd.disabled = false;
  }

  function runGenerateAIPRD() {
    var raw = (elements.rawNotes && elements.rawNotes.value) || '';
    if (!raw.trim()) {
      showAIPRDError('Please enter or paste some product notes first.');
      if (elements.aiPrdPlaceholder) {
        elements.aiPrdPlaceholder.classList.remove('hidden');
        elements.aiPrdPlaceholder.innerHTML = '<p>Paste or type your rough product notes, then click <strong>Generate AI PRD</strong>.</p>';
      }
      if (elements.aiPrdError) elements.aiPrdError.classList.add('hidden');
      return;
    }
    showAIPRDLoading(true);
    mockGenerateAIPRD(raw)
      .then(function (prd) {
        lastGeneratedAIPRD = prd;
        renderAIPRD(prd);
        if (elements.aiPrdPlaceholder) elements.aiPrdPlaceholder.classList.add('hidden');
        if (elements.aiPrdLoading) elements.aiPrdLoading.classList.add('hidden');
        if (elements.aiPrdError) elements.aiPrdError.classList.add('hidden');
        if (elements.btnGenerateAiPrd) elements.btnGenerateAiPrd.disabled = false;
      })
      .catch(function (err) {
        showAIPRDError(err && err.message ? err.message : 'The request failed. Please try again.');
      });
  }

  function renderAIPRD(prd) {
    if (!elements.aiPrdDocument) return;
    var wrap = document.createElement('div');
    wrap.className = 'prd-content';
    var html = '';
    PRD_SECTION_IDS.forEach(function (id) {
      var label = PRD_SECTION_LABELS[id];
      var body = (prd[id] != null && prd[id] !== '') ? String(prd[id]) : '(None)';
      if (id === 'title') {
        html += '<h1 class="prd-doc-title">' + escapeHtml(body.replace(/^[•\-*]\s*/, '').trim() || 'Untitled') + '</h1>';
      } else {
        html += '<div class="prd-section" data-prd-section="' + id + '">';
        html += '<h2 class="prd-section-title">' + escapeHtml(label) + '</h2>';
        html += '<div class="prd-section-body">' + formatCardBody(body) + '</div>';
        html += '</div>';
      }
    });
    wrap.innerHTML = html;
    elements.aiPrdDocument.innerHTML = '';
    elements.aiPrdDocument.appendChild(wrap);
  }

  function getAIPRDAsPlainText() {
    if (!lastGeneratedAIPRD) return '';
    var parts = [];
    PRD_SECTION_IDS.forEach(function (id) {
      var label = PRD_SECTION_LABELS[id];
      var body = (lastGeneratedAIPRD[id] != null ? String(lastGeneratedAIPRD[id]) : '').trim().replace(/^[•\-*]\s*/gm, '- ');
      parts.push(label + '\n' + (body || '(None)') + '\n');
    });
    return parts.join('\n');
  }

  function getAIPRDAsMarkdown() {
    if (!lastGeneratedAIPRD) return '';
    var parts = [];
    PRD_SECTION_IDS.forEach(function (id) {
      var label = PRD_SECTION_LABELS[id];
      var body = (lastGeneratedAIPRD[id] != null ? String(lastGeneratedAIPRD[id]) : '').trim();
      if (id === 'title') {
        parts.push('# ' + (body.replace(/^[•\-*]\s*/, '') || 'Untitled') + '\n');
      } else {
        parts.push('## ' + label + '\n\n');
        parts.push(body ? body.replace(/^[•\-*]\s*/gm, '- ') + '\n\n' : '(None)\n\n');
      }
    });
    return parts.join('');
  }

  function copyAIPRD() {
    var text = getAIPRDAsPlainText();
    if (!text) return;
    navigator.clipboard.writeText(text).then(
      function () {
        var btn = elements.btnCopyAiPrd;
        if (btn) { btn.textContent = 'Copied!'; setTimeout(function () { btn.textContent = 'Copy PRD'; }, 2000); }
      },
      function () {
        if (elements.btnCopyAiPrd) elements.btnCopyAiPrd.textContent = 'Copy failed';
      }
    );
  }

  function exportAIPRDMarkdown() {
    var md = getAIPRDAsMarkdown();
    if (!md) return;
    var blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = 'prd-draft.md';
    a.click();
    URL.revokeObjectURL(url);
  }

  function switchMode(mode) {
    var isTranslator = mode === 'translator';
    var isPrd = mode === 'prd';
    var isAiPrd = mode === 'aiPrd';
    if (elements.translatorActions) elements.translatorActions.classList.toggle('hidden', !isTranslator);
    if (elements.prdActions) elements.prdActions.classList.toggle('hidden', !isPrd);
    if (elements.aiPrdActions) elements.aiPrdActions.classList.toggle('hidden', !isAiPrd);
    if (elements.translatorOutput) elements.translatorOutput.classList.toggle('hidden', !isTranslator);
    if (elements.prdOutput) elements.prdOutput.classList.toggle('hidden', !isPrd);
    if (elements.aiPrdOutput) elements.aiPrdOutput.classList.toggle('hidden', !isAiPrd);
    if (elements.modeTranslator) {
      elements.modeTranslator.classList.toggle('active', isTranslator);
      elements.modeTranslator.setAttribute('aria-selected', isTranslator ? 'true' : 'false');
    }
    if (elements.modePrd) {
      elements.modePrd.classList.toggle('active', isPrd);
      elements.modePrd.setAttribute('aria-selected', isPrd ? 'true' : 'false');
    }
    if (elements.modeAiPrd) {
      elements.modeAiPrd.classList.toggle('active', isAiPrd);
      elements.modeAiPrd.setAttribute('aria-selected', isAiPrd ? 'true' : 'false');
    }
    try { localStorage.setItem(MODE_STORAGE_KEY, mode); } catch (e) {}
  }

  function loadSample() {
    if (elements.rawNotes) elements.rawNotes.value = SAMPLE_DATA;
    runTranslate();
    saveInput();
  }

  function loadSamplePRD() {
    if (elements.rawNotes) elements.rawNotes.value = SAMPLE_PRD_DATA;
    runGeneratePRD();
    saveInput();
  }

  function clearAll() {
    if (elements.rawNotes) elements.rawNotes.value = '';
    if (elements.placeholder) {
      elements.placeholder.classList.remove('hidden');
      elements.placeholder.innerHTML = '<p>Your structured output will appear here after you click <strong>Translate</strong>.</p><p>Try <strong>Load Sample</strong> to see an example.</p>';
    }
    if (elements.outputCards) elements.outputCards.innerHTML = '';
    saveInput();
  }

  function clearAllPRD() {
    if (elements.rawNotes) elements.rawNotes.value = '';
    if (elements.prdPlaceholder) {
      elements.prdPlaceholder.classList.remove('hidden');
      elements.prdPlaceholder.innerHTML = '<p>Paste or type your feature notes, then click <strong>Generate PRD</strong> to create a structured PRD draft.</p><p>Try <strong>Load Sample</strong> to see an example.</p>';
    }
    elements.prdDocument.innerHTML = '';
    elements.prdDocument.appendChild(elements.prdPlaceholder);
    lastGeneratedPRD = null;
    saveInput();
  }

  function loadSampleAIPRD() {
    if (elements.rawNotes) elements.rawNotes.value = AI_PRD_SAMPLE_NOTES;
    saveInput();
    runGenerateAIPRD();
  }

  function clearAllAIPRD() {
    if (elements.rawNotes) elements.rawNotes.value = '';
    lastGeneratedAIPRD = null;
    if (elements.aiPrdPlaceholder) {
      elements.aiPrdPlaceholder.classList.remove('hidden');
      elements.aiPrdPlaceholder.innerHTML = '<p>Paste or type your rough product notes, then click <strong>Generate AI PRD</strong>.</p><p>Try <strong>Load Sample</strong> to see an example.</p>';
    }
    if (elements.aiPrdLoading) elements.aiPrdLoading.classList.add('hidden');
    if (elements.aiPrdError) elements.aiPrdError.classList.add('hidden');
    if (elements.aiPrdDocument) {
      elements.aiPrdDocument.innerHTML = '';
      elements.aiPrdDocument.appendChild(elements.aiPrdPlaceholder);
    }
    if (elements.btnGenerateAiPrd) elements.btnGenerateAiPrd.disabled = false;
    saveInput();
  }

  function saveInput() {
    try {
      const value = elements.rawNotes ? elements.rawNotes.value : '';
      localStorage.setItem(STORAGE_KEY, value);
    } catch (e) {}
  }

  function loadSavedInput() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved != null && elements.rawNotes) elements.rawNotes.value = saved;
    } catch (e) {}
  }

  function init() {
    getElements();
    loadSavedInput();
    var savedMode = 'translator';
    try { savedMode = localStorage.getItem(MODE_STORAGE_KEY) || 'translator'; } catch (e) {}
    if (savedMode !== 'translator' && savedMode !== 'prd' && savedMode !== 'aiPrd') savedMode = 'translator';
    switchMode(savedMode);

    if (elements.btnTranslate) elements.btnTranslate.addEventListener('click', runTranslate);
    if (elements.btnSample) elements.btnSample.addEventListener('click', loadSample);
    if (elements.btnClear) elements.btnClear.addEventListener('click', clearAll);
    if (elements.rawNotes) elements.rawNotes.addEventListener('input', saveInput);

    if (elements.modeTranslator) elements.modeTranslator.addEventListener('click', function () { switchMode('translator'); });
    if (elements.modePrd) elements.modePrd.addEventListener('click', function () { switchMode('prd'); });
    if (elements.modeAiPrd) elements.modeAiPrd.addEventListener('click', function () { switchMode('aiPrd'); });

    if (elements.btnGeneratePrd) elements.btnGeneratePrd.addEventListener('click', runGeneratePRD);
    if (elements.btnSamplePrd) elements.btnSamplePrd.addEventListener('click', loadSamplePRD);
    if (elements.btnClearPrd) elements.btnClearPrd.addEventListener('click', clearAllPRD);
    if (elements.btnCopyPrd) elements.btnCopyPrd.addEventListener('click', copyPRD);
    if (elements.btnExportMd) elements.btnExportMd.addEventListener('click', exportPRDMarkdown);

    if (elements.btnGenerateAiPrd) elements.btnGenerateAiPrd.addEventListener('click', runGenerateAIPRD);
    if (elements.btnSampleAiPrd) elements.btnSampleAiPrd.addEventListener('click', loadSampleAIPRD);
    if (elements.btnClearAiPrd) elements.btnClearAiPrd.addEventListener('click', clearAllAIPRD);
    if (elements.btnCopyAiPrd) elements.btnCopyAiPrd.addEventListener('click', copyAIPRD);
    if (elements.btnExportAiMd) elements.btnExportAiMd.addEventListener('click', exportAIPRDMarkdown);
    if (elements.btnAiPrdRetry) elements.btnAiPrdRetry.addEventListener('click', runGenerateAIPRD);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
