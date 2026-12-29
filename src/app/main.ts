import '../styles/index.css';
import { App } from './app';
const root = document.querySelector<HTMLDivElement>('#app');
if (!root) throw new Error('App root element was not found');
new App(root).start();