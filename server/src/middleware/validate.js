const { AppError } = require('./errorHandler');

/**
 * Express middleware factory that validates req[property] against a Joi schema.
 * Strips unknown fields so unexpected payload keys never reach controllers.
 */
function validate(schema, property = 'body') {
  return (req, _res, next) => {
    const { error, value } = schema.validate(req[property], {
      abortEarly: false, // Return all validation errors at once, not just the first
      stripUnknown: true,
    });

    if (error) {
      const formattedErrors = error.details.map((detail) => ({
        field: detail.path.join('.'),
        message: detail.message.replace(/"/g, ''),
      }));
      return next(new AppError(400, 'Validation failed', formattedErrors));
    }

    req[property] = value;
    return next();
  };
}

module.exports = validate;
