import { v4 as uuidv4 } from 'uuid';

export class CheckInService {
  constructor(sheetsService) {
    this.sheets = sheetsService;
  }

  async getStations() {
    const data = await this.sheets.getSheetData('Stations');
    if (data.length <= 1) return [];

    return data.slice(1).map(row => ({
      id: row[0],
      name: row[1],
      location: row[2],
      nfcTagId: row[3],
      createdAt: row[4]
    }));
  }

  async getOfficers() {
    const data = await this.sheets.getSheetData('Officers');
    if (data.length <= 1) return [];

    return data.slice(1).map(row => ({
      id: row[0],
      name: row[1],
      email: row[2],
      nfcTagId: row[3],
      createdAt: row[4]
    }));
  }

  async registerOfficer({ name, email, nfcTagId }) {
    const id = uuidv4();
    const createdAt = new Date().toISOString();

    await this.sheets.appendRow('Officers', [id, name, email || '', nfcTagId || '', createdAt]);

    return { id, name, email, nfcTagId, createdAt };
  }

  async registerStation({ name, location, nfcTagId }) {
    const id = uuidv4();
    const createdAt = new Date().toISOString();

    await this.sheets.appendRow('Stations', [id, name, location || '', nfcTagId || '', createdAt]);

    return { id, name, location, nfcTagId, createdAt };
  }

  async linkNfcToOfficer(officerId, nfcTagId) {
    const result = await this.sheets.findRowByValue('Officers', 'A', officerId);
    
    if (!result) {
      throw new Error('Officer not found');
    }

    await this.sheets.updateCell('Officers', result.row, 3, nfcTagId);
    
    return { officerId, nfcTagId, updated: true };
  }

  async getOfficerByNfc(nfcTagId) {
    const result = await this.sheets.findRowByValue('Officers', 'D', nfcTagId);
    
    if (!result) return null;

    return {
      id: result.data[0],
      name: result.data[1],
      email: result.data[2],
      nfcTagId: result.data[3]
    };
  }

  async getStationByNfc(nfcTagId) {
    const result = await this.sheets.findRowByValue('Stations', 'D', nfcTagId);
    
    if (!result) return null;

    return {
      id: result.data[0],
      name: result.data[1],
      location: result.data[2],
      nfcTagId: result.data[3]
    };
  }

  async recordCheckIn({ officerId, stationId, nfcTagId, timestamp }) {
    const id = uuidv4();
    const checkInTime = new Date(timestamp);
    const shiftHour = `${checkInTime.getHours()}:00`;

    // Get officer and station names
    const officers = await this.getOfficers();
    const stations = await this.getStations();

    const officer = officers.find(o => o.id === officerId);
    const station = stations.find(s => s.id === stationId);

    if (!officer) {
      throw new Error('Officer not found');
    }
    if (!station) {
      throw new Error('Station not found');
    }

    // Record in CheckIns sheet
    await this.sheets.appendRow('CheckIns', [
      id,
      officerId,
      officer.name,
      stationId,
      station.name,
      timestamp,
      shiftHour,
      nfcTagId || ''
    ]);

    // Also update the main staffing sheet
    await this.sheets.updateStaffingSheet(station.name, shiftHour, officer.name);

    return {
      id,
      officerId,
      officerName: officer.name,
      stationId,
      stationName: station.name,
      timestamp,
      shiftHour,
      success: true
    };
  }

  async getCheckIns({ stationId, officerId, date }) {
    const data = await this.sheets.getSheetData('CheckIns');
    if (data.length <= 1) return [];

    let checkIns = data.slice(1).map(row => ({
      id: row[0],
      officerId: row[1],
      officerName: row[2],
      stationId: row[3],
      stationName: row[4],
      timestamp: row[5],
      shiftHour: row[6],
      nfcTagId: row[7]
    }));

    // Filter by criteria
    if (stationId) {
      checkIns = checkIns.filter(c => c.stationId === stationId);
    }
    if (officerId) {
      checkIns = checkIns.filter(c => c.officerId === officerId);
    }
    if (date) {
      checkIns = checkIns.filter(c => c.timestamp.startsWith(date));
    }

    return checkIns.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
  }

  async getStationStatus(stationId) {
    const stations = await this.getStations();
    const station = stations.find(s => s.id === stationId);

    if (!station) {
      throw new Error('Station not found');
    }

    const today = new Date().toISOString().split('T')[0];
    const checkIns = await this.getCheckIns({ stationId, date: today });

    const currentHour = new Date().getHours();
    const currentShift = `${currentHour}:00`;

    const currentShiftCheckIns = checkIns.filter(c => c.shiftHour === currentShift);

    return {
      station,
      today: today,
      currentShift,
      totalCheckInsToday: checkIns.length,
      currentShiftCheckIns: currentShiftCheckIns,
      recentCheckIns: checkIns.slice(0, 5)
    };
  }
}
