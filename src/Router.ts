import { Router } from "express";
import { ShortenerView } from "./views/ShortenerView.js";

export function createShortenerRoutes(view: ShortenerView): Router {
    const router = Router();

    router.post('/api/shorten', view.createShortener);

    router.get('/:shortCode', view.translate);
    router.get("/api/urls", view.listUrls)

    return router;
}