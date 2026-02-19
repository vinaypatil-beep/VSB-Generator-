/**
 * App — main controller wiring the UI to the parser, cards, and export.
 */

(function () {
  'use strict';

  // ---- State ----
  let slidesData = [];

  // ---- DOM refs ----
  const $scriptInput   = document.getElementById('script-input');
  const $charCount     = document.getElementById('char-count');
  const $apiSelect     = document.getElementById('api-select');
  const $btnParse      = document.getElementById('btn-parse');
  const $btnExport     = document.getElementById('btn-export');
  const $loadingState  = document.getElementById('loading-state');
  const $statsBar      = document.getElementById('stats-bar');
  const $reviewGrid    = document.getElementById('review-grid');
  const $cardsContainer = document.getElementById('cards-container');

  const $statTotal     = document.getElementById('stat-total');
  const $statTitle     = document.getElementById('stat-title');
  const $statTalking   = document.getElementById('stat-talking');
  const $statBroll     = document.getElementById('stat-broll');

  const $btnCollapseAll = document.getElementById('btn-collapse-all');
  const $btnExpandAll   = document.getElementById('btn-expand-all');

  // Settings modal
  const $settingsModal  = document.getElementById('settings-modal');
  const $btnSettings    = document.getElementById('btn-settings');
  const $btnCloseStngs  = document.getElementById('btn-close-settings');
  const $btnSaveStngs   = document.getElementById('btn-save-settings');
  const $inputGemini    = document.getElementById('input-gemini-key');
  const $inputClaude    = document.getElementById('input-claude-key');
  const $inputTemplate  = document.getElementById('input-template-id');

  // ---- Init ----
  loadSettingsIntoUI();

  // ---- Character counter ----
  $scriptInput.addEventListener('input', () => {
    $charCount.textContent = `${$scriptInput.value.length} characters`;
  });

  // ---- Parse button ----
  $btnParse.addEventListener('click', async () => {
    const text = $scriptInput.value.trim();
    if (!text) {
      showToast('Please paste a script first.', 'warn');
      return;
    }

    const model = $apiSelect.value;

    // UI: show loading
    $btnParse.disabled = true;
    $loadingState.classList.remove('hidden');
    $statsBar.classList.add('hidden');
    $reviewGrid.classList.add('hidden');

    try {
      slidesData = await parseScript(text, model);
      renderReviewGrid();
      showToast(`Parsed ${slidesData.length} slides successfully.`);
    } catch (err) {
      showToast(err.message, 'error');
      console.error('Parse error:', err);
    } finally {
      $btnParse.disabled = false;
      $loadingState.classList.add('hidden');
    }
  });

  // ---- Render review grid ----
  function renderReviewGrid() {
    // Stats
    $statTotal.textContent   = slidesData.length;
    $statTitle.textContent   = slidesData.filter(s => s.layout === 'TITLE').length;
    $statTalking.textContent = slidesData.filter(s => s.layout === 'TITLE_AND_BODY').length;
    $statBroll.textContent   = slidesData.filter(s => s.layout === 'CAPTION_ONLY').length;

    $statsBar.classList.remove('hidden');
    $reviewGrid.classList.remove('hidden');
    $btnExport.disabled = false;

    // Clear and render cards
    $cardsContainer.innerHTML = '';
    slidesData.forEach((slide, i) => {
      const card = createSlideCard(slide, i, handleFieldChange);
      $cardsContainer.appendChild(card);
    });
  }

  // ---- Handle inline edits ----
  function handleFieldChange(index, field, value) {
    if (slidesData[index]) {
      slidesData[index][field] = value;

      // If envato_queries were changed (via comma-separated input), update links
      if (field === 'envato_queries') {
        const queries = value.split(',').map(s => s.trim()).filter(Boolean);
        slidesData[index].envato_queries = queries;
        const card = $cardsContainer.children[index];
        if (card) refreshEnvatoLinks(card, queries);
      }
    }
  }

  // ---- Collapse / Expand ----
  $btnCollapseAll.addEventListener('click', () => {
    $cardsContainer.querySelectorAll('[data-section="body"]').forEach(el => el.classList.add('hidden'));
  });

  $btnExpandAll.addEventListener('click', () => {
    $cardsContainer.querySelectorAll('[data-section="body"]').forEach(el => el.classList.remove('hidden'));
  });

  // ---- Export ----
  $btnExport.addEventListener('click', async () => {
    if (slidesData.length === 0) {
      showToast('No slides to export.', 'warn');
      return;
    }

    // For now, prompt for OAuth token (a full OAuth flow would be a separate feature)
    const token = prompt('Enter your Google OAuth2 access token:');
    if (!token) return;

    const videoTitle = slidesData.find(s => s.layout === 'TITLE')?.title || 'Untitled Video';

    $btnExport.disabled = true;
    $btnExport.textContent = 'Exporting...';

    try {
      const url = await exportToSlides(slidesData, videoTitle, token);
      showToast('Export successful! Opening presentation...');
      window.open(url, '_blank');
    } catch (err) {
      showToast(err.message, 'error');
      console.error('Export error:', err);
    } finally {
      $btnExport.disabled = false;
      $btnExport.textContent = 'Export to Slides';
    }
  });

  // ---- Settings modal ----
  $btnSettings.addEventListener('click', () => {
    $settingsModal.classList.remove('hidden');
  });

  $btnCloseStngs.addEventListener('click', () => {
    $settingsModal.classList.add('hidden');
  });

  $settingsModal.addEventListener('click', (e) => {
    if (e.target === $settingsModal) $settingsModal.classList.add('hidden');
  });

  $btnSaveStngs.addEventListener('click', () => {
    saveSettings({
      geminiKey:  $inputGemini.value.trim(),
      claudeKey:  $inputClaude.value.trim(),
      templateId: $inputTemplate.value.trim(),
    });
    showToast('Settings saved.');
    $settingsModal.classList.add('hidden');
  });

  function loadSettingsIntoUI() {
    const s = loadSettings();
    if (s.geminiKey)  $inputGemini.value  = s.geminiKey;
    if (s.claudeKey)  $inputClaude.value  = s.claudeKey;
    if (s.templateId) $inputTemplate.value = s.templateId;
  }

  // ---- Toast notifications ----
  function showToast(message, type = 'info') {
    const colors = {
      info:  'bg-coursera-blue text-white',
      warn:  'bg-yellow-500 text-white',
      error: 'bg-red-600 text-white',
    };

    const toast = document.createElement('div');
    toast.className = `fixed bottom-4 right-4 z-[100] px-4 py-2.5 rounded-lg shadow-lg text-sm font-medium ${colors[type] || colors.info} transition-opacity duration-300`;
    toast.textContent = message;
    document.body.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = '0';
      setTimeout(() => toast.remove(), 300);
    }, 3000);
  }

})();
