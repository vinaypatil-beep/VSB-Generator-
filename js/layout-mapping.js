/**
 * Layout Mapping — maps screen_type values from the AI parser
 * to the locked Google Slides template layout names.
 *
 * Template slide names:
 *   #1  Coursera Screen   -> BLANK
 *   #2  Title Screen      -> TITLE
 *   #16 Talking Head      -> TITLE_AND_BODY
 *   #23 B-roll Screen     -> CAPTION_ONLY
 *   #5  Learning Objective -> Learning_Objectives
 */

const LAYOUT_MAP = {
  'Coursera Screen':    'BLANK',
  'Title Screen':       'TITLE',
  'Talking Head':       'TITLE_AND_BODY',
  'B-roll Screen':      'CAPTION_ONLY',
  'Learning Objective': 'Learning_Objectives',
};

// Reverse lookup: layout -> screen_type
const LAYOUT_REVERSE = Object.fromEntries(
  Object.entries(LAYOUT_MAP).map(([k, v]) => [v, k])
);

// All valid layout values
const VALID_LAYOUTS = Object.values(LAYOUT_MAP);

/**
 * Resolve a screen_type string to the canonical layout name.
 * Falls back to 'BLANK' for unknown types.
 */
function resolveLayout(screenType) {
  if (!screenType) return 'BLANK';
  // Direct match on screen type
  if (LAYOUT_MAP[screenType]) return LAYOUT_MAP[screenType];
  // Already a layout value
  if (VALID_LAYOUTS.includes(screenType)) return screenType;
  // Fuzzy: case-insensitive match
  const lower = screenType.toLowerCase();
  for (const [key, val] of Object.entries(LAYOUT_MAP)) {
    if (key.toLowerCase() === lower) return val;
  }
  return 'BLANK';
}

/**
 * Return a human-readable label for a layout.
 */
function layoutLabel(layout) {
  return LAYOUT_REVERSE[layout] || layout;
}

/**
 * Return CSS badge class suffix for a layout.
 */
function layoutBadgeClass(layout) {
  return `badge-${layout}`;
}
