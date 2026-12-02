// Entry point: loads every screen module and starts the app.
import { start, onBoot, registerRoutes, render, replace } from './core.js';
import { loadContent } from './data.js';
import { bootUnlock, cloudInit, onCloudChange } from './cloud.js';
import './ui.js';
import './lock.js';
import { fitPage } from './book.js';
import './trace.js';
import './games.js';
import { drawCertificate } from './parents.js';
import './admin.js';

registerRoutes({
  afterRender: (route) => {
    if (route.name === 'page') fitPage();
    if (route.name === 'certificate') (document.fonts?.ready || Promise.resolve()).then(drawCertificate);
  },
});
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[data-replace]');
  if (!a) return;
  e.preventDefault();
  replace(a.getAttribute('href'));
  window.scrollTo(0, 0);
});
onBoot(bootUnlock);
onCloudChange(render);
start(loadContent).then(() => cloudInit());
