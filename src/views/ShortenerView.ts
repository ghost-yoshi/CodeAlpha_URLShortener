import crypto from 'node:crypto';
import type { Request, Response } from 'express';
import { Database } from '../db/Database.js';

export class ShortenerView {
  // Pattern regex verifyng if urn has a normal pattern for http/https
  private static readonly URL_PATTERN =
    /^https?:\/\/(localhost|([a-zA-Z0-9-]+\.)+[a-zA-Z]{2,})(:\d+)?(\/.*)?$/;

  constructor(private readonly db: Database) {}

  // aways verify if the url match standard node expression
  private matchesUrlPattern(value: string): boolean {
    if (!ShortenerView.URL_PATTERN.test(value)) {
      return false;
    }
    try {
      new URL(value);
      return true;
    } catch {
      return false;
    }
  }

  private generateUniqueCode(): string {
    let code = '';
    do {
      code = crypto.randomBytes(4).toString('base64url');
    } while (this.db.existsByCode(code));
    return code;
  }

  public listUrls = (_req: Request, res: Response): void => {
    const urls = this.db.getAllUrls();
    res.json(urls);
  };

  // Method called for do a short url (POST /api/shorten)
  public createShortener = (req: Request, res: Response): void => {
    const { url } = req.body as { url?: string };

    // not url or bad url -> 400 Bad Request
    if (!url || !this.matchesUrlPattern(url)) {
      res.status(400).json({
        error: 'URL absente ou invalide. Format attendu : http(s)://domaine.ext/...',
      });
      return;
    }

    // Valid URL -> generation and save in BD ->  201
    const shortCode = this.generateUniqueCode();
    this.db.insertUrl(shortCode, url);

    const shortUrl = `${req.protocol}://${req.get('host')}/${shortCode}`;
    res.status(201).json({
      shortCode,
      shortUrl,
      originalUrl: url,
    });
  };

  //called Method for redirecting a short url to the real one (GET /:shortCode)
  public translate = (req: Request, res: Response): void => {
    const { shortCode } = (req.params);
    if (typeof shortCode !== 'string') {
      res.status(400).json({ error: 'Paramètre invalide.' });
    return;
    }
    const originalUrl = this.db.findByCode(shortCode);

    // unknown url -> 404 Not Found
    if (!originalUrl) {
      res.status(404).json({ error: 'Ce lien court n’existe pas.' });
      return;
    }

    // code -> redirection HTTP 302
    res.redirect(originalUrl);
  };
}