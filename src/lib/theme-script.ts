// Shared by the server layout (inline script) and the client theme store. No "use client" here:
// the layout needs the real string, not a client reference.
export const THEME_KEY = "fretwork-theme";
export const DARK_QUERY = "(prefers-color-scheme: dark)";

/**
 * Runs in <head> before first paint (see layout.tsx), so a saved or system dark theme never flashes light.
 * Keep it in step with resolve() in theme.ts.
 */
export const THEME_SCRIPT = `(function(){try{var p=localStorage.getItem("${THEME_KEY}")||"system";var d=p==="dark"||(p==="system"&&matchMedia("${DARK_QUERY}").matches);document.documentElement.setAttribute("data-theme",d?"dark":"light")}catch(e){}})()`;

