import * as XLSX from 'xlsx';
import * as path from 'path';

export function getCredentials(): { username: string; password: string; timeoutMin: number } {
  const workbook = XLSX.readFile(path.join(process.cwd(), 'credentials.xlsx'));
  const sheetName = workbook.SheetNames[0];
  const worksheet = workbook.Sheets[sheetName];

  const data = XLSX.utils.sheet_to_json<{ Username: string; Password: string; Timeout: number }>(worksheet);

  if (data.length === 0) throw new Error('No credentials found in Excel');

  const { Username, Password, Timeout } = data[0];
  return {
    username: Username,
    password: Password,
    timeoutMin: Timeout || 30, // default to 30 mins if empty
  };
}
