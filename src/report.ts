import type { ComparisonResult } from './compareRecords';

/** Turns a comparison result into readable text. Kept separate so compareRecords never prints. */
export function formatReport(result: ComparisonResult): string {
  const { missing, unexpected, mismatched } = result;
  if (missing.length === 0 && unexpected.length === 0 && mismatched.length === 0) {
    return 'No differences found.';
  }

  const lines: string[] = [];
  lines.push(`Missing (in expected, not in actual): ${listOrNone(missing)}`);
  lines.push(`Unexpected (in actual, not in expected): ${listOrNone(unexpected)}`);
  lines.push(`Mismatched: ${mismatched.length === 0 ? 'none' : ''}`.trimEnd());
  for (const { key, differences } of mismatched) {
    for (const { field, expected, actual } of differences) {
      lines.push(`  ${key}  ${field}: expected ${show(expected)}, actual ${show(actual)}`);
    }
  }
  return lines.join('\n');
}

function listOrNone(keys: string[]): string {
  return keys.length === 0 ? 'none' : keys.join(', ');
}

/** Quotes a value so spaces are visible; shows a field that does not exist as (no field). */
function show(value: string | number | undefined): string {
  return value === undefined ? '(no field)' : `"${value}"`;
}
