/**
 * Script Parser — sends raw script text to an AI model and
 * returns a structured JSON array of slide objects.
 *
 * Each slide object contains:
 *   slide_no, screen_type, layout, title, body_left,
 *   notes_vo, visual_direction, broll_keywords, envato_queries
 */

const PARSER_SYSTEM_PROMPT = `You are a video storyboard assistant. Given a raw video script, break it into individual slides and return ONLY a JSON array (no markdown, no explanation).

Each element must have these exact keys:
- slide_no (integer, starting at 1)
- screen_type (one of: "Coursera Screen", "Title Screen", "Talking Head", "B-roll Screen", "Learning Objective")
- layout (mapped from screen_type: "BLANK", "TITLE", "TITLE_AND_BODY", "CAPTION_ONLY", "Learning_Objectives")
- title (short slide title)
- body_left (main on-screen text or bullet points)
- notes_vo (voiceover / narrator notes for this slide)
- visual_direction (brief description of what the viewer should see)
- broll_keywords (comma-separated keywords for B-roll footage search)
- envato_queries (array of 2-3 search query strings suitable for Envato Elements)

Rules:
1. The first slide should always be screen_type "Coursera Screen" (layout "BLANK").
2. The second slide should be screen_type "Title Screen" (layout "TITLE") with the video title.
3. If the script mentions learning objectives, use "Learning Objective" screen_type.
4. Use "Talking Head" for explanatory segments where an instructor would speak.
5. Use "B-roll Screen" for visual/demo segments.
6. Return ONLY the JSON array — no wrapping text, no code fences.`;

/**
 * Parse script text using the selected AI model.
 * @param {string} scriptText - Raw script content.
 * @param {'gemini'|'claude'} model - Which AI backend to use.
 * @returns {Promise<Array>} Parsed slide objects.
 */
async function parseScript(scriptText, model = 'gemini') {
  if (!scriptText.trim()) throw new Error('Script text is empty.');

  const settings = loadSettings();

  if (model === 'gemini') {
    return parseWithGemini(scriptText, settings.geminiKey);
  } else {
    return parseWithClaude(scriptText, settings.claudeKey);
  }
}

/**
 * Call Gemini API.
 */
async function parseWithGemini(scriptText, apiKey) {
  if (!apiKey) throw new Error('Gemini API key not set. Open Settings to configure.');

  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`;

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{
        parts: [{
          text: `${PARSER_SYSTEM_PROMPT}\n\n---\n\nSCRIPT:\n${scriptText}`
        }]
      }],
      generationConfig: {
        temperature: 0.2,
        responseMimeType: 'application/json',
      }
    })
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(`Gemini API error: ${err.error?.message || res.statusText}`);
  }

  const data = await res.json();
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw new Error('Empty response from Gemini.');

  return normalizeSlides(JSON.parse(text));
}

/**
 * Call Claude API.
 */
async function parseWithClaude(scriptText, apiKey) {
  if (!apiKey) throw new Error('Claude API key not set. Open Settings to configure.');

  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
      'anthropic-dangerous-direct-browser-access': 'true',
    },
    body: JSON.stringify({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 4096,
      system: PARSER_SYSTEM_PROMPT,
      messages: [{ role: 'user', content: scriptText }],
    })
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(`Claude API error: ${err.error?.message || res.statusText}`);
  }

  const data = await res.json();
  const text = data.content?.[0]?.text;
  if (!text) throw new Error('Empty response from Claude.');

  // Claude may wrap JSON in code fences — strip them
  const cleaned = text.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
  return normalizeSlides(JSON.parse(cleaned));
}

/**
 * Normalize the AI output so every slide has all required keys
 * and the layout field is resolved correctly.
 */
function normalizeSlides(slides) {
  if (!Array.isArray(slides)) throw new Error('AI did not return an array.');

  return slides.map((s, i) => ({
    slide_no:          s.slide_no ?? i + 1,
    screen_type:       s.screen_type ?? 'Talking Head',
    layout:            resolveLayout(s.screen_type ?? s.layout),
    title:             s.title ?? '',
    body_left:         s.body_left ?? '',
    notes_vo:          s.notes_vo ?? '',
    visual_direction:  s.visual_direction ?? '',
    broll_keywords:    s.broll_keywords ?? '',
    envato_queries:    Array.isArray(s.envato_queries) ? s.envato_queries : [],
  }));
}

/**
 * Load/save API settings from localStorage.
 */
function loadSettings() {
  try {
    return JSON.parse(localStorage.getItem('vsb_settings') || '{}');
  } catch {
    return {};
  }
}

function saveSettings(obj) {
  const current = loadSettings();
  localStorage.setItem('vsb_settings', JSON.stringify({ ...current, ...obj }));
}
