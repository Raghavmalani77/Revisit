const express = require('express');
const {
  listProblems,
  getDueProblems,
  createProblem,
  getProblemById,
  updateProblem,
  deleteProblem,
  reviseProblem,
  importProblems,
} = require('../controllers/problemController');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');
const {
  createProblemSchema,
  updateProblemSchema,
  listProblemsQuerySchema,
  importProblemsSchema,
  reviseProblemSchema,
} = require('../validators/problemValidator');

const router = express.Router();

// Every problem route requires an authenticated user
router.use(protect);

router.get('/', validate(listProblemsQuerySchema, 'query'), listProblems);
router.post('/', validate(createProblemSchema), createProblem);

// Static sub-routes MUST appear before /:id so Express doesn't treat them as an :id
router.get('/due', getDueProblems);
router.post('/import', validate(importProblemsSchema), importProblems);

router.get('/:id', getProblemById);
router.patch('/:id', validate(updateProblemSchema), updateProblem);
router.delete('/:id', deleteProblem);
router.post('/:id/revise', validate(reviseProblemSchema), reviseProblem);

module.exports = router;
