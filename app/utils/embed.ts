// Whether the app runs inside an iframe: an embedded map on another site, or
// the /embed page's own preview (#263).
export function isFramed(): boolean {
  try {
    return window.self !== window.top;
  } catch {
    // A cross-origin parent can make reading `window.top` throw.
    return true;
  }
}
