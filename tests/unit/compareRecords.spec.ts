import { test, expect } from '@playwright/test';
import path from 'node:path';
import { compareRecords, valuesEqual, type Row } from '../../src/compareRecords';
import { loadCsv } from '../../src/csvLoader';

const dataDir = path.join(__dirname, '..', '..', 'data');

test.describe('compareRecords: sample data from the assignment', () => {
  test('finds exactly the differences listed in the README', () => {
    const expected = loadCsv(path.join(dataDir, 'expected.csv'));
    const actual = loadCsv(path.join(dataDir, 'actual.csv'));

    const result = compareRecords(expected, actual, 'policy_id');

    expect(result).toEqual({
      missing: ['P1004'],
      unexpected: ['P1006'],
      mismatched: [
        { key: 'P1003', differences: [{ field: 'premium', expected: '980.00', actual: '890.00' }] },
        { key: 'P1005', differences: [{ field: 'status', expected: 'Active', actual: 'Cancelled' }] },
      ],
    });
  });
});

test.describe('compareRecords: rules', () => {
  const rowA: Row = { id: 'A', name: 'Asha', amount: '10.00' };
  const rowB: Row = { id: 'B', name: 'Ravi', amount: '20.00' };
  const rowC: Row = { id: 'C', name: 'Neha', amount: '30.00' };

  test('row order does not matter', () => {
    const inOrder = compareRecords([rowA, rowB, rowC], [rowA, rowB], 'id');
    const shuffled = compareRecords([rowC, rowA, rowB], [rowB, rowA], 'id');
    expect(shuffled).toEqual(inOrder);
    expect(shuffled.missing).toEqual(['C']);
  });

  test('identical lists give no differences', () => {
    expect(compareRecords([rowA, rowB], [rowA, rowB], 'id')).toEqual({
      missing: [],
      unexpected: [],
      mismatched: [],
    });
  });

  test('numbers are compared as numbers', () => {
    const expected = [{ id: 'A', x: '1500', y: '2200.50', z: '-12.5' }];
    const actual = [{ id: 'A', x: '1500.00', y: '2200.5', z: '-12.50' }];
    expect(compareRecords(expected, actual, 'id').mismatched).toEqual([]);
  });

  test('a real number difference is reported with both values', () => {
    const result = compareRecords([{ id: 'A', amount: '980.00' }], [{ id: 'A', amount: '890.00' }], 'id');
    expect(result.mismatched).toEqual([
      { key: 'A', differences: [{ field: 'amount', expected: '980.00', actual: '890.00' }] },
    ]);
  });

  test('text ignores leading/trailing spaces and letter case', () => {
    const result = compareRecords(
      [{ id: 'A', name: '  Asha Mehta ', status: 'ACTIVE' }],
      [{ id: 'A', name: 'asha mehta', status: 'active' }],
      'id',
    );
    expect(result.mismatched).toEqual([]);
  });

  test('keys are matched after trimming spaces', () => {
    const result = compareRecords([{ id: ' A ', name: 'Asha' }], [{ id: 'A', name: 'Asha' }], 'id');
    expect(result).toEqual({ missing: [], unexpected: [], mismatched: [] });
  });

  test('a field present on only one side is a difference', () => {
    const result = compareRecords([{ id: 'A', name: 'Asha', city: 'Pune' }], [{ id: 'A', name: 'Asha' }], 'id');
    expect(result.mismatched).toEqual([
      { key: 'A', differences: [{ field: 'city', expected: 'Pune', actual: undefined }] },
    ]);
  });

  test('empty inputs', () => {
    expect(compareRecords([], [], 'id')).toEqual({ missing: [], unexpected: [], mismatched: [] });
    expect(compareRecords([rowA, rowB], [], 'id').missing).toEqual(['A', 'B']);
    expect(compareRecords([], [rowA, rowB], 'id').unexpected).toEqual(['A', 'B']);
  });
});

test.describe('compareRecords: errors', () => {
  test('a duplicate key in expected names the key', () => {
    const rows = [{ id: 'P1001' }, { id: 'P1001' }];
    expect(() => compareRecords(rows, [], 'id')).toThrow('Duplicate key "P1001" in expected');
  });

  test('a duplicate key in actual names the key', () => {
    const rows = [{ id: 'P1001' }, { id: 'P1002' }, { id: ' P1001 ' }];
    expect(() => compareRecords([], rows, 'id')).toThrow('Duplicate key "P1001" in actual');
  });

  test('a row without the key column is an error', () => {
    const rows: Row[] = [{ id: 'A' }, { name: 'no id here' }];
    expect(() => compareRecords(rows, [], 'id')).toThrow('Row 2 in expected has no value for key column "id"');
  });

  test('a row with an empty key is an error', () => {
    expect(() => compareRecords([], [{ id: '  ' }], 'id')).toThrow(
      'Row 1 in actual has no value for key column "id"',
    );
  });
});

// The value rules as a table: [expected, actual, should they count as equal?]
const valueCases: Array<[string | number | undefined, string | number | undefined, boolean]> = [
  ['1500', '1500.00', true],
  ['2200.50', '2200.5', true],
  [1500, '1500.00', true], // a real number and a numeric string
  ['980.00', '890.00', false],
  ['Active', 'active', true],
  [' Ravi Kumar ', 'ravi kumar', true],
  ['Asha  Mehta', 'Asha Mehta', false], // only leading/trailing spaces are ignored
  ['', '0', false], // empty is not the number 0
  ['NaN', 'NaN', true], // not a number, so compared as text
  ['1e3', '1000', false], // only plain decimals count as numbers
  ['1,500', '1500', false], // thousands separators are not numbers
  [undefined, '', false], // missing field vs empty value
  [undefined, undefined, true],
];

for (const [expected, actual, equal] of valueCases) {
  test(`valuesEqual(${JSON.stringify(expected)}, ${JSON.stringify(actual)}) is ${equal}`, () => {
    expect(valuesEqual(expected, actual)).toBe(equal);
  });
}
