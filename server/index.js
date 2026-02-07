import express from 'express';
import cors from 'cors';
import { config } from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { SheetsService } from './sheets.js';
import { CheckInService } from './checkin.js';

config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(join(__dirname, '../public')));

// Initialize services
const sheetsService = new SheetsService();
const checkInService = new CheckInService(sheetsService);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Get all stations
app.get('/api/stations', async (req, res) => {
  try {
    const stations = await checkInService.getStations();
    res.json(stations);
  } catch (error) {
    console.error('Error fetching stations:', error);
    res.status(500).json({ error: 'Failed to fetch stations' });
  }
});

// Get all officers
app.get('/api/officers', async (req, res) => {
  try {
    const officers = await checkInService.getOfficers();
    res.json(officers);
  } catch (error) {
    console.error('Error fetching officers:', error);
    res.status(500).json({ error: 'Failed to fetch officers' });
  }
});

// NFC Check-in endpoint
app.post('/api/checkin', async (req, res) => {
  try {
    const { officerId, stationId, nfcTagId, timestamp } = req.body;
    
    if (!officerId || !stationId) {
      return res.status(400).json({ error: 'Officer ID and Station ID are required' });
    }

    const result = await checkInService.recordCheckIn({
      officerId,
      stationId,
      nfcTagId: nfcTagId || null,
      timestamp: timestamp || new Date().toISOString()
    });

    res.json(result);
  } catch (error) {
    console.error('Check-in error:', error);
    res.status(500).json({ error: 'Failed to record check-in' });
  }
});

// Get check-in history
app.get('/api/checkins', async (req, res) => {
  try {
    const { stationId, officerId, date } = req.query;
    const checkIns = await checkInService.getCheckIns({ stationId, officerId, date });
    res.json(checkIns);
  } catch (error) {
    console.error('Error fetching check-ins:', error);
    res.status(500).json({ error: 'Failed to fetch check-ins' });
  }
});

// Get current shift status for a station
app.get('/api/stations/:stationId/status', async (req, res) => {
  try {
    const { stationId } = req.params;
    const status = await checkInService.getStationStatus(stationId);
    res.json(status);
  } catch (error) {
    console.error('Error fetching station status:', error);
    res.status(500).json({ error: 'Failed to fetch station status' });
  }
});

// Register a new officer
app.post('/api/officers', async (req, res) => {
  try {
    const { name, email, nfcTagId } = req.body;
    
    if (!name) {
      return res.status(400).json({ error: 'Officer name is required' });
    }

    const officer = await checkInService.registerOfficer({ name, email, nfcTagId });
    res.json(officer);
  } catch (error) {
    console.error('Error registering officer:', error);
    res.status(500).json({ error: 'Failed to register officer' });
  }
});

// Link NFC tag to officer
app.post('/api/officers/:officerId/nfc', async (req, res) => {
  try {
    const { officerId } = req.params;
    const { nfcTagId } = req.body;
    
    if (!nfcTagId) {
      return res.status(400).json({ error: 'NFC Tag ID is required' });
    }

    const result = await checkInService.linkNfcToOfficer(officerId, nfcTagId);
    res.json(result);
  } catch (error) {
    console.error('Error linking NFC:', error);
    res.status(500).json({ error: 'Failed to link NFC tag' });
  }
});

// Lookup officer by NFC tag
app.get('/api/nfc/:nfcTagId', async (req, res) => {
  try {
    const { nfcTagId } = req.params;
    const officer = await checkInService.getOfficerByNfc(nfcTagId);
    
    if (!officer) {
      return res.status(404).json({ error: 'No officer found with this NFC tag' });
    }
    
    res.json(officer);
  } catch (error) {
    console.error('Error looking up NFC:', error);
    res.status(500).json({ error: 'Failed to lookup NFC tag' });
  }
});

// Register a new station
app.post('/api/stations', async (req, res) => {
  try {
    const { name, location, nfcTagId } = req.body;
    
    if (!name) {
      return res.status(400).json({ error: 'Station name is required' });
    }

    const station = await checkInService.registerStation({ name, location, nfcTagId });
    res.json(station);
  } catch (error) {
    console.error('Error registering station:', error);
    res.status(500).json({ error: 'Failed to register station' });
  }
});

// Serve the main app
app.get('/', (req, res) => {
  res.sendFile(join(__dirname, '../public/index.html'));
});

// Serve the admin dashboard
app.get('/admin', (req, res) => {
  res.sendFile(join(__dirname, '../public/admin.html'));
});

// Serve the station check-in page
app.get('/station/:stationId', (req, res) => {
  res.sendFile(join(__dirname, '../public/station.html'));
});

app.listen(PORT, () => {
  console.log(`🚀 TGEX Staffing Check-in Server running on port ${PORT}`);
  console.log(`📱 Station check-in: http://localhost:${PORT}/station/{stationId}`);
  console.log(`🔧 Admin dashboard: http://localhost:${PORT}/admin`);
});
