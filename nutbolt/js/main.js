// Entry point: loads every screen module and starts the app.
import { start, onBoot, registerRoutes, render } from './core.js';
import { loadContent } from './data.js';
import { bootUnlock, cloudInit, onCloudChange } from './cloud.js';
import './ui.js';
import './lock.js';
import './screens.js';
import { lessonAfterRender } from './lesson.js';
import './practice.js';
import './admin.js';

registerRoutes({ afterRender: lessonAfterRender });
onBoot(bootUnlock);
onCloudChange(render);
start(loadContent).then(() => cloudInit());
