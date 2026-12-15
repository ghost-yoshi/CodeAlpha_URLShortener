import crypto from 'node:crypto';
import type { Request, Response } from 'express';
import { Database } from '../db/Database.js';

export class ShortenerView {
  // Pattern regex verifyng if urn has a normal pattern for http/https
  private static readonly URL_PATTERN =
    /^https?:\/\/(localhost|([a-zA-Z0-9-]+\.)+[a-zA-Z]{2,})(:\d+)?(\/.*)?$/;

  private static readonly CUSTOM_CODE_PATTERN = /^[A-Za-z0-9_-]{3,32}$/;

  private static readonly MAX_URL_LENGTH = 2048;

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
    const { url, customCode } = (req.body ?? {}) as { url?: string; customCode?: string };

    // not url or bad url -> 400 Bad Request
    if (!url || !this.matchesUrlPattern(url)) {
      res.status(400).json({
        error: 'URL absente ou invalide. Format attendu : http(s)://domaine.ext/...',
      });
      return;
    }

    if (url.length > ShortenerView.MAX_URL_LENGTH) {
      res.status(400).json({
        error: `URL trop longue. Longueur maximale : ${ShortenerView.MAX_URL_LENGTH} caractères.`,
      });
      return;
    }

    let shortCode: string;

    if (typeof customCode === 'string' && customCode.trim() !== '') {
      const code = customCode.trim();

      if (!ShortenerView.CUSTOM_CODE_PATTERN.test(code)) {
        res.status(400).json({
          error:
            'Alias invalide. Utilisez 3 à 32 caractères : lettres, chiffres, tirets et soulignés uniquement.',
        });
        return;
      }

      if (this.db.existsByCode(code)) {
        res.status(409).json({ error: 'Cet alias est déjà utilisé.' });
        return;
      }

      shortCode = code;
    } else {
      shortCode = this.generateUniqueCode();
    }

    // Valid URL -> save in BD -> 201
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

    // count the click before redirecting
    this.db.incrementClicks(shortCode);

    // code -> redirection HTTP 302
    res.redirect(originalUrl);
  };
}
