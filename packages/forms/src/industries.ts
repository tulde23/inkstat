/**
 * The forms InkStat knows about, by industry: the ones with a built-in template
 * ("ready") and public forms that don't have one yet, which a user can build a
 * template for from a photo. Sources are the agencies that publish the blank
 * forms; every link was checked on 2026-12-02. Onboarding asks which industries
 * a user works in, what they want InkStat for and which state they're in, and
 * pins the matching forms.
 */

/** What a user wants InkStat for (onboarding's second question). */
export type Goal = 'retype' | 'inspection' | 'totals';

export const GOALS: { id: Goal; label: string; hint: string }[] = [
  { id: 'retype', label: 'Stop retyping forms into a computer', hint: 'Export each form as a spreadsheet row or JSON' },
  { id: 'inspection', label: 'Keep the logs an inspector asks for', hint: 'Every log read, checked against its limits' },
  { id: 'totals', label: 'Add up totals for a claim or report', hint: 'Meal counts, miles by state, volunteer hours' },
];

export interface KnownForm {
  name: string;
  /** Who publishes it, e.g. "Rhode Island DOT". */
  publisher: string;
  /** What's on it, in a line. */
  summary: string;
  /** The built-in template's id, when there is one (it's ready once LIBRARY has it). */
  templateId?: string;
  /** Where the blank form can be downloaded. */
  source?: string;
  /** Two-letter state of the publisher, or "US" for a federal or national form. */
  region?: string;
  /** What filling it in is for, beyond retyping. */
  goals?: Goal[];
}

export interface Industry {
  id: string;
  name: string;
  /** Who fills these forms in, and why they're retyped. */
  description: string;
  forms: KnownForm[];
}

