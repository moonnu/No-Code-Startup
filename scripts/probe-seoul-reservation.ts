import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });
import { saveSample, maskSensitive } from './utils';

async function probeSeoulReservation() {
  const key = process.env.SEOUL_OPEN_API_KEY_RESERVATION?.trim();
  if (!key) {
    console.error('Error: SEOUL_OPEN_API_KEY_RESERVATION is not set in .env.local');
    process.exit(1);
  }

  const url = `http://openapi.seoul.go.kr:8088/${key}/json/ListPublicReservationCulture/1/3/`;
  console.log(`[Seoul Reservation] Requesting: ${maskSensitive(url, [key])}`);

  try {
    const res = await fetch(url);
    if (!res.ok) {
      throw new Error(`HTTP Error: ${res.status} ${res.statusText}`);
    }
    const data = await res.json();

    if (data.RESULT && data.RESULT.CODE !== 'INFO-000') {
      console.error('[Seoul Reservation] API Result Error:', data.RESULT);
      process.exit(1);
    }

    const reservations = data.ListPublicReservationCulture?.row || [];
    console.log(`[Seoul Reservation] Successfully fetched ${reservations.length} items`);
    if (reservations.length > 0) {
      console.log('Sample service name:', reservations[0].SVCNM);
      console.log('Sample payatnm:', reservations[0].PAYATNM);
      console.log('Sample coordinates: X =', reservations[0].X, ', Y =', reservations[0].Y);
      console.log('Sample svcurl:', reservations[0].SVCURL);
    }

    saveSample('seoul_reservation.json', data, [key]);
    return { success: true, count: reservations.length, sample: reservations.slice(0, 3) };
  } catch (err: any) {
    console.error('[Seoul Reservation] Error:', err.message);
    process.exit(1);
  }
}

probeSeoulReservation();
