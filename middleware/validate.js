function validate(schema, source = 'body') {
  return (req, res, next) => {
    const parsed = schema.safeParse(req[source]);
    if (!parsed.success) {
      const err = new Error('Validation failed');
      err.statusCode = 400;
      err.details = parsed.error.flatten().fieldErrors;
      return next(err);
    }
    req[source] = parsed.data;
    return next();
  };
}

module.exports = validate;