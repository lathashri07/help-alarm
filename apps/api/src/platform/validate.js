import { AppError } from './errors.js';

/**
 * Usage: router.post('/x', validate({ body: schema }), handler)
 * Checks params, query and body. Replaces them with the cleaned values,
 * so handlers only ever see data that passed the schema.
 */
export function validate(schemas) {
  return (req, _res, next) => {
    for (const part of ['params', 'query', 'body']) {
      if (!schemas[part]) continue;
      const result = schemas[part].safeParse(req[part]);
      if (!result.success) {
        return next(
          new AppError(
            400,
            'VALIDATION',
            'Some fields are invalid.',
            result.error.flatten().fieldErrors,
          ),
        );
      }
      req[part] = result.data;
    }
    next();
  };
}
