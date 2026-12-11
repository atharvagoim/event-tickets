import base from './playwright.config';

/** `npx playwright test -c screenshots.config.ts` regenerates docs/screenshots. */
export default { ...base, testDir: './screenshots' };
