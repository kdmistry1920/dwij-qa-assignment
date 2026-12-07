/** One record: column name -> value. Values from a CSV are strings; numbers are accepted too. */
export type Row = Record<string, string | number>;

/** One field that differs. undefined means the field does not exist in that row. */
export type FieldDifference = {
  field: string;
  expected: string | number | undefined;
  actual: string | number | undefined;
};

export type Mismatch = {
  key: string;
  differences: FieldDifference[];
};

export type ComparisonResult = {
  missing: string[]; // keys in expected but not in actual
  unexpected: string[]; // keys in actual but not in expected
  mismatched: Mismatch[]; // keys in both, with the fields that differ
};

/**
 * Compares two lists of records matched by the `key` column. (The PDF calls it compare_records.)
 * Row order does not matter. Returns data only; use formatReport() to turn it into text.
 * Throws if a row has no key value, or if a key appears twice in the same list.
 */
export function compareRecords(expected: Row[], actual: Row[], key: string): ComparisonResult {
  const expectedByKey = indexByKey(expected, key, 'expected');
  const actualByKey = indexByKey(actual, key, 'actual');

  const missing = [...expectedByKey.keys()].filter((k) => !actualByKey.has(k));
  const unexpected = [...actualByKey.keys()].filter((k) => !expectedByKey.has(k));

  const mismatched: Mismatch[] = [];
  for (const [k, expectedRow] of expectedByKey) {
    const actualRow = actualByKey.get(k);
    if (actualRow === undefined) {
      continue; // already reported as missing
    }
    const differences = compareRows(expectedRow, actualRow, key);
    if (differences.length > 0) {
      mismatched.push({ key: k, differences });
    }
  }

  // Sorted so the result is the same whatever order the rows came in.
  return {
    missing: missing.sort(),
    unexpected: unexpected.sort(),
    mismatched: mismatched.sort((a, b) => a.key.localeCompare(b.key)),
  };
}

/** Builds a map key -> row, so each lookup is direct, like a Java HashMap. */
function indexByKey(rows: Row[], key: string, listName: string): Map<string, Row> {
  const byKey = new Map<string, Row>();
  rows.forEach((row, index) => {
    const rawKey = row[key];
    if (rawKey === undefined || String(rawKey).trim() === '') {
      throw new Error(`Row ${index + 1} in ${listName} has no value for key column "${key}"`);
    }
    const k = String(rawKey).trim();
    if (byKey.has(k)) {
      throw new Error(`Duplicate key "${k}" in ${listName}`);
    }
    byKey.set(k, row);
  });
  return byKey;
}

/** Every field (except the key) whose values are not equal. Fields from both rows are checked. */
function compareRows(expectedRow: Row, actualRow: Row, key: string): FieldDifference[] {
  const fields = new Set([...Object.keys(expectedRow), ...Object.keys(actualRow)]);
  fields.delete(key);

  const differences: FieldDifference[] = [];
  for (const field of fields) {
    const expectedValue = expectedRow[field];
    const actualValue = actualRow[field];
    if (!valuesEqual(expectedValue, actualValue)) {
      differences.push({ field, expected: expectedValue, actual: actualValue });
    }
  }
  return differences;
}

/**
 * The comparison rules:
 * - a field present on only one side is a difference;
 * - if both values are plain numbers, compare them as numbers (1500 == 1500.00);
 * - otherwise compare as text, ignoring leading/trailing spaces and letter case.
 */
export function valuesEqual(
  expected: string | number | undefined,
  actual: string | number | undefined,
): boolean {
  if (expected === undefined || actual === undefined) {
    return expected === actual;
  }
  const a = String(expected).trim();
  const b = String(actual).trim();
  if (isPlainNumber(a) && isPlainNumber(b)) {
    return Number(a) === Number(b);
  }
  return a.toLowerCase() === b.toLowerCase();
}

/**
 * True for plain decimal numbers such as 1500, -12.5, 2200.50 or .5.
 * Deliberately false for "", "NaN", "Infinity", "1e3", "0x10" and "1,500", which
 * JavaScript's Number() would otherwise treat as numbers (or as 0, for "").
 */
function isPlainNumber(text: string): boolean {
  return /^[+-]?(\d+(\.\d*)?|\.\d+)$/.test(text);
}
