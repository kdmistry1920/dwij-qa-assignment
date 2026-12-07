import { test, expect } from '@playwright/test';
import { formatReport } from '../../src/report';

test.describe('formatReport', () => {
  test('lists missing, unexpected and each mismatched field', () => {
    const report = formatReport({
      missing: ['P1004'],
      unexpected: ['P1006'],
      mismatched: [
        { key: 'P1003', differences: [{ field: 'premium', expected: '980.00', actual: '890.00' }] },
        { key: 'P1005', differences: [{ field: 'status', expected: 'Active', actual: 'Cancelled' }] },
      ],
    });
    expect(report).toBe(
      [
        'Missing (in expected, not in actual): P1004',
        'Unexpected (in actual, not in expected): P1006',
        'Mismatched:',
        '  P1003  premium: expected "980.00", actual "890.00"',
        '  P1005  status: expected "Active", actual "Cancelled"',
      ].join('\n'),
    );
  });

  test('says when there are no differences', () => {
    expect(formatReport({ missing: [], unexpected: [], mismatched: [] })).toBe('No differences found.');
  });

  test('shows "none" for empty sections and "(no field)" for a field missing on one side', () => {
    const report = formatReport({
      missing: [],
      unexpected: [],
      mismatched: [{ key: 'A', differences: [{ field: 'city', expected: 'Pune', actual: undefined }] }],
    });
    expect(report).toContain('Missing (in expected, not in actual): none');
    expect(report).toContain('  A  city: expected "Pune", actual (no field)');
  });
});