export const INDUSTRIES: Industry[] = [
  {
    id: 'construction-testing',
    name: 'Construction materials testing',
    description: 'Field technicians test soil, asphalt and concrete on site; the sheets are retyped into lab and DOT systems.',
    forms: [
      { name: 'Nuclear Density Test of Soils (TF2)', publisher: 'Rhode Island DOT', region: 'RI', summary: 'Section details, then up to four compaction tests with the form’s own formulas.', templateId: 'ridot-tf2', source: 'https://www.dot.ri.gov/documents/doingbusiness/materials/fieldforms/Field/301%20-%20TF2%20-%20Nuclear%20Density%20Test%20of%20Soils%20Report.pdf' },
      { name: 'Nuclear Density Test of HMA (TF4)', publisher: 'Rhode Island DOT', region: 'RI', summary: 'Asphalt compaction tests at the roller: gauge readings and percent compaction.', templateId: 'ridot-tf4', source: 'https://www.dot.ri.gov/documents/doingbusiness/materials/fieldforms/Field/302%20-%20TF4%20-%20Nuclear%20Density%20Test%20of%20HMA%20Report.pdf' },
      { name: 'Structural Concrete Tests (03-22-0740)', publisher: 'Louisiana DOTD', region: 'LA', summary: 'Slump, air content and cylinder breaks: load, area and strength for two batches.', templateId: 'la-dotd-0740', source: 'https://dotd.la.gov/media/1b3gzfw1/form-03-22-0740-structural-concrete-test.pdf' },
      { name: 'HMA Compaction Report (350-092)', publisher: 'Washington State DOT', region: 'WA', summary: 'Station, offset, gauge reading and percent compaction for each test.', source: 'https://wsdot.wa.gov/publications/fulltext/forms/350-092.PDF' },
      { name: 'Asphaltic Concrete Tabulation, Nuclear (44-9370)', publisher: 'Arizona DOT', region: 'AZ', summary: 'Three gauge readings and their average per test.', source: 'https://azdot.gov/sites/default/files/2026-09/44-9370.pdf' },
      { name: 'Record of Field Test, aggregate (422-020)', publisher: 'Washington State DOT', region: 'WA', summary: 'Moisture, sand equivalent, fracture and gradation for a sample.', source: 'https://wsdot.wa.gov/publications/fulltext/forms/422-020.PDF' },
      { name: 'HMA Emergency Gradation Worksheet (WP4)', publisher: 'Rhode Island DOT', region: 'RI', summary: 'Sieve weights and percent passing, a sieve per column.', source: 'https://www.dot.ri.gov/documents/doingbusiness/materials/fieldforms/Asphalt/407%20-%20WP4%20-%20HMA%20Emergency%20Gradation%20Worksheet.pdf' },
      { name: 'Concrete Sieve Analysis Worksheet (WP6)', publisher: 'Rhode Island DOT', region: 'RI', summary: 'Sieve weights and percent passing for concrete aggregate.', source: 'https://www.dot.ri.gov/documents/doingbusiness/materials/fieldforms/Concrete/318%20-%20WP6%20-%20Concrete%20Sieve%20Analysis%20Worksheet.pdf' },
      { name: 'Concrete Cylinders Test Data (DT1308)', publisher: 'Wisconsin DOT', region: 'WI', summary: 'Four cylinder cards per page: mix, slump, air, temperatures.', source: 'https://www.wisconsindot.gov/Documents/formdocs/dt1308.pdf' },
      { name: 'Storm Water, Erosion and Sediment Control Inspection (108-C-192d)', publisher: 'Indiana DOT', region: 'IN', summary: 'Weekly and after-rain site checklist with corrective actions.', source: 'https://www.in.gov/dot/div/contracts/standards/rsp/sep11/100/108-C-192d%20120901.pdf', goals: ['inspection'] },
      { name: 'Inspector’s Diary (SFN 16767)', publisher: 'North Dakota DOT', region: 'ND', summary: 'Daily project record with labor and equipment hours.', source: 'https://dot.nd.gov/forms/SFN16767.pdf' },
    ],
  },
  {
    id: 'plumbing',
    name: 'Plumbing: backflow and septic',
    description: 'Certified testers and inspectors file a report for every assembly or system; each city has its own form.',
    forms: [
      { name: 'Backflow Prevention Assembly Test Report', publisher: 'City of Phoenix', region: 'AZ', summary: 'Assembly serial and size, check valve pressures, pass/fail, tester and gauge.', source: 'https://www.phoenix.gov/content/dam/phoenix/pddsite/documents/trt/external/dsd_trt_pdf_00337.pdf', goals: ['inspection'] },
      { name: 'Backflow Preventer Inspection and Field Test Report', publisher: 'Seattle Public Utilities', region: 'WA', summary: 'DCVA, RPBA and PVBA results side by side, repairs and final test.', source: 'https://seattle.gov/documents/Departments/SPU/Services/Water/SPU_Backflow-Preventer-Inspection-Field-Test-Report_2023.pdf', goals: ['inspection'] },
      { name: 'Backflow Prevention Assembly Test and Maintenance Report', publisher: 'City of Dallas', region: 'TX', summary: 'Assembly type, initial test and test after repair, gauge calibration.', source: 'https://dallascityhall.com/departments/sustainabledevelopment/DCH%20documents/pdf/building/BackflowTestReport.pdf', goals: ['inspection'] },
      { name: 'Backflow Assembly Test and Maintenance Report', publisher: 'City of Longmont', region: 'CO', summary: 'Account, assembly, initial test, repairs and retest.', source: 'https://longmontcolorado.gov/wp-content/uploads/2024/07/Downloadable-Backflow-Test-Form-2022.pdf', goals: ['inspection'] },
      { name: 'Title 5 Official Inspection Form', publisher: 'MassDEP', region: 'MA', summary: 'Septic system inspection for every home sale: components, condition, pass/fail.', source: 'https://www.clarksburgma.gov/specMedia/Title-5-Inspection-Form.pdf', goals: ['inspection'] },
    ],
  },
  {
    id: 'fire-building',
    name: 'Fire protection and building systems',
    description: 'Service technicians test extinguishers, sprinklers, hydrants, boilers and elevators; the fire marshal or state asks for the records.',
    forms: [
      { name: 'Portable Fire Extinguisher Record', publisher: 'Minnesota State Fire Marshal', region: 'MN', summary: 'One row per extinguisher: location, type, size, service dates.', source: 'https://assets.dps.mn.gov/files/sfm/sfm-portable-fire-extinguisher-record.pdf', goals: ['inspection'] },
      { name: 'Fire Hydrant Flow Test', publisher: 'Greater Cincinnati Water Works', region: 'OH', summary: 'Static, residual and pitot pressures, nozzle size and flow.', source: 'https://www.cincinnati-oh.gov/sites/water/assets/File/Engineering/Blank-Flow-Test-Form.pdf' },
      { name: 'Hydrant Flow Test Report', publisher: 'City of Pittsburgh', region: 'PA', summary: 'Test and flow hydrants side by side for sprinkler design.', source: 'https://www.pittsburghpa.gov/files/assets/city/v/1/pli/documents/hydrant_flow_test_report.pdf' },
      { name: 'Wet Pipe Sprinkler Inspection, Testing and Maintenance', publisher: 'Kansas State Fire Marshal', region: 'KS', summary: 'Weekly to annual checklist with gauge pressures.', source: 'https://firemarshal.ks.gov/DocumentCenter/View/420/Sprinkler-System---Wet-System-PDF', goals: ['inspection'] },
      { name: 'Annual Fire Pump Report, electric', publisher: 'City of Oxnard', region: 'CA', summary: 'Pump details and the churn, 100% and 150% flow test.', source: 'https://oxnard.gov/wp-content/uploads/Annual-Report-Electric-Fire-Pump.pdf', goals: ['inspection'] },
      { name: 'Fire Alarm Inspection and Testing', publisher: 'City of Oxnard', region: 'CA', summary: 'System checklist and a device-by-device test table.', source: 'https://oxnard.gov/wp-content/uploads/Fire-Alarm-Inspection-and-Testing-Form.pdf', goals: ['inspection'] },
      { name: 'Boiler / Fired Pressure Vessel Report of Inspection (BPV-6)', publisher: 'Virginia DOLI', region: 'VA', summary: 'Boiler numbers, pressures and inspection result for the certificate.', source: 'https://www.doli.virginia.gov/wp-content/uploads/2018/03/BPV_6.pdf', goals: ['inspection'] },
      { name: 'Electric Elevator Periodic Test', publisher: 'Alaska Dept. of Labor', region: 'AK', summary: 'Annual and five-year test results for the certificate of operation.', source: 'https://labor.alaska.gov/lss/forms/Elevator-Electric-Periodic-Test.pdf?q=032525', goals: ['inspection'] },
      { name: 'Refrigerant Leak Inspection and Repair', publisher: 'Washington Dept. of Ecology', region: 'WA', summary: 'Appliance, leak rate and repairs, entered into the state’s refrigerant portal.', source: 'https://apps.ecology.wa.gov/publications/documents/ecy070794.pdf' },
    ],
  },
  {
    id: 'fuel-fleets',
    name: 'Fuel stations, trucking and fleets',
    description: 'Tank owners log monthly walkthroughs; drivers log trips, fuel and vehicle checks for audits and fuel-tax returns.',
    forms: [
      { name: 'UST Walkthrough Inspection Checklist (D-3184)', publisher: 'South Carolina DES', region: 'SC', summary: 'The 30-day underground tank walkthrough: an inspection per column, an item per row.', templateId: 'sc-ust-d3184', source: 'https://www.des.sc.gov/sites/des/files/Library/D-3184.pdf', goals: ['inspection'] },
      { name: 'Individual Vehicle Distance and Fuel Report (SFN 16921)', publisher: 'North Dakota DOT', region: 'ND', summary: 'Trip by trip: odometer, miles by state and fuel bought, for IFTA.', templateId: 'nd-ifta-16921', source: 'https://www.dot.nd.gov/forms/sfn16921.pdf', goals: ['totals'] },
      { name: 'Individual Vehicle Distance Record and Fuel Report (DR 0735)', publisher: 'Colorado Dept. of Revenue', region: 'CO', summary: 'Trip miles by jurisdiction and fuel purchases, for IFTA.', source: 'https://tax.colorado.gov/sites/tax/files/DR0735_2013.pdf', goals: ['totals'] },
      { name: 'Driver’s Vehicle Inspection Report', publisher: 'FMCSA', region: 'US', summary: 'Pre- and post-trip checklist of about 35 items, defects and signatures.', source: 'https://csa.fmcsa.dot.gov/safetyplanner/documents/Forms/Driver%27s%20Vehicle%20Inspection%20Report_508.pdf', goals: ['inspection'] },
      { name: 'Driver Time Record (short-haul)', publisher: 'Washington State Patrol', region: 'WA', summary: 'Start and stop times for each day of the month.', source: 'https://www.wsp.wa.gov/wp-content/uploads/2021/06/Driver-Time-Record.pdf', goals: ['totals'] },
      { name: 'Trip Log (SASS-003C)', publisher: 'South Carolina State Fleet', region: 'SC', summary: 'Each trip’s odometer readings and purpose; monthly mileage.', source: 'https://www.admin.sc.gov/sites/admin/files/Documents/Fleet/SASS-003C.pdf', goals: ['totals'] },
      { name: 'Daily Checklist for Powered Industrial Trucks', publisher: 'Texas Railroad Commission (OSHA sample)', region: 'TX', summary: 'Forklift pre-shift checks and hour meter.', source: 'https://www.rrc.texas.gov/media/xeffcfpf/dailyforkliftchecklist.pdf', goals: ['inspection'] },
    ],
  },
  {
    id: 'pest-farming',
    name: 'Pest control and farming',
    description: 'Applicators must keep pesticide records for two years; ranchers and growers keep treatment and harvest logs for audits.',
    forms: [
      { name: 'Restricted Use Pesticide Record', publisher: 'USDA AMS', region: 'US', summary: 'Product, EPA registration number, amount, crop, area, location and date for each application.', templateId: 'usda-rup', source: 'https://www.ams.usda.gov/sites/default/files/media/Pesticide%20Record%20Form.pdf', goals: ['inspection'] },
      { name: 'Private Pesticide Applicator Recordkeeping Form', publisher: 'Georgia Dept. of Agriculture', region: 'GA', summary: 'The state version of the federal restricted-use record.', source: 'https://agr.ga.gov/sites/default/files/documents/pest-control/private-pesticide-applicators-recordkeeping-form.pdf', goals: ['inspection'] },
      { name: 'Pest Control Use Records', publisher: 'Texas Dept. of Agriculture', region: 'TX', summary: 'Customer, date, product, EPA number, amount and pest for each service.', source: 'https://extensionentomology.tamu.edu/wp-content/uploads/sites/8/2010/11/PestControlUseRecordsIndustry.pdf', goals: ['inspection'] },
      { name: 'Pesticide Use Record, Urban and Structural', publisher: 'Nevada Dept. of Agriculture', region: 'NV', summary: 'Daily applications, sent to the state as the monthly use report.', source: 'https://agri.nv.gov/uploadedFiles/agrinvgov/Content/Resources/Forms/Plant/Pest/Pesticide%20Use%20Record%20Keeping%20Form%20-%20Urban%20and%20Structural.pdf', goals: ['totals'] },
      { name: 'Wood-Destroying Organisms Inspection Report (13645)', publisher: 'Florida Dept. of Agriculture', region: 'FL', summary: 'Termite inspection for a home sale: findings, damage, treatment.', source: 'https://forms.fdacs.gov/13645.pdf', goals: ['inspection'] },
      { name: 'Official Wood Destroying Insect Report (T-5)', publisher: 'Texas Dept. of Agriculture', region: 'TX', summary: 'The prescribed Texas termite report for real-estate sales.', source: 'https://texasagriculture.gov/LinkClick.aspx?fileticket=kCD0JqivqNA%3d&tabid=941&portalid=0&mid=5438', goals: ['inspection'] },
      { name: 'Health Treatment Record for Cattle', publisher: 'Oklahoma State University Extension', region: 'OK', summary: 'Animal, product, dose, route and withdrawal date for each treatment.', source: 'https://extension.okstate.edu/programs/beef-extension/oklahoma-beef-quality-assurance/site-files/documents/health-treatment-record.pdf' },
      { name: 'Documentation Forms for Organic Crop Producers', publisher: 'USDA National Organic Program', region: 'US', summary: 'Harvest, input, field history and sales logs for the organic inspector.', source: 'https://www.ams.usda.gov/sites/default/files/media/NOP-CropDocumentationForms.pdf', goals: ['inspection'] },
      { name: 'Produce Safety Recordkeeping Guide', publisher: 'Montana Dept. of Agriculture', region: 'MT', summary: 'Worker training, cleaning, water and soil amendment logs (FSMA).', source: 'https://agr.mt.gov/_docs/produce-docs/Recordkeeping-guide--fillable.pdf', goals: ['inspection'] },
    ],
  },
  {
    id: 'food-safety',
    name: 'Restaurants and food service',
    description: 'Kitchens log cooling, holding, sanitizer and delivery temperatures by hand for the health inspector.',
    forms: [
      { name: 'Cooling Log', publisher: 'Minnesota Dept. of Health', region: 'MN', summary: 'Time and temperature each hour while food cools: 70°F by 2 hours, 41°F by 6.', templateId: 'mn-cooling-log', source: 'https://www.health.mn.gov/communities/environment/food/docs/fs/coolinglog.pdf', goals: ['inspection'] },
      { name: 'Hot Holding Log', publisher: 'Minnesota Dept. of Health', region: 'MN', summary: 'Food, time, temperature and initials at least every 4 hours.', source: 'https://www.health.mn.gov/communities/environment/food/docs/fs/hotholdlog.pdf', goals: ['inspection'] },
      { name: 'HACCP Cook and Cooling Temperature Log', publisher: 'Multnomah County, OR', region: 'OR', summary: 'Final cook temperature, then cooling readings and corrective actions.', source: 'https://multco.us/file/54803/download', goals: ['inspection'] },
      { name: 'Sanitizer Concentration Log', publisher: 'Larimer County, CO', region: 'CO', summary: 'Sanitizer strength in ppm for each bucket or sink, with corrective action.', source: 'https://www.larimer.gov/sites/default/files/uploads/2017/lcdhe-sanitizers-log.pdf', goals: ['inspection'] },
      { name: 'Receiving Log', publisher: 'Virginia Dept. of Health', region: 'VA', summary: 'Each delivery: vendor, product, temperature and action.', source: 'https://www.vdh.virginia.gov/content/uploads/sites/196/2024/06/Receiving-Log-For-Foods.pdf', goals: ['inspection'] },
      { name: 'Thermometer Calibration Log', publisher: 'Rhode Island Dept. of Health', region: 'RI', summary: 'Ice-point reading and adjustment for each thermometer.', source: 'https://health.ri.gov/sites/g/files/xkgbur1006/files/forms/logs/ThermometerCalibration.pdf', goals: ['inspection'] },
    ],
  },
  {
    id: 'childcare-schools',
    name: 'Child care and schools',
    description: 'Centers count meals and attendance every day; the monthly totals are retyped into the food program claim.',
    forms: [
      { name: 'CACFP Meal Participation Record', publisher: 'Montana DPHHS', region: 'MT', summary: 'Daily attendance and counts for each meal type, claimed monthly.', source: 'https://www.dphhs.mt.gov/assets/ecfsd/childcare/cacfp/MealParticipationRecords.pdf', goals: ['totals'] },
      { name: 'CACFP Monthly Meal Count Record', publisher: 'New Jersey Dept. of Agriculture', region: 'NJ', summary: 'A tick per child, meal and day.', source: 'https://www.nj.gov/agriculture/divisions/fn/pdf/18n-CACFP%20MEALCOUNTFORM-Required%20-%20Copy.pdf', goals: ['totals'] },
      { name: 'CACFP/SFSP Daily Attendance Record', publisher: 'Missouri DHSS', region: 'MO', summary: 'A tick per child and day; the total goes into the online claim.', source: 'https://health.mo.gov/sites/health/files/media/pdf/2025/11/CACFP%20SFSP%20Daily%20Attendance%20Record.pdf', goals: ['totals'] },
      { name: 'Daily Production Record, All Meals', publisher: 'Nebraska Dept. of Education', region: 'NE', summary: 'Meals planned by age group and the quantity of each menu item.', source: 'https://www.education.ne.gov/wp-content/uploads/2026/06/Daily-Production-Record-All-Meals.pdf', goals: ['inspection'] },
      { name: 'Fire/Tornado/Emergency Drill Form', publisher: 'Georgia DECAL', region: 'GA', summary: 'Each month’s drills, side by side, for licensing.', source: 'https://www.decal.ga.gov/documents/attachments/FireandTornadoDrillForm_Center.pdf', goals: ['inspection'] },
    ],
  },
  {
    id: 'healthcare',
    name: 'Clinics, pharmacies and labs',
    description: 'Vaccine storage temperatures are logged twice a day for public vaccine programs; labs log every sterilizer cycle.',
    forms: [
      { name: 'Universal Temperature Log', publisher: 'CDC', region: 'US', summary: 'Fridge, freezer or ultra-cold unit: current, min and max twice a day, °F or °C.', templateId: 'cdc-universal-temp', source: 'https://www.cdc.gov/vaccines/media/pdfs/2026/08/Universal-Temp-Log.pdf', goals: ['inspection'] },
      { name: 'Temperature Log for Refrigerator (Fahrenheit)', publisher: 'Immunize.org', region: 'US', summary: 'Min and max temperatures for each day, with the 36–46°F safe range printed.', source: 'https://www.immunize.org/wp-content/uploads/catg.d/p3037f.pdf', goals: ['inspection'] },
      { name: 'Temperature Log for Freezer (Celsius)', publisher: 'Immunize.org', region: 'US', summary: 'Freezer min and max for each day, in °C.', source: 'https://www.immunize.org/wp-content/uploads/catg.d/p3038c.pdf', goals: ['inspection'] },
      { name: 'Autoclave Log Sheet', publisher: 'University of Washington EH&S', region: 'WA', summary: 'Each cycle: time, pressure, temperature and indicator result.', source: 'https://www.ehs.washington.edu/system/files/resources/autoclave-log.pdf', goals: ['inspection'] },
    ],
  },
  {
    id: 'water-pools',
    name: 'Water systems and pools',
    description: 'Operators record chlorine and other readings every day and send the state a monthly report; pools keep daily chemistry logs.',
    forms: [
      { name: 'Monthly Disinfection Report for Ground Water Systems', publisher: 'Oregon Health Authority', region: 'OR', summary: 'Lowest free chlorine residual each day, sent to the state monthly.', templateId: 'or-gw-disinfection', source: 'https://www.oregon.gov/oha/PH/HealthyEnvironments/DrinkingWater/Rules/GWR/Documents/GWDisinfectReport.pdf', goals: ['inspection', 'totals'] },
      { name: 'Pool Record of Operation (State Form 12279)', publisher: 'Indiana Dept. of Health', region: 'IN', summary: 'A week of daily pool chemistry: chlorine, pH, cyanuric acid, temperature.', templateId: 'in-pool-12279', source: 'https://www.in.gov/localhealth/miamicounty/files/PoolLogSheet5-11.pdf', goals: ['inspection'] },
      { name: 'Small Water System Chlorination Report (MOR-012)', publisher: 'Maine CDC Drinking Water Program', region: 'ME', summary: 'Gallons pumped, chlorine used and residual for each day.', source: 'https://www.maine.gov/dhhs/mecdc/sites/maine.gov.dhhs.mecdc/files/cet/MOR-012.pdf', goals: ['inspection', 'totals'] },
      { name: 'Monthly Operating Report (MOR-001)', publisher: 'Maine CDC Drinking Water Program', region: 'ME', summary: 'Surface-water treatment: production, filtration, chemicals and turbidity.', source: 'https://www1.maine.gov/dhhs/mecdc/sites/maine.gov.dhhs.mecdc/files/cet/MOR-001.pdf', goals: ['inspection', 'totals'] },
      { name: 'Monthly Operation Report (62-555.900(3))', publisher: 'Florida DEP', region: 'FL', summary: 'Daily treatment readings for systems treating ground or purchased water.', source: 'https://floridadep.gov/sites/default/files/62-555.900_3.pdf', goals: ['inspection', 'totals'] },
      { name: 'Wastewater Facility Operation Report (BWCP-6)', publisher: 'New York State DEC', region: 'NY', summary: 'Daily flows and lab results, reported monthly.', source: 'https://extapps.dec.ny.gov/docs/water_pdf/munoperrpt.pdf', goals: ['inspection', 'totals'] },
      { name: 'Total Coliform Chain of Custody', publisher: 'Maine Health and Environmental Testing Lab', region: 'ME', summary: 'Sample site, time, chlorine residual and collector for the lab.', source: 'https://www1.maine.gov/dhhs/mecdc/sites/maine.gov.dhhs.mecdc/files/cet/HETL-Chain_of_Custody-01182024.pdf' },
      { name: 'Daily Chemistry Log Sheet (pools)', publisher: 'San Diego County', region: 'CA', summary: 'A month of daily pool readings plus an equipment checklist.', source: 'https://www.sandiegocounty.gov/content/dam/sdc/deh/fhd/pool/poollog_pp.pdf', goals: ['inspection'] },
    ],
  },
  {
    id: 'field-science',
    name: 'Field science and volunteers',
    description: 'Observers and volunteer monitors fill data sheets in the field, then type them into a program database.',
    forms: [
      { name: 'Record of River and Climatological Observations (B-91)', publisher: 'NOAA National Weather Service', region: 'US', summary: 'A day per row: temperatures, precipitation, snow and river stage.', templateId: 'nws-b91', source: 'https://www.weather.gov/media/coop/WS%20Form%20B-91%20%20(Rev(1).%2010-2024).pdf', goals: ['totals'] },
      { name: 'Water Sample Collection and Field Data Sheet', publisher: 'Maine DEP Volunteer River Monitoring', region: 'ME', summary: 'Site, time, temperature, dissolved oxygen and QA checks.', source: 'https://www.maine.gov/dep/water/monitoring/rivers_and_streams/vrmp/qapp/app05a-fielddatasheet-tier2.pdf' },
      { name: 'Stream Field Datasheet (Tier 1)', publisher: 'Utah Water Watch', region: 'UT', summary: 'Circle-one observations and readings for a monthly site visit.', source: 'https://extension.usu.edu/waterquality/files/UWW_Tier_1_Stream_Datasheet.pdf' },
      { name: 'Plotless Cruising Tally Form', publisher: 'New York Dept. of Taxation (forestry)', region: 'NY', summary: 'Point, diameter, species and volume for each tree tallied.', source: 'https://www.tax.ny.gov/pdf/publications/orpts/manuals/forestry/plotless-cruising-tally-form.pdf', goals: ['totals'] },
      { name: 'WAVE Macroinvertebrate Datasheet', publisher: 'New York State DEC', region: 'NY', summary: 'Which stream insects were found, as ticks.', source: 'https://extapps.dec.ny.gov/docs/water_pdf/wavedatasheet.pdf' },
    ],
  },
  {
    id: 'small-business',
    name: 'Small business and volunteering',
    description: 'Mileage logs, timesheets and volunteer hours get totalled into a tax return, a claim or a grant report.',
    forms: [
      { name: 'Mileage Tracker', publisher: 'NYC Dept. of Consumer and Worker Protection', region: 'NY', summary: 'Each trip: date, purpose, start and end odometer, business miles.', source: 'https://www.nyc.gov/assets/dca/downloads/pdf/consumers/Printable-Mileage-Tracker.pdf', goals: ['totals'] },
      { name: 'Personal Vehicle Mileage Log', publisher: 'California Dept. of Food and Agriculture', region: 'CA', summary: 'Trips and miles for a monthly travel claim.', source: 'https://www.cdfa.ca.gov/forms/docs/CDFA_Mileage_Log.pdf', goals: ['totals'] },
      { name: 'Volunteer Program Monthly Timesheet', publisher: 'California Dept. of General Services', region: 'CA', summary: 'Hours for each day of the month, side by side.', source: 'https://www.dgs.ca.gov/-/media/Divisions/OHR/Personnel-Operations-Manual/Volunteer-Timesheet.pdf', goals: ['totals'] },
      { name: 'Volunteer Timesheet', publisher: 'National Park Service', region: 'US', summary: 'Date, work done and hours, entered into Volunteer.gov.', source: 'https://www.nps.gov/indu/getinvolved/upload/2024-Volunteer-Timesheet-508.pdf', goals: ['totals'] },
      { name: 'Group Volunteer Hours Log', publisher: 'Montana Fish, Wildlife and Parks', region: 'MT', summary: 'Date, volunteer, task and hours, totalled as a grant’s local match.', source: 'https://fwp.mt.gov/binaries/content/assets/fwp/aboutfwp/grants/land-and-water-conservation-fund/2024-cycle/volunteer-hours-form.pdf', goals: ['totals'] },
    ],
  },
  {
    id: 'scorekeeping',
    name: 'Scorekeeping',
    description: 'Volunteers and parents keep a team’s scorebook by hand; after the game the box score is retyped for the coach, the league or the season stats.',
    forms: [
      { name: 'NFHS Approved Basketball Scorebook', publisher: 'Champion Sports', region: 'US', summary: 'The high school book: players, P1–P5 fouls, total points, score by quarters.', templateId: 'bb-nfhs-champion', source: 'https://www.championsports.com/nfhs-approved-basketball-scorebook', goals: ['totals'] },
      { name: 'Score-Right Basketball Scorebook', publisher: 'Score-Right Publishing', region: 'US', summary: 'Spiral book common in Georgia schools: players, numbered foul boxes, total points.', templateId: 'bb-nfhs-scoreright', goals: ['totals'] },
      { name: 'Glover’s Short Form Basketball Scorebook', publisher: 'Glover’s Scorebooks', region: 'US', summary: 'The 35-game middle school book: players, P1–P5 fouls, points by quarter, score by quarters.', templateId: 'bb-glover-short-form', source: 'https://gloversscorebooks.com/', goals: ['totals'] },
    ],
  },
];

