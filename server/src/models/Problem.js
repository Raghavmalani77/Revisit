const mongoose = require('mongoose');

const PLATFORMS = ['LeetCode', 'Codeforces', 'GFG', 'HackerRank', 'Other'];
const DIFFICULTIES = ['Easy', 'Medium', 'Hard'];
const OUTCOMES = ['easy', 'hard', 'forgot'];

const revisionEntrySchema = new mongoose.Schema(
  {
    revisedAt: { type: Date, default: Date.now },
    outcome: { type: String, enum: OUTCOMES, required: true },
    intervalDaysUsed: { type: Number, required: true, min: 1 },
  },
  { _id: false }
);

const problemSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    title: {
      type: String,
      required: [true, 'Problem title is required'],
      trim: true,
      maxlength: [200, 'Title cannot exceed 200 characters'],
    },
    link: {
      type: String,
      trim: true,
      default: '',
    },
    platform: {
      type: String,
      enum: PLATFORMS,
      default: 'LeetCode',
    },
    topics: [
      {
        type: String,
        trim: true,
        lowercase: true,
      },
    ],
    difficulty: {
      type: String,
      enum: DIFFICULTIES,
      required: [true, 'Difficulty is required'],
    },
    notes: {
      type: String,
      default: '',
      maxlength: [10000, 'Notes cannot exceed 10000 characters'],
    },
    confidence: {
      type: Number,
      required: [true, 'Confidence rating (1-5) is required'],
      min: 1,
      max: 5,
    },
    // Index into spaced-repetition intervals [1, 3, 7, 21]
    intervalIndex: {
      type: Number,
      default: 0,
      min: 0,
      max: 3,
    },
    nextRevisionAt: {
      type: Date,
      required: true,
    },
    lastRevisedAt: {
      type: Date,
      default: null,
    },
    // Embedded history: bounded per problem, always read with the problem in 1 query
    revisionHistory: {
      type: [revisionEntrySchema],
      default: [],
    },
  },
  { timestamps: true }
);

// Compound indexes following ESR (Equality -> Sort/Range) for our primary queries
problemSchema.index({ userId: 1, nextRevisionAt: 1 }); // Today's revisions
problemSchema.index({ userId: 1, difficulty: 1, platform: 1 }); // Filtered problem list
problemSchema.index({ userId: 1, topics: 1 }); // Topic filter & weakness aggregation
problemSchema.index({ userId: 1, createdAt: -1 }); // Default newest-first pagination

module.exports = mongoose.model('Problem', problemSchema);
module.exports.PLATFORMS = PLATFORMS;
module.exports.DIFFICULTIES = DIFFICULTIES;
module.exports.OUTCOMES = OUTCOMES;
