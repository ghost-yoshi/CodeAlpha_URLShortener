import { Router } from "express";
import { ShortenerView } from "./views/ShortenerView.js";

export async function createShortenerRoutes(view: ShortenerView): Router {
    const router = Router();

    router.post('/api/shorten', view.createShortener);

    router.get('/:shortcode', view.translate);

    return router;
}