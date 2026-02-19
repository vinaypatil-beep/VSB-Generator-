/**
 * Slide Card Component — renders an editable card for each slide
 * in the Review Grid. Supports inline editing of all text fields
 * and auto-generates Envato search links.
 */

/**
 * Build the Envato Elements search URL for a query.
 */
function envatoSearchUrl(query) {
  return `https://elements.envato.com/stock-video/all-items/${encodeURIComponent(query)}`;
}

/**
 * Create a single slide card DOM element.
 * @param {Object} slide - Slide data object.
 * @param {number} index - Array index (0-based).
 * @param {Function} onChange - Callback when any field is edited: onChange(index, field, value).
 * @returns {HTMLElement}
 */
function createSlideCard(slide, index, onChange) {
  const card = document.createElement('div');
  card.className = 'slide-card fade-in bg-white rounded-lg border border-coursera-gray-200 overflow-hidden flex flex-col';
  card.style.animationDelay = `${index * 60}ms`;
  card.dataset.index = index;

  const badgeClass = layoutBadgeClass(slide.layout);
  const screenLabel = layoutLabel(slide.layout);

  card.innerHTML = `
    <!-- Card Header -->
    <div class="flex items-center justify-between px-4 py-2.5 border-b border-coursera-gray-100 bg-coursera-gray-50">
      <div class="flex items-center gap-2">
        <span class="text-xs font-bold text-coursera-gray-400 w-7 h-7 flex items-center justify-center rounded-full bg-coursera-gray-200">
          ${slide.slide_no}
        </span>
        <span class="text-xs font-medium px-2 py-0.5 rounded-full ${badgeClass}">
          ${slide.layout}
        </span>
      </div>
      <span class="text-[10px] text-coursera-gray-400 uppercase tracking-wider">${screenLabel}</span>
    </div>

    <!-- Card Body -->
    <div class="px-4 py-3 flex flex-col gap-3 flex-1" data-section="body">
      <!-- Title -->
      <div>
        <label class="block text-[10px] font-semibold text-coursera-gray-400 uppercase tracking-wider mb-1">Title</label>
        <input type="text" data-field="title" value="${escapeAttr(slide.title)}"
          class="w-full text-sm font-medium text-coursera-black border border-transparent rounded px-2 py-1 hover:border-coursera-gray-200 focus:border-coursera-blue focus:outline-none focus:ring-1 focus:ring-coursera-blue transition-colors" />
      </div>

      <!-- Body Left -->
      <div>
        <label class="block text-[10px] font-semibold text-coursera-gray-400 uppercase tracking-wider mb-1">Body / Bullets</label>
        <textarea data-field="body_left" rows="2"
          class="w-full text-sm text-coursera-gray-700 border border-transparent rounded px-2 py-1 hover:border-coursera-gray-200 focus:border-coursera-blue focus:outline-none focus:ring-1 focus:ring-coursera-blue transition-colors">${escapeHtml(slide.body_left)}</textarea>
      </div>

      <!-- Notes / VO -->
      <div>
        <label class="block text-[10px] font-semibold text-coursera-gray-400 uppercase tracking-wider mb-1">Voiceover Notes</label>
        <textarea data-field="notes_vo" rows="2"
          class="w-full text-xs text-coursera-gray-600 border border-transparent rounded px-2 py-1 hover:border-coursera-gray-200 focus:border-coursera-blue focus:outline-none focus:ring-1 focus:ring-coursera-blue transition-colors">${escapeHtml(slide.notes_vo)}</textarea>
      </div>

      <!-- Visual Direction -->
      <div>
        <label class="block text-[10px] font-semibold text-coursera-gray-400 uppercase tracking-wider mb-1">Visual Direction</label>
        <textarea data-field="visual_direction" rows="1"
          class="w-full text-xs text-coursera-gray-500 italic border border-transparent rounded px-2 py-1 hover:border-coursera-gray-200 focus:border-coursera-blue focus:outline-none focus:ring-1 focus:ring-coursera-blue transition-colors">${escapeHtml(slide.visual_direction)}</textarea>
      </div>

      <!-- B-roll Keywords -->
      <div>
        <label class="block text-[10px] font-semibold text-coursera-gray-400 uppercase tracking-wider mb-1">B-roll Keywords</label>
        <input type="text" data-field="broll_keywords" value="${escapeAttr(slide.broll_keywords)}"
          class="w-full text-xs text-coursera-gray-600 border border-transparent rounded px-2 py-1 hover:border-coursera-gray-200 focus:border-coursera-blue focus:outline-none focus:ring-1 focus:ring-coursera-blue transition-colors" />
      </div>
    </div>

    <!-- Envato Links Footer -->
    <div class="px-4 py-2.5 border-t border-coursera-gray-100 bg-coursera-gray-50" data-section="envato">
      <label class="block text-[10px] font-semibold text-coursera-gray-400 uppercase tracking-wider mb-1.5">Envato Search</label>
      <div class="flex flex-wrap gap-1.5" data-envato-links>
        ${renderEnvatoLinks(slide.envato_queries)}
      </div>
    </div>
  `;

  // Attach input listeners for live editing
  card.querySelectorAll('input, textarea').forEach(el => {
    el.addEventListener('input', () => {
      const field = el.dataset.field;
      const value = el.value;
      if (field && onChange) onChange(index, field, value);
    });
  });

  return card;
}

/**
 * Render Envato query links as small pill buttons.
 */
function renderEnvatoLinks(queries) {
  if (!queries || queries.length === 0) {
    return '<span class="text-[10px] text-coursera-gray-400">No queries</span>';
  }
  return queries.map(q =>
    `<a href="${envatoSearchUrl(q)}" target="_blank" rel="noopener"
       class="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full bg-coursera-blue-light text-coursera-blue hover:bg-coursera-blue hover:text-white transition-colors">
       <svg class="w-3 h-3" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"/></svg>
       ${escapeHtml(q)}
     </a>`
  ).join('');
}

/**
 * Update Envato links inside a card when envato_queries change.
 */
function refreshEnvatoLinks(card, queries) {
  const container = card.querySelector('[data-envato-links]');
  if (container) container.innerHTML = renderEnvatoLinks(queries);
}

// --- Utility helpers ---

function escapeHtml(str) {
  if (!str) return '';
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function escapeAttr(str) {
  if (!str) return '';
  return str.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
