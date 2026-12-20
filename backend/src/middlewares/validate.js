/**
 * validate(z.object({ body?, params?, query? }))
 * Parsed (coerced / defaulted / stripped) values replace the originals,
 * which also protects every handler from mass-assignment of unknown keys.
 */
const validate = (schema) => (req, res, next) => {
  try {
    const { body, params, query } = schema.shape;

    if (body) req.body = body.parse(req.body ?? {});
    if (params) Object.assign(req.params, params.parse(req.params));
    if (query) {
      const parsed = query.parse(req.query ?? {});
      // Express 5: req.query is a prototype getter, so shadow it on the instance
      Object.defineProperty(req, 'query', {
        value: parsed,
        writable: true,
        configurable: true,
        enumerable: true,
      });
    }
    next();
  } catch (err) {
    next(err); // ZodError → errorHandler → 400
  }
};

export default validate;
