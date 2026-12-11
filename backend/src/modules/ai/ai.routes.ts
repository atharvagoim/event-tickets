import { Router, type RequestHandler } from 'express';
import { AppError } from '../../shared/errors.js';
import { parse } from '../../shared/validation.js';
import { eventContentSchema } from './ai.validators.js';
import type { EventContentService } from './event-content.service.js';

/** Mounted behind `requireUser` and `requireAdmin`. `content` is absent when AI is not configured. */
export function aiRoutes(content: EventContentService | undefined, limiter: RequestHandler) {
  const router = Router();

  router.post('/event-content', limiter, async (req, res) => {
    if (!content) {
      throw new AppError(503, 'AI_NOT_CONFIGURED', 'AI features are not set up on this server');
    }
    res.json({ data: await content.generate(parse(eventContentSchema, req.body)) });
  });

  return router;
}
