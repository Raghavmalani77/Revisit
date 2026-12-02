const Joi = require('joi');

const usernamePattern = /^[a-zA-Z0-9_-]+$/;

const registerSchema = Joi.object({
  name: Joi.string().trim().min(2).max(60).required(),
  email: Joi.string().trim().email().lowercase().required(),
  username: Joi.string()
    .trim()
    .lowercase()
    .min(3)
    .max(30)
    .pattern(usernamePattern)
    .messages({
      'string.pattern.base': 'Username may only contain letters, numbers, underscores, and hyphens',
    })
    .required(),
  password: Joi.string().min(8).max(128).required(),
});

const loginSchema = Joi.object({
  email: Joi.string().trim().email().lowercase().required(),
  password: Joi.string().required(),
});

const updateMeSchema = Joi.object({
  name: Joi.string().trim().min(2).max(60),
  username: Joi.string()
    .trim()
    .lowercase()
    .min(3)
    .max(30)
    .pattern(usernamePattern)
    .messages({
      'string.pattern.base': 'Username may only contain letters, numbers, underscores, and hyphens',
    }),
  isPublicProfile: Joi.boolean(),
}).min(1); // Require at least one field to update

module.exports = { registerSchema, loginSchema, updateMeSchema };
