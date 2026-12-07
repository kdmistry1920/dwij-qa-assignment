import { readFileSync } from 'node:fs';
import type { Row } from './compareRecords';

/** Reads a CSV file whose first line is the header. Returns one object per data line. */
export function loadCsv(filePath: string): Row[] {
  return parseCsv(readFileSync(filePath, 'utf8'));
}

/**
 * Turns CSV text into rows, e.g. "id,name\nP1,Asha" -> [{ id: 'P1', name: 'Asha' }].
 * Supports quoted values ("Mehta, Asha") and escaped quotes (""). Blank lines are skipped.
 * Values are kept exactly as written; trimming and case are handled by compareRecords.
 */
export function parseCsv(text: string): Row[] {
  const lines = text
    .replace(/^﻿/, '') // a byte-order mark that Excel sometimes adds
    .split(/\r?\n/)
    .filter((line) => line.trim() !== '');
  if (lines.length === 0) {
    return [];
  }

  const header = splitCsvLine(lines[0]).map((name) => name.trim());
  return lines.slice(1).map((line, index) => {
    const values = splitCsvLine(line);
    if (values.length !== header.length) {
      // index 0 is the second line of the file (the first line is the header)
      throw new Error(
        `CSV line ${index + 2} has ${values.length} values but the header has ${header.length}`,
      );
    }
    const row: Row = {};
    header.forEach((name, i) => {
      row[name] = values[i];
    });
    return row;
  });
}

/** Splits one CSV line on commas, ignoring commas inside double quotes. */
function splitCsvLine(line: string): string[] {
  const values: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (inQuotes) {
      if (char === '"' && line[i + 1] === '"') {
        current += '"'; // "" inside quotes is one literal quote
        i++;
      } else if (char === '"') {
        inQuotes = false;
      } else {
        current += char;
      }
    } else if (char === '"') {
      inQuotes = true;
    } else if (char === ',') {
      values.push(current);
      current = '';
    } else {
      current += char;
    }
  }
  values.push(current);
  return values;
}
