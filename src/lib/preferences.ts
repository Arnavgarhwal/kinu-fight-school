/**
 * Visitor preference storage. Theme is remembered across visits (localStorage) only when the
 * visitor has accepted the "Preferences" cookie category; otherwise it lasts for the session.
 */
export const CONSENT_STORAGE_KEY = "keeayo-cookie-consent";
export const THEME_STORAGE_KEY = "keeayo-theme";
export type Theme = "light" | "dark";

export function hasPreferencesConsent(): boolean {
  try {
    const raw = window.localStorage.getItem(CONSENT_STORAGE_KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw) as { categories?: { preferences?: boolean } };
    return parsed.categories?.preferences === true;
  } catch {
    return false;
  }
}

export function currentTheme(): Theme {
  return document.documentElement.classList.contains("dark") ? "dark" : "light";
}

export function applyTheme(theme: Theme) {
  const root = document.documentElement;
  root.classList.toggle("dark", theme === "dark");
  root.style.colorScheme = theme;
  try {
    if (hasPreferencesConsent()) {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
      window.sessionStorage.removeItem(THEME_STORAGE_KEY);
    } else {
      window.sessionStorage.setItem(THEME_STORAGE_KEY, theme);
      window.localStorage.removeItem(THEME_STORAGE_KEY);
    }
  } catch {
    /* storage unavailable — theme still applies for this page */
  }
}

/** Runs before first paint (inlined in the document head) so the right theme shows immediately. */
export const themeBootScript = `(function(){try{var d=document.documentElement;var c=null;try{c=JSON.parse(localStorage.getItem('${CONSENT_STORAGE_KEY}')||'null')}catch(e){}var p=c&&c.categories&&c.categories.preferences===true;var t=(p&&localStorage.getItem('${THEME_STORAGE_KEY}'))||sessionStorage.getItem('${THEME_STORAGE_KEY}');if(t!=='light'&&t!=='dark'){t=window.matchMedia&&window.matchMedia('(prefers-color-scheme: light)').matches?'light':'dark'}d.classList.toggle('dark',t==='dark');d.style.colorScheme=t}catch(e){}})();`;
