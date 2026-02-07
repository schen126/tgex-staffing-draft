# TGEX Staffing Check-In System

An NFC-based check-in system for event staffing that automatically updates Google Sheets when officers check in at their stations.

## Features

- 📱 **NFC Badge Check-In** - Officers tap their NFC badge at station devices
- 📝 **Manual Check-In Fallback** - Select from dropdown if NFC isn't available
- 📊 **Google Sheets Integration** - Automatic updates to your staffing spreadsheet
- 🖥️ **Admin Dashboard** - Manage officers, stations, and view all check-ins
- 📍 **Station-Specific Pages** - Each station gets its own check-in URL
- ⚡ **Real-Time Updates** - Instant feedback on successful check-ins

## Quick Start

### 1. Install Dependencies

```bash
npm install
```

### 2. Set Up Google Sheets API

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select an existing one
3. Enable the **Google Sheets API**:
   - Go to APIs & Services → Library
   - Search for "Google Sheets API" and enable it
4. Create a Service Account:
   - Go to APIs & Services → Credentials
   - Click "Create Credentials" → "Service Account"
   - Give it a name (e.g., "tgex-checkin")
   - Click "Create and Continue" → "Done"
5. Generate a Key:
   - Click on the service account you just created
   - Go to the "Keys" tab
   - Click "Add Key" → "Create new key" → JSON
   - Save the downloaded file
6. Share Your Spreadsheet:
   - Open your Google Sheet
   - Click "Share"
   - Add the service account email (found in the JSON file as `client_email`)
   - Give it "Editor" access

### 3. Configure Environment

Create a `.env` file based on `.env.example`:

```bash
cp .env.example .env
```

Edit `.env` with your credentials:

```env
# Your spreadsheet ID (from the URL)
GOOGLE_SPREADSHEET_ID=17cX0cL5V1dpInmrwwLaYQOLXP64B9DYHv2YvXniGxoA

# From your service account JSON file
GOOGLE_SERVICE_ACCOUNT_EMAIL=your-service@your-project.iam.gserviceaccount.com
GOOGLE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"

# Server settings
PORT=3000
```

**Note:** The private key should be on one line with `\n` for newlines.

### 4. Start the Server

```bash
# Development (with auto-reload)
npm run dev

# Production
npm start
```

The server will start at `http://localhost:3000`

## Usage Guide

### Setting Up Stations

1. Go to the **Admin Dashboard** (`/admin`)
2. Click the "Stations" tab
3. Add each station with:
   - **Name**: Match the column headers in your spreadsheet (e.g., "Main Check-In Booth")
   - **Location**: The area (e.g., "West Ballroom")
4. Each station gets a unique check-in URL: `/station/{stationId}`

### Registering Officers

1. Go to **Admin Dashboard** → "Officers" tab
2. Add all officers who will be working
3. Officers can be linked to NFC badges later

### NFC Badge Setup

**Hardware Options:**
- NFC stickers/cards for each officer
- Android phones/tablets at each station (Chrome browser)
- iOS devices work for manual check-in only (Web NFC not supported)

**Linking Badges:**
1. Go to **Admin Dashboard** → "NFC Setup" tab
2. Select an officer from the dropdown
3. Tap the NFC badge on the device
4. The badge is now linked to that officer

### Check-In Process

**For Officers:**
1. Go to your assigned station
2. Tap your NFC badge on the station device
3. See confirmation of successful check-in

**For Station Devices:**
1. Open Chrome on an Android phone/tablet
2. Navigate to the station's check-in URL
3. Leave the page open for officers to scan

## Deployment Options

### Option 1: Render.com (Free)

1. Push code to GitHub
2. Create a new Web Service on [Render](https://render.com)
3. Connect your GitHub repo
4. Add environment variables
5. Deploy!

### Option 2: Railway.app

1. Push code to GitHub
2. Create a new project on [Railway](https://railway.app)
3. Connect your repo
4. Add environment variables
5. Deploy!

### Option 3: Vercel (with modifications)

The current setup uses Express, which isn't ideal for Vercel. You'd need to convert the API routes to Vercel serverless functions.

### Option 4: Local Network

For events without internet:
1. Run the server on a laptop connected to the event's local network
2. Station devices connect to `http://{laptop-ip}:3000/station/{stationId}`

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/health` | Health check |
| GET | `/api/officers` | List all officers |
| POST | `/api/officers` | Register new officer |
| GET | `/api/stations` | List all stations |
| POST | `/api/stations` | Register new station |
| POST | `/api/checkin` | Record a check-in |
| GET | `/api/checkins` | Get check-in history |
| GET | `/api/nfc/:tagId` | Lookup officer by NFC |
| POST | `/api/officers/:id/nfc` | Link NFC to officer |

## Spreadsheet Structure

The system creates three sheets in your spreadsheet:

1. **Officers** - Registered officers and their NFC tags
2. **Stations** - Event stations
3. **CheckIns** - All check-in records

It also updates your main staffing sheet (Sheet1) by adding a ✓ mark when officers check in.

## Troubleshooting

### NFC Not Working

- Ensure you're using Chrome on Android
- Check that NFC is enabled on the device
- Make sure the site is served over HTTPS (or localhost)
- Try refreshing the page

### Google Sheets Not Updating

- Verify the service account email has Editor access to the sheet
- Check that the spreadsheet ID is correct
- Look at server logs for API errors

### Officers Can't Check In

- Ensure the officer is registered in the system
- Verify the station ID in the URL is correct
- Try manual check-in as a fallback

## Tech Stack

- **Backend**: Node.js, Express
- **Frontend**: Vanilla HTML/CSS/JS
- **Database**: Google Sheets
- **NFC**: Web NFC API (Chrome on Android)

## License

MIT - Feel free to use and modify for your events!
