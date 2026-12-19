import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { validateForm } from './validate.js';

const base = { company: 'Acme', role: 'Intern', location: '', jobUrl: '', notes: '' };

describe('validateForm', () => {
  it('passes a valid form', () => {
    assert.deepEqual(validateForm(base), {});
  });

  it('requires company and role', () => {
    const errors = validateForm({ ...base, company: '  ', role: '' });
    assert.equal(errors.company, 'Company is required');
    assert.equal(errors.role, 'Role is required');
  });

  it('checks the job URL', () => {
    assert.ok(validateForm({ ...base, jobUrl: 'hello' }).jobUrl);
    assert.ok(validateForm({ ...base, jobUrl: 'javascript:alert(1)' }).jobUrl);
    assert.deepEqual(validateForm({ ...base, jobUrl: 'https://example.com' }), {});
  });

  it('enforces maximum lengths', () => {
    assert.ok(validateForm({ ...base, company: 'x'.repeat(101) }).company);
    assert.ok(validateForm({ ...base, notes: 'x'.repeat(1001) }).notes);
  });
});
