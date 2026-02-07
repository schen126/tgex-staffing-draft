import { google } from 'googleapis';

export class SheetsService {
  constructor() {
    this.spreadsheetId = process.env.GOOGLE_SPREADSHEET_ID;
    this.sheets = null;
    this.initialized = false;
  }

  async init() {
    if (this.initialized) return;

    const auth = new google.auth.GoogleAuth({
      credentials: {
        client_email: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
        private_key: process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
      },
      scopes: ['https://www.googleapis.com/auth/spreadsheets'],
    });

    this.sheets = google.sheets({ version: 'v4', auth });
    this.initialized = true;
    
    // Ensure required sheets exist
    await this.ensureRequiredSheets();
  }

  async ensureRequiredSheets() {
    try {
      const spreadsheet = await this.sheets.spreadsheets.get({
        spreadsheetId: this.spreadsheetId,
      });

      const existingSheets = spreadsheet.data.sheets.map(s => s.properties.title);
      const requiredSheets = ['Officers', 'Stations', 'CheckIns'];
      const sheetsToCreate = requiredSheets.filter(s => !existingSheets.includes(s));

      if (sheetsToCreate.length > 0) {
        await this.sheets.spreadsheets.batchUpdate({
          spreadsheetId: this.spreadsheetId,
          requestBody: {
            requests: sheetsToCreate.map(title => ({
              addSheet: { properties: { title } }
            }))
          }
        });

        // Add headers to new sheets
        for (const sheetName of sheetsToCreate) {
          await this.addSheetHeaders(sheetName);
        }
      }
    } catch (error) {
      console.error('Error ensuring required sheets:', error.message);
    }
  }

  async addSheetHeaders(sheetName) {
    const headers = {
      Officers: ['ID', 'Name', 'Email', 'NFC Tag ID', 'Created At'],
      Stations: ['ID', 'Name', 'Location', 'NFC Tag ID', 'Created At'],
      CheckIns: ['ID', 'Officer ID', 'Officer Name', 'Station ID', 'Station Name', 'Timestamp', 'Shift Hour', 'NFC Tag ID']
    };

    if (headers[sheetName]) {
      await this.sheets.spreadsheets.values.update({
        spreadsheetId: this.spreadsheetId,
        range: `${sheetName}!A1`,
        valueInputOption: 'RAW',
        requestBody: { values: [headers[sheetName]] }
      });
    }
  }

  async getSheetData(sheetName, range = 'A:Z') {
    await this.init();
    
    try {
      const response = await this.sheets.spreadsheets.values.get({
        spreadsheetId: this.spreadsheetId,
        range: `${sheetName}!${range}`,
      });

      return response.data.values || [];
    } catch (error) {
      console.error(`Error reading ${sheetName}:`, error.message);
      return [];
    }
  }

  async appendRow(sheetName, values) {
    await this.init();

    try {
      const response = await this.sheets.spreadsheets.values.append({
        spreadsheetId: this.spreadsheetId,
        range: `${sheetName}!A:A`,
        valueInputOption: 'RAW',
        insertDataOption: 'INSERT_ROWS',
        requestBody: { values: [values] }
      });

      return response.data;
    } catch (error) {
      console.error(`Error appending to ${sheetName}:`, error.message);
      throw error;
    }
  }

  async updateCell(sheetName, row, col, value) {
    await this.init();

    const colLetter = String.fromCharCode(65 + col);
    const range = `${sheetName}!${colLetter}${row}`;

    try {
      await this.sheets.spreadsheets.values.update({
        spreadsheetId: this.spreadsheetId,
        range,
        valueInputOption: 'RAW',
        requestBody: { values: [[value]] }
      });
    } catch (error) {
      console.error(`Error updating cell:`, error.message);
      throw error;
    }
  }

  async findRowByValue(sheetName, column, value) {
    const data = await this.getSheetData(sheetName);
    const colIndex = column.charCodeAt(0) - 65;
    
    for (let i = 1; i < data.length; i++) {
      if (data[i][colIndex] === value) {
        return { row: i + 1, data: data[i] };
      }
    }
    
    return null;
  }

  // Update the main staffing sheet when someone checks in
  async updateStaffingSheet(stationName, shiftHour, officerName) {
    await this.init();

    try {
      // Read the main staffing sheet (Sheet1)
      const data = await this.getSheetData('Sheet1');
      
      if (!data || data.length === 0) return null;

      // Find the column for the station
      const headerRow = data[1]; // Row 2 has station names
      let stationCol = -1;
      
      for (let i = 0; i < headerRow.length; i++) {
        if (headerRow[i] && headerRow[i].toLowerCase().includes(stationName.toLowerCase())) {
          stationCol = i;
          break;
        }
      }

      if (stationCol === -1) {
        console.log(`Station "${stationName}" not found in staffing sheet`);
        return null;
      }

      // Find the row for the shift hour
      const hourStr = shiftHour.includes(':') ? shiftHour : `${shiftHour}:00`;
      let shiftRow = -1;
      
      for (let i = 2; i < data.length; i++) {
        const cellValue = data[i][0];
        if (cellValue && cellValue.includes(hourStr.split(':')[0] + ':')) {
          shiftRow = i + 1; // +1 for 1-indexed
          break;
        }
      }

      if (shiftRow === -1) {
        console.log(`Shift hour "${shiftHour}" not found in staffing sheet`);
        return null;
      }

      // Update the cell with check-in marker
      const colLetter = this.getColumnLetter(stationCol);
      const currentValue = data[shiftRow - 1]?.[stationCol] || '';
      const newValue = currentValue ? `${currentValue} ✓${officerName}` : `✓${officerName}`;

      await this.sheets.spreadsheets.values.update({
        spreadsheetId: this.spreadsheetId,
        range: `Sheet1!${colLetter}${shiftRow}`,
        valueInputOption: 'RAW',
        requestBody: { values: [[newValue]] }
      });

      return { row: shiftRow, col: stationCol, value: newValue };
    } catch (error) {
      console.error('Error updating staffing sheet:', error.message);
      return null;
    }
  }

  getColumnLetter(colIndex) {
    let letter = '';
    while (colIndex >= 0) {
      letter = String.fromCharCode(65 + (colIndex % 26)) + letter;
      colIndex = Math.floor(colIndex / 26) - 1;
    }
    return letter;
  }
}
