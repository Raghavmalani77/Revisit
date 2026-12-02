const Joi = require('joi');
const { PLATFORMS, DIFFICULTIES, OUTCOMES } = require('../models/Problem');

const topicItem = Joi.string().trim().lowercase().min(1).max(40);

const createProblemSchema = Joi.object({
  title: Joi.string().trim().min(1).max(200).required(),
  link: Joi.string()
    .trim()
    .uri({ scheme: ['http', 'https'] })
    .allow('')
    .default(''),
  platform: Joi.string()
    .valid(...PLATFORMS)
    .default('LeetCode'),
  topics: Joi.array().items(topicItem).max(15).default([]),
  difficulty: Joi.string()
    .valid(...DIFFICULTIES)
    .required(),
  notes: Joi.string().max(10000).allow('').default(''),
  confidence: Joi.number().integer().min(1).max(5).required(),
});

const updateProblemSchema = Joi.object({
  title: Joi.string().trim().min(1).max(200),
  link: Joi.string()
    .trim()
    .uri({ scheme: ['http', 'https'] })
    .allow(''),
  platform: Joi.string().valid(...PLATFORMS),
  topics: Joi.array().items(topicItem).max(15),
  difficulty: Joi.string().valid(...DIFFICULTIES),
  notes: Joi.string().max(10000).allow(''),
  confidence: Joi.number().integer().min(1).max(5),
}).min(1);

const listProblemsQuerySchema = Joi.object({
  q: Joi.string().trim().max(100).allow('').default(''),
  topic: Joi.string().trim().lowercase().max(40).allow('').default(''),
  difficulty: Joi.string()
    .valid(...DIFFICULTIES, '')
    .default(''),
  platform: Joi.string()
    .valid(...PLATFORMS, '')
    .default(''),
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(50).default(10),
});

const importProblemsSchema = Joi.object({
  format: Joi.string().valid('json', 'csv').default('json'),
  content: Joi.string().max(500000),
  problems: Joi.array().items(Joi.object()).min(1).max(200),
}).or('problems', 'content');

const reviseProblemSchema = Joi.object({
  outcome: Joi.string()
    .valid(...OUTCOMES)
    .required(),
});

module.exports = {
  createProblemSchema,
  updateProblemSchema,
  listProblemsQuerySchema,
  importProblemsSchema,
  reviseProblemSchema,
};
