"use client";

import { usePortfolioTheme, type PortfolioTheme } from "./theme-provider";

// Tab icon per theme. Ritual has no icon of its own yet and uses Original's.
const ICONS: Record<PortfolioTheme, string> = {
  dark: "original",
  grimoire: "original",
  rebel: "rebel",
  sunset: "sunset",
};

/**
 * The browser-tab icon, matching the current theme and switching with it.
 * React hoists these links into <head>; the server renders the Original icon
 * (the default theme), so it is there without JavaScript too.
 */
export function ThemeFavicon() {
  const { theme } = usePortfolioTheme();
  const name = ICONS[theme];
  return (
    <>
      <link rel="icon" type="image/png" sizes="32x32" href={`/favicons/${name}-32.png`} />
      <link rel="icon" type="image/png" sizes="512x512" href={`/favicons/${name}-512.png`} />
    </>
  );
}
