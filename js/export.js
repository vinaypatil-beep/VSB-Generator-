/**
 * Export Module — copies the locked Google Slides template
 * and replaces placeholder text in each layout slide.
 *
 * Strategy:
 *   1. Copy the template presentation.
 *   2. For each slide in the parsed data, find the matching
 *      layout in the copy by name.
 *   3. Replace placeholders like {{video_title}}, {{notes_vo}},
 *      {{body_left}}, etc.
 */

const TEMPLATE_ID_DEFAULT = '1NK8dbRLi4hdA1Uznd62LE4d32nj00OLH4jU_Ssu9Cec';

// Placeholder tokens used in the template
const PLACEHOLDERS = {
  video_title:      '{{video_title}}',
  title:            '{{title}}',
  body_left:        '{{body_left}}',
  notes_vo:         '{{notes_vo}}',
  visual_direction: '{{visual_direction}}',
  broll_keywords:   '{{broll_keywords}}',
};

/**
 * Export slides to Google Slides.
 * Requires the user to be authenticated with Google (OAuth2 token).
 *
 * @param {Array} slides - Array of slide data objects.
 * @param {string} videoTitle - Overall video title for the presentation.
 * @param {string} [accessToken] - Google OAuth2 access token.
 * @param {string} [templateId] - Template presentation ID to copy.
 * @returns {Promise<string>} URL of the new presentation.
 */
async function exportToSlides(slides, videoTitle, accessToken, templateId) {
  if (!accessToken) throw new Error('Google OAuth2 access token required. Please sign in.');
  const tmplId = templateId || loadSettings().templateId || TEMPLATE_ID_DEFAULT;

  // Step 1: Copy the template
  const copyRes = await fetch(
    `https://slides.googleapis.com/v1/presentations/${tmplId}:copy`,
    {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ title: `VSB — ${videoTitle || 'Untitled'}` }),
    }
  );

  if (!copyRes.ok) {
    const err = await copyRes.json().catch(() => ({}));
    throw new Error(`Failed to copy template: ${err.error?.message || copyRes.statusText}`);
  }

  const copy = await copyRes.json();
  const newPresentationId = copy.presentationId;

  // Step 2: Get the copied presentation to read slide/layout info
  const presRes = await fetch(
    `https://slides.googleapis.com/v1/presentations/${newPresentationId}`,
    {
      headers: { 'Authorization': `Bearer ${accessToken}` },
    }
  );
  const presentation = await presRes.json();

  // Build a lookup of layout name -> layout objectId
  const layouts = {};
  if (presentation.layouts) {
    for (const layout of presentation.layouts) {
      const name = layout.layoutProperties?.displayName || layout.layoutProperties?.name;
      if (name) layouts[name] = layout.objectId;
    }
  }

  // Step 3: Build batch update requests for placeholder replacement
  const requests = [];

  for (const slide of slides) {
    // Replace text placeholders across the entire presentation
    const replacements = {
      [PLACEHOLDERS.video_title]:      videoTitle || '',
      [PLACEHOLDERS.title]:            slide.title || '',
      [PLACEHOLDERS.body_left]:        slide.body_left || '',
      [PLACEHOLDERS.notes_vo]:         slide.notes_vo || '',
      [PLACEHOLDERS.visual_direction]: slide.visual_direction || '',
      [PLACEHOLDERS.broll_keywords]:   slide.broll_keywords || '',
    };

    for (const [placeholder, replacement] of Object.entries(replacements)) {
      requests.push({
        replaceAllText: {
          containsText: { text: placeholder, matchCase: true },
          replaceText: replacement,
        }
      });
    }
  }

  // Step 4: Execute batch update
  if (requests.length > 0) {
    const batchRes = await fetch(
      `https://slides.googleapis.com/v1/presentations/${newPresentationId}:batchUpdate`,
      {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ requests }),
      }
    );

    if (!batchRes.ok) {
      const err = await batchRes.json().catch(() => ({}));
      throw new Error(`Batch update failed: ${err.error?.message || batchRes.statusText}`);
    }
  }

  return `https://docs.google.com/presentation/d/${newPresentationId}/edit`;
}
