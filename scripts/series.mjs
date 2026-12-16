// The series we track. Each has a Wikipedia season page per year; the updater reads its calendar table.
// cat: 'lang' (Langstrecke) or 'tour' (Tourenwagen). Pages that do not exist yet are skipped quietly,
// so a series appears on its own once its season page is written.
//
// Times are local to the circuit and estimated from past editions (organisers publish them late):
//   day:   which day of the date range the (first) race runs on: 'last', 'first', or 'eve' (the day before the last, for 24 h races).
//   start: local start time "HH:MM". `starts` overrides it per circuit id.
//   hours: race length when the page does not give it; touring cars give `races` × `raceMin` instead.

export const SERIES = [
  {
    id: 'WEC', name: 'FIA WEC', cat: 'lang', page: y => `${y} FIA World Endurance Championship`,
    url: 'https://www.fiawec.com', classes: 'Hypercar · LMGT3', hours: 6, day: 'last', start: '13:00',
    starts: { lusail: '13:00', imola: '13:00', silverstone: '12:00', spa: '13:00', lemans: '16:00', interlagos: '11:30', cota: '12:00', fuji: '11:00', sakhir: '14:00' },
  },
  {
    id: 'IMSA', name: 'IMSA', cat: 'lang', page: y => `${y} IMSA SportsCar Championship`,
    url: 'https://www.imsa.com', classes: 'GTP · LMP2 · GTD Pro · GTD', hours: 2.67, day: 'last', start: '14:00',
    starts: { daytona: '13:40', sebring: '10:40', watkinsglen: '10:40', roadamerica: '11:10', roadatlanta: '12:10', longbeach: '13:05', detroit: '15:05' },
  },
  {
    id: 'ELMS', name: 'ELMS', cat: 'lang', page: y => `${y} European Le Mans Series`,
    url: 'https://www.europeanlemansseries.com', classes: 'LMP2 · LMP2 Pro-Am · LMP3 · LMGT3', hours: 4, day: 'last', start: '12:00',
    starts: { paulricard: '17:30' },
  },
  {
    id: 'ALMS', name: 'Asian LMS', cat: 'lang', page: y => `${y - 1}–${String(y).slice(2)} Asian Le Mans Series`, crossYear: true,
    url: 'https://www.asianlemansseries.com', classes: 'LMP2 · LMP3 · GT', hours: 4, day: 'first', start: '12:00',
  },
  {
    id: 'GTWC', name: 'GTWC Endurance', cat: 'lang', page: y => `${y} GT World Challenge Europe Endurance Cup`,
    url: 'https://www.gt-world-challenge-europe.com', classes: 'GT3 Pro · Gold · Silver · Bronze', hours: 3, day: 'last', start: '15:00',
    starts: { spa: '16:30', paulricard: '12:00' },
  },
  {
    id: 'IGTC', name: 'IGTC', cat: 'lang', page: y => `${y} Intercontinental GT Challenge`,
    url: 'https://www.intercontinentalgtchallenge.com', classes: 'GT3 Pro · Pro-Am · Am', hours: 8, day: 'last', start: '11:00',
    starts: { bathurst: '05:45', nordschleife: '15:00', spa: '16:30', suzuka: '12:30' },
  },
  {
    id: '24H', name: '24H Series', cat: 'lang', page: y => `${y} 24H Series`, optional: true,
    url: 'https://www.24hseries.com', classes: 'GT3 · GTX · 992 · TCE', hours: 12, day: 'last', start: '12:00',
  },
  {
    id: 'NLS', name: 'NLS', cat: 'lang', page: y => `${y} Nürburgring Langstrecken-Serie`, optional: true,
    url: 'https://www.nls.de', classes: 'SP9 GT3 · SP-X · Cup · VT2', hours: 4, day: 'last', start: '12:00',
  },
  {
    id: 'STAI', name: 'Super Taikyu', cat: 'lang', page: y => `${y} Super Taikyu Series`,
    url: 'https://supertaikyu.com', classes: 'ST-X · ST-Z · ST-TCR · ST-Q · ST-1…5', hours: 5, day: 'last', start: '11:00', defaultCc: 'jp',
    starts: { fuji: '15:00' },
  },
  // Touring cars
  {
    id: 'DTM', name: 'DTM', cat: 'tour', page: y => `${y} Deutsche Tourenwagen Masters`,
    url: 'https://www.dtm.com', classes: 'GT3', races: 2, raceMin: 60, day: 'first', start: '13:30',
  },
  {
    id: 'BTCC', name: 'BTCC', cat: 'tour', page: y => `${y} British Touring Car Championship`, defaultCc: 'gb',
    url: 'https://www.btcc.net', classes: 'NGTC', races: 3, raceMin: 25, day: 'last', start: '12:00', span: 5.5,
  },
  {
    id: 'SC', name: 'Supercars', cat: 'tour', page: y => `${y} Supercars Championship`, defaultCc: 'au',
    url: 'https://www.supercars.com', classes: 'Gen3 Supercars', races: 3, raceMin: 60, day: 'second', start: '13:00', lastRace: '14:30',
    special: [{ name: /bathurst 1000/i, hours: 6.5, day: 'last', start: '11:15', races: 1, cat: 'tour' }, { name: /sandown 500|the bend 500/i, hours: 3, races: 1, day: 'last', start: '12:00' }],
  },
  {
    id: 'TCR', name: 'TCR World Tour', cat: 'tour', page: y => `${y} TCR World Tour`, optional: true,
    url: 'https://www.tcr-worldtour.com', classes: 'TCR', races: 3, raceMin: 25, day: 'last', start: '12:00', span: 5,
  },
  {
    id: 'TCRE', name: 'TCR Europe', cat: 'tour', page: y => `${y} TCR Europe Touring Car Series`, optional: true,
    url: 'https://www.tcr-europe.com', classes: 'TCR', races: 2, raceMin: 30, day: 'first', start: '15:00',
  },
];

// Races that no season page lists yet, kept until one does. Times are UTC.
export const CURATED = [
  { series: '24H', name: '24h Kyalami', circuit: 'kyalami', start: '2027-01-09T11:00:00Z', hours: 24, url: 'https://www.24hseries.com', note: 'Datum laut Saisonplanung, Startzeit geschätzt' },
];
