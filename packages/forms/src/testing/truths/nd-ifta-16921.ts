import type { Truth } from '../oracle';

/**
 * A made-up filled-in Individual Vehicle Distance and Fuel Report (North Dakota SFN 16921).
 * Three trips, Bismarck → Billings → Casper → Bismarck: 1,418 miles by the odometer
 * (413,798 − 412,380) and by the trip lines and the per-jurisdiction totals.
 * Planted problem: the driver transposed two digits in TOTAL TRIP MILES, writing 1,481
 * instead of 1,418, so it no longer equals the total odometer miles (tripMiles).
 */
export const TRUTH: Truth = {
  fields: {
    unitNo: 'T-14',
    carrierName: 'J. Doe Trucking',
    monthYear: '10/26',
    endOdometer: '413,798',
    totalOdometerMiles: '1,418',
    beginOdometer: '412,380',
    totalTripMiles: '1,481',
    totalFuelVolume: '402.1',
    driverName: 'J. Doe',
    driverSignature: 'J Doe',
  },
  tables: {
    trips: [
      { date: '10/05/26', tripDetail: 'A: Bismarck, ND', jurisdiction: 'ND', odometer: '412,380', fuelStop: 'Bismarck, ND, Acme Fuel #12', fuelVolume: '112.6' },
      { tripDetail: 'B: I-94 W, ND/MT line', jurisdiction: 'ND', odometer: '412,611', miles: '231' },
      { tripDetail: 'C: Billings, MT', jurisdiction: 'MT', odometer: '412,935', miles: '324', fuelStop: 'Billings, MT, Acme Fuel #31', fuelVolume: '96.8' },
      { date: '10/07/26', tripDetail: 'A: Billings, MT', jurisdiction: 'MT', odometer: '412,935' },
      { tripDetail: 'B: I-90 E, MT/WY line', jurisdiction: 'MT', odometer: '413,059', miles: '124' },
      { tripDetail: 'C: Casper, WY', jurisdiction: 'WY', odometer: '413,331', miles: '272', fuelStop: 'Casper, WY, Acme Fuel #7', fuelVolume: '104.2' },
      { date: '10/09/26', tripDetail: 'A: Casper, WY', jurisdiction: 'WY', odometer: '413,331' },
      { tripDetail: 'B: US-85 N, WY/SD line', jurisdiction: 'WY', odometer: '413,486', miles: '155' },
      { tripDetail: 'B: US-85 N, SD/ND line', jurisdiction: 'SD', odometer: '413,584', miles: '98', fuelStop: 'Buffalo, SD, Acme Fuel #22', fuelVolume: '88.5' },
      { tripDetail: 'C: Bismarck, ND', jurisdiction: 'ND', odometer: '413,798', miles: '214' },
    ],
    jurisdictions1: [
      { jurisdiction: 'ND', miles: '445', fuel: '112.6' },
      { jurisdiction: 'MT', miles: '448', fuel: '96.8' },
      { jurisdiction: 'WY', miles: '427', fuel: '104.2' },
      { jurisdiction: 'SD', miles: '98', fuel: '88.5' },
    ],
  },
  planted: ['tripMiles'],
};
