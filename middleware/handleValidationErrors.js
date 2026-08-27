const { validationResult } = require('express-validator');

// Runs after express-validator's check()/body() chains.
// If any validation failed, responds with 422 and a list of invalid fields.
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    return res.status(422).json({
      status: 'fail',
      message: 'Validation failed',
      errors: errors.array().map((err) => ({
        field: err.path,
        message: err.msg,
      })),
    });
  }

  next();
};

module.exports = handleValidationErrors;
