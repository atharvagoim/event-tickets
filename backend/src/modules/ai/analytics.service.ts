import type { Database } from '../../db/client.js';
import type { Clock } from '../../shared/validation.js';
import type { AnalyticsInterpreterService, AnalyticsQuery } from './analytics.interpreter.js';
import { runAnalytics, type AnalyticsResult } from './analytics.repository.js';

export type AnalyticsAnswer = AnalyticsResult & { query: AnalyticsQuery };

/** Question in, real figures out: the AI picks the report, the database supplies the numbers. */
export class AnalyticsService {
  constructor(
    private readonly interpreter: AnalyticsInterpreterService,
    private readonly db: Database,
    private readonly clock: Clock,
  ) {}

  async ask(question: string): Promise<AnalyticsAnswer> {
    const query = await this.interpreter.interpret(question);
    return { query, ...(await runAnalytics(this.db, query, this.clock())) };
  }
}
