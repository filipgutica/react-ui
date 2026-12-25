// No 'use client' here: a server that writes the page's <head> needs the script's text.

export type SiteAppearanceChoice = 'system' | 'light' | 'dark'
export type SiteAppearance = 'light' | 'dark'

/** Every site in the family shares this key, in either library, so it must not change. */
export const SITE_APPEARANCE_KEY = 'tool-site-theme'

/**
 * Applies the stored choice before the first paint. Serve it as a blocking script in the document's head,
 * from a file when your policy has no inline scripts.
 */
export const siteThemeBootScript = `(function () {
  var choice;
  try { choice = localStorage.getItem('${SITE_APPEARANCE_KEY}'); } catch (error) {}
  if (choice === 'light' || choice === 'dark') document.documentElement.dataset.theme = choice;
})();
`

/** Light and Dark set `data-theme`. System removes it, and the stylesheet then follows the device. */
export const applySiteAppearance = ({ root, choice }: { root: HTMLElement, choice: SiteAppearanceChoice }): void => {
  if (choice === 'system') delete root.dataset.theme
  else root.dataset.theme = choice
}
