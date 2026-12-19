const Application = require('../models/Application');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const escapeRegex = require('../utils/escapeRegex');
const { STATUSES } = require('../constants');
const {
  validateApplicationInput,
  validateListQuery,
  hasErrors,
} = require('../validators/applicationValidator');

// GET /api/applications?status=&priority=&search=&sortBy=&order=&page=&limit=
exports.list = asyncHandler(async (req, res) => {
  const { errors, value } = validateListQuery(req.query);
  if (hasErrors(errors)) throw new ApiError(400, 'Invalid query parameters', errors);

  const { status, priority, search, sortBy, order, page, limit } = value;

  const filter = {};
  if (status) filter.status = status;
  if (priority) filter.priority = priority;
  if (search) {
    const pattern = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ company: pattern }, { role: pattern }, { location: pattern }];
  }

  // _id as a tie-breaker keeps pagination stable when sort values are equal.
  const sort = { [sortBy]: order === 'asc' ? 1 : -1, _id: -1 };

  const [data, total] = await Promise.all([
    Application.find(filter)
      .sort(sort)
      .skip((page - 1) * limit)
      .limit(limit),
    Application.countDocuments(filter),
  ]);

  res.json({
    data,
    meta: { total, page, limit, pages: Math.max(1, Math.ceil(total / limit)) },
  });
});

// GET /api/applications/stats
exports.stats = asyncHandler(async (req, res) => {
  const grouped = await Application.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]);

  const byStatus = Object.fromEntries(STATUSES.map((s) => [s, 0]));
  for (const { _id, count } of grouped) byStatus[_id] = count;

  const total = Object.values(byStatus).reduce((sum, n) => sum + n, 0);
  res.json({ data: { total, byStatus } });
});

// GET /api/applications/:id
exports.getOne = asyncHandler(async (req, res) => {
  const application = await Application.findById(req.params.id);
  if (!application) throw new ApiError(404, 'Application not found');
  res.json({ data: application });
});

// POST /api/applications
exports.create = asyncHandler(async (req, res) => {
  const { errors, value } = validateApplicationInput(req.body);
  if (hasErrors(errors)) throw new ApiError(400, 'Validation failed', errors);

  const application = await Application.create(value);
  res.status(201).json({ data: application });
});

// PATCH /api/applications/:id  (partial update)
exports.update = asyncHandler(async (req, res) => {
  const { errors, value } = validateApplicationInput(req.body, { partial: true });
  if (hasErrors(errors)) throw new ApiError(400, 'Validation failed', errors);

  const application = await Application.findByIdAndUpdate(
    req.params.id,
    { $set: value },
    { new: true, runValidators: true }
  );
  if (!application) throw new ApiError(404, 'Application not found');
  res.json({ data: application });
});

// DELETE /api/applications/:id
exports.remove = asyncHandler(async (req, res) => {
  const application = await Application.findByIdAndDelete(req.params.id);
  if (!application) throw new ApiError(404, 'Application not found');
  res.status(204).end();
});
