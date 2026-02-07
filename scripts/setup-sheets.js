/**
 * Setup script to initialize the Google Sheets structure
 * Run with: npm run setup
 */

import { config } from 'dotenv';
import { google } from 'googleapis';

config();

async function setupSheets() {
  console.log('🔧 Setting up Google Sheets...\n');

  const auth = new google.auth.GoogleAuth({
    credentials: {
      client_email: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
      private_key: process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
    },
    scopes: ['https://www.googleapis.com/auth/spreadsheets'],
  });

  const sheets = google.sheets({ version: 'v4', auth });
  const spreadsheetId = process.env.GOOGLE_SPREADSHEET_ID;

  try {
    // Get existing sheets
    const spreadsheet = await sheets.spreadsheets.get({ spreadsheetId });
    const existingSheets = spreadsheet.data.sheets.map(s => s.properties.title);
    
    console.log('📋 Existing sheets:', existingSheets.join(', '));

    // Create required sheets if they don't exist
    const requiredSheets = ['Officers', 'Stations', 'CheckIns'];
    const sheetsToCreate = requiredSheets.filter(s => !existingSheets.includes(s));

    if (sheetsToCreate.length > 0) {
      console.log('📝 Creating sheets:', sheetsToCreate.join(', '));
      
      await sheets.spreadsheets.batchUpdate({
        spreadsheetId,
        requestBody: {
          requests: sheetsToCreate.map(title => ({
            addSheet: { properties: { title } }
          }))
        }
      });
    }

    // Add headers to each sheet
    const headers = {
      Officers: ['ID', 'Name', 'Email', 'NFC Tag ID', 'Created At'],
      Stations: ['ID', 'Name', 'Location', 'NFC Tag ID', 'Created At'],
      CheckIns: ['ID', 'Officer ID', 'Officer Name', 'Station ID', 'Station Name', 'Timestamp', 'Shift Hour', 'NFC Tag ID']
    };

    for (const [sheetName, headerRow] of Object.entries(headers)) {
      console.log(`📌 Setting up headers for ${sheetName}...`);
      
      await sheets.spreadsheets.values.update({
        spreadsheetId,
        range: `${sheetName}!A1`,
        valueInputOption: 'RAW',
        requestBody: { values: [headerRow] }
      });
    }

    console.log('\n✅ Google Sheets setup complete!');
    console.log('\nNext steps:');
    console.log('1. Run: npm run dev');
    console.log('2. Go to: http://localhost:3000/admin');
    console.log('3. Add your stations and officers');
    
  } catch (error) {
    console.error('❌ Setup failed:', error.message);
    
    if (error.message.includes('permission')) {
      console.log('\n💡 Make sure to share the spreadsheet with:', process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL);
    }
    
    process.exit(1);
  }
}

setupSheets();
