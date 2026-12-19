import { LIMITS } from '../constants.js';

const isHttpUrl = (text) => {
  try {
    const url = new URL(text);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
};

// Client-side validation gives instant feedback. The server repeats every
// check because the browser can never be trusted.
export function validateForm(values) {
  const errors = {};
  const company = values.company.trim();
  const role = values.role.trim();

  if (!company) errors.company = 'Company is required';
  else if (company.length > LIMITS.company) errors.company = `Max ${LIMITS.company} characters`;

  if (!role) errors.role = 'Role is required';
  else if (role.length > LIMITS.role) errors.role = `Max ${LIMITS.role} characters`;

  if (values.location.trim().length > LIMITS.location) errors.location = `Max ${LIMITS.location} characters`;
  if (values.notes.trim().length > LIMITS.notes) errors.notes = `Max ${LIMITS.notes} characters`;

  const url = values.jobUrl.trim();
  if (url && !isHttpUrl(url)) errors.jobUrl = 'Enter a valid http(s) link';

  return errors;
}
