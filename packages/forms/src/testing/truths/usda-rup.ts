import type { Truth } from '../oracle';

/**
 * A made-up filled-in Restricted Use Pesticide Record (USDA AMS). Names,
 * certification numbers, products, EPA registration numbers and fields are invented.
 *
 * Planted problem: row 3 records 52.5 pt over 25 acres at 1.5 pt/A (which is
 * 37.5 pt), so `totalFromRate#3` fails: the total doesn't match rate × area.
 */
const WENDT = 'T. Wendt PA-90417';
const OKAFOR = 'L. Okafor PA-90562';

export const TRUTH: Truth = {
  planted: ['totalFromRate#3'],
  fields: {
    notes: 'North 40 sprayed early, wind under 5 mph',
    page: '1',
  },
  tables: {
    applications: [
      { applicator: WENDT, date: '5/04/26', product: 'Fieldmaster 4L', epaRegNo: '100-1234', area: '40', rate: '1.5', total: '60', location: 'North 40, Sec 12', crop: 'Corn' },
      { applicator: WENDT, date: '5/06/26', product: 'Fieldmaster 4L', epaRegNo: '100-1234', area: '32', rate: '1.5', total: '48', location: 'Creek field', crop: 'Corn' },
      { applicator: OKAFOR, date: '5/19/26', product: 'Tasselbane 2EC', epaRegNo: '7101-212', area: '25', rate: '1.5', total: '52.5', location: 'Home quarter', crop: 'Soybeans' },
      { applicator: OKAFOR, date: '6/02/26', product: 'Rowshield 3SL', epaRegNo: '4410-88', area: '18', rate: '2', total: '36', location: 'East 80, Sec 13', crop: 'Sorghum' },
      { applicator: WENDT, date: '6/23/26', product: 'Tasselbane 2EC', epaRegNo: '7101-212', area: '40', rate: '0.5', total: '20', location: 'North 40, Sec 12', crop: 'Corn' },
    ],
  },
};
