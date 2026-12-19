const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const {
  validateApplicationInput,
  validateListQuery,
  isObjectId,
  hasErrors,
} = require('../src/validators/applicationValidator');

describe('validateApplicationInput (create)', () => {
  it('accepts a minimal valid body and trims text', () => {
    const { errors, value } = validateApplicationInput({ company: '  Acme  ', role: ' Intern ' });
    assert.deepEqual(errors, {});
    assert.equal(value.company, 'Acme');
    assert.equal(value.role, 'Intern');
  });

  it('requires company and role', () => {
    const { errors } = validateApplicationInput({});
    assert.equal(errors.company, 'Company is required');
    assert.equal(errors.role, 'Role is required');
  });

  it('rejects whitespace-only required fields', () => {
    const { errors } = validateApplicationInput({ company: '   ', role: 'Dev' });
    assert.equal(errors.company, 'Company is required');
  });

  it('rejects non-string values and over-long text', () => {
    const { errors } = validateApplicationInput({ company: 123, role: 'x'.repeat(101) });
    assert.match(errors.company, /must be text/);
    assert.match(errors.role, /at most 100/);
  });

  it('rejects invalid status and priority', () => {
    const { errors } = validateApplicationInput({
      company: 'A',
      role: 'B',
      status: 'hired',
      priority: { $ne: 'low' },
    });
    assert.match(errors.status, /must be one of/);
    assert.match(errors.priority, /must be one of/);
  });

  it('validates job URLs (http/https only)', () => {
    assert.deepEqual(
      validateApplicationInput({ company: 'A', role: 'B', jobUrl: 'https://example.com/job' }).errors,
      {}
    );
    for (const bad of ['not a url', 'javascript:alert(1)', 'ftp://example.com']) {
      const { errors } = validateApplicationInput({ company: 'A', role: 'B', jobUrl: bad });
      assert.match(errors.jobUrl, /valid http\(s\) link/, bad);
    }
  });

  it('parses valid dates and rejects impossible ones', () => {
    const ok = validateApplicationInput({ company: 'A', role: 'B', appliedDate: '2025-03-14' });
    assert.ok(ok.value.appliedDate instanceof Date);

    for (const bad of ['2024-02-31', '14/03/2025', 'yesterday', '1999-01-01', 42]) {
      const { errors } = validateApplicationInput({ company: 'A', role: 'B', appliedDate: bad });
      assert.match(errors.appliedDate, /valid date/, String(bad));
    }
  });

  it('treats null/empty applied date as "no date"', () => {
    const { value } = validateApplicationInput({ company: 'A', role: 'B', appliedDate: '' });
    assert.equal(value.appliedDate, null);
  });

  it('accepts a valid followUpDate and rejects impossible ones', () => {
    const ok = validateApplicationInput({ company: 'A', role: 'B', followUpDate: '2025-06-01' });
    assert.ok(ok.value.followUpDate instanceof Date);

    for (const bad of ['2024-02-31', '14/06/2025', 'tomorrow', 42]) {
      const { errors } = validateApplicationInput({ company: 'A', role: 'B', followUpDate: bad });
      assert.match(errors.followUpDate, /valid date/, String(bad));
    }
  });

  it('treats null/empty followUpDate as "no date"', () => {
    const { value } = validateApplicationInput({ company: 'A', role: 'B', followUpDate: null });
    assert.equal(value.followUpDate, null);
  });

  it('ignores unknown fields (mass-assignment protection)', () => {
    const { value } = validateApplicationInput({ company: 'A', role: 'B', _id: 'x', isAdmin: true });
    assert.deepEqual(Object.keys(value).sort(), ['company', 'role']);
  });

  it('rejects bodies that are not objects', () => {
    for (const body of [null, 'text', [], 5, undefined]) {
      assert.ok(validateApplicationInput(body).errors.body, String(body));
    }
  });
});

describe('validateApplicationInput (partial update)', () => {
  it('allows updating a single field', () => {
    const { errors, value } = validateApplicationInput({ status: 'offer' }, { partial: true });
    assert.deepEqual(errors, {});
    assert.deepEqual(value, { status: 'offer' });
  });

  it('does not require company/role', () => {
    assert.equal(hasErrors(validateApplicationInput({ notes: 'hi' }, { partial: true }).errors), false);
  });

  it('rejects an update with nothing to change', () => {
    assert.ok(validateApplicationInput({}, { partial: true }).errors.body);
    assert.ok(validateApplicationInput({ unknown: 1 }, { partial: true }).errors.body);
  });

  it('still rejects an emptied required field', () => {
    const { errors } = validateApplicationInput({ company: '' }, { partial: true });
    assert.equal(errors.company, 'Company is required');
  });
});

describe('validateListQuery', () => {
  it('applies defaults', () => {
    const { errors, value } = validateListQuery({});
    assert.deepEqual(errors, {});
    assert.deepEqual(value, { sortBy: 'createdAt', order: 'desc', page: 1, limit: 10 });
  });

  it('accepts valid filters, sorting and paging', () => {
    const { errors, value } = validateListQuery({
      status: 'applied',
      priority: 'high',
      search: ' acme ',
      sortBy: 'company',
      order: 'asc',
      page: '2',
      limit: '25',
    });
    assert.deepEqual(errors, {});
    assert.equal(value.search, 'acme');
    assert.equal(value.page, 2);
    assert.equal(value.limit, 25);
  });

  it('blocks NoSQL operator injection via query objects', () => {
    const { errors } = validateListQuery({ status: { $ne: 'applied' }, search: ['a', 'b'] });
    assert.ok(errors.status);
    assert.ok(errors.search);
  });

  it('rejects bad paging and sorting values', () => {
    const { errors } = validateListQuery({ page: '0', limit: '1000', sortBy: 'password', order: 'up' });
    assert.ok(errors.page);
    assert.ok(errors.limit);
    assert.ok(errors.sortBy);
    assert.ok(errors.order);
  });

  it('rejects non-numeric paging values', () => {
    assert.ok(validateListQuery({ page: 'abc' }).errors.page);
    assert.ok(validateListQuery({ limit: '1.5' }).errors.limit);
  });
});

describe('isObjectId', () => {
  it('accepts 24-char hex strings only', () => {
    assert.equal(isObjectId('507f1f77bcf86cd799439011'), true);
    assert.equal(isObjectId('507f1f77bcf86cd79943901'), false);
    assert.equal(isObjectId('zzzzzzzzzzzzzzzzzzzzzzzz'), false);
    assert.equal(isObjectId({ $ne: 1 }), false);
  });
});
