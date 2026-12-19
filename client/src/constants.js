export const STATUSES = ['wishlist', 'applied', 'interview', 'offer', 'rejected'];
export const PRIORITIES = ['low', 'medium', 'high'];

export const STATUS_LABELS = {
  wishlist: 'Wishlist',
  applied: 'Applied',
  interview: 'Interview',
  offer: 'Offer',
  rejected: 'Rejected',
};

export const SORT_OPTIONS = [
  { value: 'createdAt:desc', label: 'Newest first' },
  { value: 'createdAt:asc', label: 'Oldest first' },
  { value: 'appliedDate:desc', label: 'Applied date (recent)' },
  { value: 'company:asc', label: 'Company A-Z' },
];

export const LIMITS = { company: 100, role: 100, location: 100, jobUrl: 500, notes: 1000 };
