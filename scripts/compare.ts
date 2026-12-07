// Runs Part 2 on two CSV files and prints the report.
// Usage: npm run compare                         (uses the sample data)
//        npm run compare -- <expected.csv> <actual.csv> <keyColumn>
import { loadCsv } from '../src/csvLoader';
import { compareRecords } from '../src/compareRecords';
import { formatReport } from '../src/report';

const [expectedPath = 'data/expected.csv', actualPath = 'data/actual.csv', key = 'policy_id'] =
  process.argv.slice(2);

try {
  const result = compareRecords(loadCsv(expectedPath), loadCsv(actualPath), key);
  console.log(formatReport(result));
} catch (error) {
  console.error(`Error: ${(error as Error).message}`);
  process.exitCode = 1;
}
