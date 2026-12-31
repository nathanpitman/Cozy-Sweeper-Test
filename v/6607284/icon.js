// Installed as a Mac app from Claude, the game shows its own icon in the Dock. Everywhere else this does nothing.
try {
  const desktop = await window.claude?.use?.('desktop');
  if (desktop?.app) {
    const blob = await (await fetch('./icons/mac.png')).blob(), r = new FileReader();
    r.onload = () => desktop.app.dock.setIcon(r.result).catch(() => {}); r.readAsDataURL(blob);
  }
} catch {}
