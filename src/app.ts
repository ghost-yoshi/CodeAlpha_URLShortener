import express, { type Application, type NextFunction, type Request, type Response } from 'express';
import { rateLimit } from 'express-rate-limit';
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
    this.configureErrorHandler();
  }

  private initDatabase(): void {
    // Crée la table ou ajoute les colonnes manquantes
    this.db.init();
  }

 private configureMiddlewares(): void {
    this.expressApp.use(express.json({ limit: '10kb' }));
    this.expressApp.use(express.static('public'));
  }

  private loadRoutes(): void {
    const shortenLimiter = rateLimit({
      windowMs: 15 * 60 * 1000,
      limit: 20,
      message: { error: 'Trop de requêtes. Réessayez plus tard.' },
    });

    // Limite uniquement la création de liens (les redirections et la liste restent libres)
    this.expressApp.post('/api/shorten', shortenLimiter);

    const shortenerView = new ShortenerView(this.db);
    this.expressApp.use('/', createShortenerRoutes(shortenerView));
  }

  private configureErrorHandler(): void {
    this.expressApp.use((err: unknown, _req: Request, res: Response, _next: NextFunction): void => {
      const error = err as { type?: string; status?: number; message?: string };
      const isJsonParseError =
        err instanceof SyntaxError ||
        error.type === 'entity.parse.failed' ||
        (error.status === 400 && typeof error.message === 'string' && error.message.includes('JSON'));

      if (isJsonParseError) {
        res.status(400).json({ error: 'JSON invalide dans le corps de la requête.' });
        return;
      }

      res.status(500).json({ error: 'Erreur interne du serveur.' });
    });
  }

  public start(port: number | string): void {
    this.expressApp.listen(port, () => {
      console.log(`Serveur démarré sur http://localhost:${port}`);
    });
  }
}
