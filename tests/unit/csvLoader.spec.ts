import { test, expect } from '@playwright/test';
import path from 'node:path';
import { loadCsv, parseCsv } from '../../src/csvLoader';

test.describe('csvLoader', () => {
  test('turns each line into an object keyed by the header', () => {
    expect(parseCsv('id,name\nP1,Asha\nP2,Ravi')).toEqual([
      { id: 'P1', name: 'Asha' },
      { id: 'P2', name: 'Ravi' },
    ]);
  });

  test('keeps values exactly as written (no trimming)', () => {
    expect(parseCsv('id,name\nP1, Asha ')).toEqual([{ id: 'P1', name: ' Asha ' }]);
  });

  test('handles quoted commas and escaped quotes', () => {
    expect(parseCsv('id,name\nP1,"Mehta, Asha"\nP2,"say ""hi"""')).toEqual([
      { id: 'P1', name: 'Mehta, Asha' },
      { id: 'P2', name: 'say "hi"' },
    ]);
  });

  test('handles Windows line endings, a byte-order mark and blank lines', () => {
    expect(parseCsv('﻿id,name\r\nP1,Asha\r\n\r\n')).toEqual([{ id: 'P1', name: 'Asha' }]);
  });

  test('empty text gives no rows', () => {
    expect(parseCsv('')).toEqual([]);
    expect(parseCsv('id,name\n')).toEqual([]);
  });

  test('a line with the wrong number of values is an error naming the line', () => {
    expect(() => parseCsv('id,name\nP1,Asha\nP2,Ravi,extra')).toThrow(
      'CSV line 3 has 3 values but the header has 2',
    );
  });

  test('loads the sample files', () => {
    const rows = loadCsv(path.join(__dirname, '..', '..', 'data', 'expected.csv'));
    expect(rows).toHaveLength(5);
    expect(rows[0]).toEqual({ policy_id: 'P1001', holder: 'Asha Mehta', premium: '1500.00', status: 'Active' });
  });
});
