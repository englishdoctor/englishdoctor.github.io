// Entry point: loads every screen module and starts the app.
import { start, onBoot, registerRoutes, render, replace } from './core.js';
import { loadContent } from './data.js';
import { bootUnlock, cloudInit, onCloudChange } from './cloud.js';
import './ui.js';
import './lock.js';
import './screens.js';
import { drawCertificate } from './course.js';
import { simAfterRender } from './practice.js';
import './tools.js';
import './admin.js';

registerRoutes({
  afterRender: (route) => {
    simAfterRender(route);
    if (route.name === 'certificate') document.fonts?.ready.then(drawCertificate) ?? drawCertificate();
  },
});
// Links marked data-replace page through a day without growing the back stack.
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
