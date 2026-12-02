const { createProblemSchema } = require('../validators/problemValidator');
const { PLATFORMS, DIFFICULTIES } = require('../models/Problem');
const { AppError } = require('../middleware/errorHandler');

const PLATFORM_MAP = new Map(PLATFORMS.map((p) => [p.toLowerCase(), p]));
const DIFFICULTY_MAP = new Map(DIFFICULTIES.map((d) => [d.toLowerCase(), d]));

/**
 * Parse a single CSV line while respecting quoted values and escaped quotes ("").
 */
function parseCsvLine(line) {
  const fields = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];

    if (inQuotes) {
      if (ch === '"' && line[i + 1] === '"') {
        current += '"';
        i += 1; // Skip escaped quote
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        current += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      fields.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  fields.push(current.trim());
  return fields;
}

/**
 * Parse raw CSV text (with header row) into normalized candidate problem objects.
 */
function parseCsvText(csvText) {
  const lines = csvText
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n')
    .filter((line) => line.trim().length > 0);

  if (lines.length < 2) {
    throw new AppError(400, 'CSV must contain a header row and at least one problem row.');
  }

  const headers = parseCsvLine(lines[0]).map((h) => h.toLowerCase());
  const rows = [];

  for (let i = 1; i < lines.length; i += 1) {
    const values = parseCsvLine(lines[i]);
    const rowObj = {};
    headers.forEach((header, idx) => {
      if (values[idx] !== undefined) {
        rowObj[header] = values[idx];
      }
    });
    rows.push(rowObj);
  }

  return rows;
}

/**
 * Normalize raw imported fields (case-insensitive difficulty/platform, string topics -> array).
 */
function normalizeRawProblem(raw) {
  const normalized = { ...raw };

  if (typeof normalized.platform === 'string') {
    const mapped = PLATFORM_MAP.get(normalized.platform.trim().toLowerCase());
    if (mapped) normalized.platform = mapped;
  }

  if (typeof normalized.difficulty === 'string') {
    const mapped = DIFFICULTY_MAP.get(normalized.difficulty.trim().toLowerCase());
    if (mapped) normalized.difficulty = mapped;
  }

  if (typeof normalized.topics === 'string') {
    // Allow comma, semicolon, or pipe separated topic strings in CSV imports
    normalized.topics = normalized.topics
      .split(/[;|,]/)
      .map((t) => t.trim().toLowerCase())
      .filter(Boolean);
  }

  if (normalized.confidence !== undefined && normalized.confidence !== '') {
    normalized.confidence = Number(normalized.confidence);
  }

  return normalized;
}

/**
 * Parse and validate an import payload ({ format, content, problems }).
 * Returns an array of validated problem objects ready to schedule & insert.
 */
function parseAndValidateImport({ format = 'json', content, problems }) {
  let rawRows;

  if (Array.isArray(problems)) {
    rawRows = problems;
  } else if (format === 'csv') {
    rawRows = parseCsvText(content);
  } else {
    try {
      const parsed = JSON.parse(content);
      rawRows = Array.isArray(parsed) ? parsed : parsed.problems;
    } catch {
      throw new AppError(400, 'Invalid JSON format in imported file.');
    }
  }

  if (!Array.isArray(rawRows) || rawRows.length === 0) {
    throw new AppError(400, 'Import must contain at least one problem.');
  }
  if (rawRows.length > 200) {
    throw new AppError(400, 'Cannot import more than 200 problems in a single batch.');
  }

  const validatedRows = [];
  const rowErrors = [];

  rawRows.forEach((rawRow, index) => {
    const normalized = normalizeRawProblem(rawRow);
    const { error, value } = createProblemSchema.validate(normalized, {
      abortEarly: false,
      stripUnknown: true,
    });

    if (error) {
      error.details.forEach((detail) => {
        rowErrors.push({
          field: `row[${index}].${detail.path.join('.')}`,
          message: detail.message.replace(/"/g, ''),
        });
      });
    } else {
      validatedRows.push(value);
    }
  });

  if (rowErrors.length > 0) {
    throw new AppError(400, 'Some imported rows failed validation', rowErrors);
  }

  return validatedRows;
}

module.exports = { parseAndValidateImport, parseCsvLine };
