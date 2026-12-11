import { Router, type RequestHandler } from 'express';
import { AppError } from '../../shared/errors.js';
import { parse } from '../../shared/validation.js';
import { eventContentSchema, interpretSearchSchema } from './ai.validators.js';
import type { SearchInterpreterService } from './search-interpreter.service.js';
import type { EventContentService } from './event-content.service.js';

/** Mounted behind `requireUser` and `requireAdmin`. `content` is absent when AI is not configured. */
export function aiRoutes(content: EventContentService | undefined, limiter: RequestHandler) {
  const router = Router();

  router.post('/event-content', limiter, async (req, res) => {
    if (!content) {
      throw notConfigured();
    }
    res.json({ data: await content.generate(parse(eventContentSchema, req.body)) });
  });

  return router;
}

const notConfigured = () =>
  new AppError(503, 'AI_NOT_CONFIGURED', 'AI features are not set up on this server');

/**
 * POST /api/events/interpret-search. Returns filters only; the browser then runs the normal
 * search with them, so the AI never reads or returns event data.
 */
export function interpretSearchHandler(
  interpreter: SearchInterpreterService | undefined,
  limiter: RequestHandler,
): RequestHandler[] {
  return [
    limiter,
    async (req, res) => {
      if (!interpreter) throw notConfigured();
      const { query } = parse(interpretSearchSchema, req.body);
      res.json({ data: { filters: await interpreter.interpret(query) } });
    },
  ];
}
