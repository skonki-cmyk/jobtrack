// Single source of truth shared by the Mongoose model and the request validators.
const STATUSES = ['wishlist', 'applied', 'interview', 'offer', 'rejected'];
const PRIORITIES = ['low', 'medium', 'high'];
const SORT_FIELDS = ['createdAt', 'updatedAt', 'appliedDate', 'company'];

const LIMITS = {
  company: 100,
  role: 100,
  location: 100,
  jobUrl: 500,
  notes: 1000,
  search: 100,
};

const PAGINATION = {
  defaultLimit: 10,
  maxLimit: 50,
};

module.exports = { STATUSES, PRIORITIES, SORT_FIELDS, LIMITS, PAGINATION };
