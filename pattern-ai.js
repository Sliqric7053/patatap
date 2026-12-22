/* Structured, strictly validated on-device pattern data. */
(function (root) {
  'use strict';
  function hasDescription(input) {
    return typeof input === 'string' && /\p{L}/u.test(input);
  }
  function schema(keys) {
    return {
      type: 'object',
      properties: {steps: {type: 'array', minItems: 4, maxItems: 16,
        items: {type: 'string', enum: [...keys]}}},
      required: ['steps'], additionalProperties: false
    };
  }
  function systemPrompt(samples) {
    const soundMap = Object.entries(samples).map(([key, file]) =>
      `${key}=${file.replace(/\.mp3$/, '').replace(/-/g, ' ')}`).join(', ');
    return 'Compose a repeating musical rhythm based on the description. Make 8 steps by default; use 4 to 16 only if the user requests a different length. ' +
      'Choose only from the actual sound library below. Return a JSON object with a steps array ' +
      'of individual lowercase pad letters. Repetition and contrast create rhythm. ' +
      'For example {"steps":["q","w","q","e","q","w","q","r"]}. ' +
      'Sounds: ' + soundMap + '.';
  }
  function parse(output, keys) {
    const allowed = new Set(keys);
    try {
      const data = JSON.parse(output);
      if (!data || Array.isArray(data) || typeof data !== 'object' ||
          Object.keys(data).length !== 1 || !Array.isArray(data.steps) ||
          data.steps.length < 4 || data.steps.length > 16 ||
          data.steps.some(key => typeof key !== 'string' || !allowed.has(key))) throw new Error();
      return [...data.steps];
    } catch {
      const error = new Error('Invalid pattern output');
      error.name = 'PatternOutputError';
      throw error;
    }
  }
  const api = Object.freeze({hasDescription, schema, systemPrompt, parse});
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.PatternAI = api;
})(globalThis);
