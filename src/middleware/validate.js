const { validationResult } = require('express-validator');

// Formats express-validator errors into a cleaner response
function validate(req, res, next) {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    const formatted = errors.array().map((e) => ({
      field: e.path,
      message: e.msg,
      value: e.value,
    }));

    return res.status(400).json({
      success: false,
      message: 'Validation failed.',
      errors: formatted,
    });
  }

  next();
}

module.exports = { validate };
