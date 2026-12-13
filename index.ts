import { App } from './src/app.js';

const PORT = process.env.PORT || 3000;
const app = new App();

app.start(PORT);