/** A form's key in a user's saved choices: its template id, or its name when it has none. */
export const formKey = (f: KnownForm) => f.templateId ?? f.name;

/** What a user told onboarding. */
export interface WorkProfile {
  industries: string[];
  goal: Goal | null;
  /** Two-letter state, or null for "show every state". */
  state: string | null;
  /** formKey of each form they said they use. */
  forms: string[];
}

/**
 * A user's industries' forms, best first: forms for their goal and from their
 * state (or federal) ahead of the rest, ready templates ahead of ones to build.
 */
export function suggestedForms(p: Pick<WorkProfile, 'industries' | 'goal' | 'state'>, ready: (templateId: string) => boolean): { industry: Industry; form: KnownForm }[] {
  const picked = INDUSTRIES.filter((i) => p.industries.includes(i.id));
  const score = (f: KnownForm) =>
    (f.templateId && ready(f.templateId) ? 4 : 0) +
    (p.state && (f.region === p.state || f.region === 'US') ? 2 : 0) +
    (p.goal && p.goal !== 'retype' && f.goals?.includes(p.goal) ? 1 : 0);
  return picked
    .flatMap((industry) => industry.forms.map((form, i) => ({ industry, form, i })))
    .sort((a, b) => score(b.form) - score(a.form) || a.i - b.i)
    .map(({ industry, form }) => ({ industry, form }));
}
