import express, { type Application } from 'express';
import { Database } from './db/Database.js';
import { ShortenerView } from './views/ShortenerView.js';
import { createShortenerRoutes } from './Router.js';

export class App {
  public readonly expressApp: Application;
  private readonly db: Database;

  constructor() {
    this.expressApp = express();
    this.db = new Database('urls.db');

    this.initDatabase();
    this.configureMiddlewares();
    this.loadRoutes();
  }

  private initDatabase(): void {
    // Crée la table ou réinitialise si le schéma ne concorde pas
    this.db.init();
  }

 private configureMiddlewares(): void {
    this.expressApp.use(express.json());
    this.expressApp.use(express.static('public'));
  }

  private loadRoutes(): void {
    const shortenerView = new ShortenerView(this.db);
    this.expressApp.use('/', createShortenerRoutes(shortenerView));
  }

  public start(port: number | string): void {
    this.expressApp.listen(port, () => {
      console.log(`Serveur démarré sur http://localhost:${port}`);
    });
  }
}