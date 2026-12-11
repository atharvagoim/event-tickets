import { z } from 'zod';
import { notFound, validationError } from './errors.js';

export function parse<T extends z.ZodType>(schema: T, input: unknown): z.output<T> {
  const result = schema.safeParse(input ?? {});
  if (!result.success) {
    throw validationError(
      result.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message })),
    );
  }
  return result.data;
}

/** A malformed id can never match a row, so it is reported as "not found". */
export function parseId(value: unknown, resource: string): string {
  const result = z.uuid().safeParse(value);
  if (!result.success) throw notFound(resource);
  return result.data;
}

export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).max(10_000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(12),
});

export type Pagination = z.infer<typeof paginationSchema>;
export type Clock = () => Date;
