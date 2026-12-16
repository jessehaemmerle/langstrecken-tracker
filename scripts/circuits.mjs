// Circuits we know: place, time zone, coordinates, lap length, outline key (data/tracks.json).
// Wikipedia names a circuit in many ways; `match` lists lower-case fragments, the most specific first.
// A circuit missing here still shows up: the updater falls back to the page's map pin and the country.

export const CIRCUITS = [
  // Endurance and GT
  { id: 'lusail', name: 'Lusail International Circuit', short: 'Katar', place: 'Lusail', cc: 'qa', tz: 'Asia/Qatar', lat: 25.49, lon: 51.4542, len: 5.419, turns: 16, match: ['losail', 'lusail'] },
  { id: 'imola', name: 'Autodromo Enzo e Dino Ferrari', short: 'Imola', place: 'Imola', cc: 'it', tz: 'Europe/Rome', lat: 44.3411, lon: 11.7133, len: 4.909, turns: 19, match: ['imola', 'enzo e dino ferrari'] },
  { id: 'silverstone', name: 'Silverstone Circuit', short: 'Silverstone', place: 'Silverstone', cc: 'gb', tz: 'Europe/London', lat: 52.071, lon: -1.016, len: 5.891, turns: 18, match: ['silverstone'] },
  { id: 'spa', name: 'Circuit de Spa-Francorchamps', short: 'Spa', place: 'Stavelot', cc: 'be', tz: 'Europe/Brussels', lat: 50.4372, lon: 5.9714, len: 7.004, turns: 19, match: ['spa-francorchamps', 'spa francorchamps', 'circuit de spa'] },
  { id: 'lemans', name: 'Circuit de la Sarthe', short: 'Le Mans', place: 'Le Mans', cc: 'fr', tz: 'Europe/Paris', lat: 47.9377, lon: 0.2256, len: 13.626, turns: 38, match: ['sarthe', 'le mans'] },
  { id: 'interlagos', name: 'Autódromo José Carlos Pace', short: 'São Paulo', place: 'São Paulo', cc: 'br', tz: 'America/Sao_Paulo', lat: -23.7011, lon: -46.6972, len: 4.309, turns: 15, match: ['interlagos', 'josé carlos pace', 'jose carlos pace'] },
  { id: 'cota', name: 'Circuit of the Americas', short: 'Austin', place: 'Austin', cc: 'us', tz: 'America/Chicago', lat: 30.1328, lon: -97.6411, len: 5.513, turns: 20, match: ['circuit of the americas'] },
  { id: 'fuji', name: 'Fuji Speedway', short: 'Fuji', place: 'Oyama', cc: 'jp', tz: 'Asia/Tokyo', lat: 35.3717, lon: 138.9267, len: 4.563, turns: 16, match: ['fuji speedway'] },
  { id: 'sakhir', name: 'Bahrain International Circuit', short: 'Bahrain', place: 'Sakhir', cc: 'bh', tz: 'Asia/Bahrain', lat: 26.0325, lon: 50.5106, len: 5.412, turns: 15, match: ['bahrain international'] },
  { id: 'daytona', name: 'Daytona International Speedway', short: 'Daytona', place: 'Daytona Beach', cc: 'us', tz: 'America/New_York', lat: 29.1852, lon: -81.0705, len: 5.729, turns: 12, match: ['daytona'] },
  { id: 'sebring', name: 'Sebring International Raceway', short: 'Sebring', place: 'Sebring', cc: 'us', tz: 'America/New_York', lat: 27.4544, lon: -81.3483, len: 6.019, turns: 17, match: ['sebring'] },
  { id: 'longbeach', name: 'Long Beach Street Circuit', short: 'Long Beach', place: 'Long Beach', cc: 'us', tz: 'America/Los_Angeles', lat: 33.765, lon: -118.189, len: 3.167, turns: 11, match: ['long beach'] },
  { id: 'lagunaseca', name: 'WeatherTech Raceway Laguna Seca', short: 'Laguna Seca', place: 'Monterey', cc: 'us', tz: 'America/Los_Angeles', lat: 36.5842, lon: -121.7533, len: 3.602, turns: 11, match: ['laguna seca'] },
  { id: 'detroit', name: 'Detroit Street Circuit', short: 'Detroit', place: 'Detroit', cc: 'us', tz: 'America/Detroit', lat: 42.3295, lon: -83.0405, len: null, turns: null, match: ['detroit'] },
  { id: 'watkinsglen', name: 'Watkins Glen International', short: 'Watkins Glen', place: 'Watkins Glen', cc: 'us', tz: 'America/New_York', lat: 42.3369, lon: -76.9272, len: 5.435, turns: 11, match: ['watkins glen'] },
  { id: 'ctmp', name: 'Canadian Tire Motorsport Park', short: 'Mosport', place: 'Bowmanville', cc: 'ca', tz: 'America/Toronto', lat: 44.0481, lon: -78.6756, len: 3.957, turns: 10, match: ['canadian tire', 'mosport'] },
  { id: 'roadamerica', name: 'Road America', short: 'Road America', place: 'Elkhart Lake', cc: 'us', tz: 'America/Chicago', lat: 43.7979, lon: -87.9897, len: 6.515, turns: 14, match: ['road america'] },
  { id: 'vir', name: 'Virginia International Raceway', short: 'VIR', place: 'Alton', cc: 'us', tz: 'America/New_York', lat: 36.5685, lon: -79.2063, len: 5.263, turns: 17, match: ['virginia international'] },
  { id: 'indianapolis', name: 'Indianapolis Motor Speedway', short: 'Indianapolis', place: 'Speedway', cc: 'us', tz: 'America/Indiana/Indianapolis', lat: 39.795, lon: -86.2347, len: 3.925, turns: 14, match: ['indianapolis'] },
  { id: 'roadatlanta', name: 'Michelin Raceway Road Atlanta', short: 'Road Atlanta', place: 'Braselton', cc: 'us', tz: 'America/New_York', lat: 34.1475, lon: -83.8153, len: 4.088, turns: 12, match: ['road atlanta'] },
  { id: 'barcelona', name: 'Circuit de Barcelona-Catalunya', short: 'Barcelona', place: 'Montmeló', cc: 'es', tz: 'Europe/Madrid', lat: 41.57, lon: 2.2611, len: 4.657, turns: 14, match: ['barcelona', 'catalunya'] },
  { id: 'paulricard', name: 'Circuit Paul Ricard', short: 'Le Castellet', place: 'Le Castellet', cc: 'fr', tz: 'Europe/Paris', lat: 43.2506, lon: 5.7917, len: 5.842, turns: 15, match: ['paul ricard', 'castellet'] },
  { id: 'portimao', name: 'Algarve International Circuit', short: 'Portimão', place: 'Portimão', cc: 'pt', tz: 'Europe/Lisbon', lat: 37.232, lon: -8.632, len: 4.653, turns: 15, match: ['algarve', 'portimão', 'portimao'] },
  { id: 'jerez', name: 'Circuito de Jerez', short: 'Jerez', place: 'Jerez de la Frontera', cc: 'es', tz: 'Europe/Madrid', lat: 36.7083, lon: -6.0342, len: 4.428, turns: 13, match: ['jerez'] },
  { id: 'kyalami', name: 'Kyalami Grand Prix Circuit', short: 'Kyalami', place: 'Midrand', cc: 'za', tz: 'Africa/Johannesburg', lat: -25.99, lon: 28.07, len: 4.522, turns: 16, match: ['kyalami'] },
  { id: 'bathurst', name: 'Mount Panorama Circuit', short: 'Bathurst', place: 'Bathurst', cc: 'au', tz: 'Australia/Sydney', lat: -33.4475, lon: 149.5564, len: 6.213, turns: 23, match: ['mount panorama', 'bathurst'] },
  { id: 'nordschleife', name: 'Nürburgring Nordschleife', short: 'Nürburgring', place: 'Nürburg', cc: 'de', tz: 'Europe/Berlin', lat: 50.3356, lon: 6.9475, len: 25.378, turns: null, match: ['nordschleife'] },
  { id: 'nurburgring', name: 'Nürburgring', short: 'Nürburgring', place: 'Nürburg', cc: 'de', tz: 'Europe/Berlin', lat: 50.3356, lon: 6.9475, len: 5.148, turns: 15, match: ['nürburgring', 'nurburgring'] },
  { id: 'suzuka', name: 'Suzuka Circuit', short: 'Suzuka', place: 'Suzuka', cc: 'jp', tz: 'Asia/Tokyo', lat: 34.8431, lon: 136.5408, len: 5.807, turns: 18, match: ['suzuka'] },
  { id: 'motegi', name: 'Mobility Resort Motegi', short: 'Motegi', place: 'Motegi', cc: 'jp', tz: 'Asia/Tokyo', lat: 36.5325, lon: 140.2278, len: 4.801, turns: 14, match: ['motegi'] },
  { id: 'autopolis', name: 'Autopolis', short: 'Autopolis', place: 'Hita', cc: 'jp', tz: 'Asia/Tokyo', lat: 33.0372, lon: 130.9728, len: 4.674, turns: 18, match: ['autopolis'] },
  { id: 'sugo', name: 'Sportsland SUGO', short: 'Sugo', place: 'Murata', cc: 'jp', tz: 'Asia/Tokyo', lat: 38.1408, lon: 140.7753, len: 3.586, turns: null, match: ['sugo'] },
  { id: 'okayama', name: 'Okayama International Circuit', short: 'Okayama', place: 'Mimasaka', cc: 'jp', tz: 'Asia/Tokyo', lat: 34.915, lon: 134.2211, len: 3.703, turns: 13, match: ['okayama'] },
  // Further circuits used by GT, 24H and TCR series
  { id: 'mugello', name: 'Mugello Circuit', short: 'Mugello', place: 'Scarperia', cc: 'it', tz: 'Europe/Rome', lat: 43.9975, lon: 11.3719, len: 5.245, turns: 15, match: ['mugello'] },
  { id: 'misano', name: 'Misano World Circuit', short: 'Misano', place: 'Misano Adriatico', cc: 'it', tz: 'Europe/Rome', lat: 43.9617, lon: 12.6833, len: 4.226, turns: 16, match: ['misano'] },
  { id: 'monza', name: 'Autodromo Nazionale Monza', short: 'Monza', place: 'Monza', cc: 'it', tz: 'Europe/Rome', lat: 45.6156, lon: 9.2811, len: 5.793, turns: 11, match: ['monza'] },
  { id: 'vallelunga', name: 'Vallelunga Circuit', short: 'Vallelunga', place: 'Campagnano di Roma', cc: 'it', tz: 'Europe/Rome', lat: 42.1597, lon: 12.3681, len: 4.085, turns: null, match: ['vallelunga'] },
  { id: 'hungaroring', name: 'Hungaroring', short: 'Budapest', place: 'Mogyoród', cc: 'hu', tz: 'Europe/Budapest', lat: 47.5789, lon: 19.2486, len: 4.381, turns: 14, match: ['hungaroring'] },
  { id: 'valencia', name: 'Circuit Ricardo Tormo', short: 'Valencia', place: 'Cheste', cc: 'es', tz: 'Europe/Madrid', lat: 39.4858, lon: -0.6303, len: 4.005, turns: 14, match: ['ricardo tormo', 'valencia'] },
  { id: 'aragon', name: 'MotorLand Aragón', short: 'Aragón', place: 'Alcañiz', cc: 'es', tz: 'Europe/Madrid', lat: 41.0786, lon: -0.2047, len: 5.345, turns: 17, match: ['motorland', 'aragón', 'aragon'] },
  { id: 'vilareal', name: 'Circuito Internacional de Vila Real', short: 'Vila Real', place: 'Vila Real', cc: 'pt', tz: 'Europe/Lisbon', lat: 41.2875, lon: -7.7392, len: 4.785, turns: null, match: ['vila real'] },
  { id: 'estoril', name: 'Circuito do Estoril', short: 'Estoril', place: 'Alcabideche', cc: 'pt', tz: 'Europe/Lisbon', lat: 38.7506, lon: -9.3942, len: 4.182, turns: 13, match: ['estoril'] },
  { id: 'magnycours', name: 'Circuit de Nevers Magny-Cours', short: 'Magny-Cours', place: 'Magny-Cours', cc: 'fr', tz: 'Europe/Paris', lat: 46.8642, lon: 3.1636, len: 4.411, turns: 17, match: ['magny-cours', 'magny cours'] },
  { id: 'zolder', name: 'Circuit Zolder', short: 'Zolder', place: 'Heusden-Zolder', cc: 'be', tz: 'Europe/Brussels', lat: 50.9897, lon: 5.2569, len: 4.011, turns: 10, match: ['zolder'] },
  { id: 'most', name: 'Autodrom Most', short: 'Most', place: 'Most', cc: 'cz', tz: 'Europe/Prague', lat: 50.5194, lon: 13.6075, len: 4.212, turns: 21, match: ['autodrom most'] },
  { id: 'brno', name: 'Masaryk Circuit', short: 'Brünn', place: 'Brno', cc: 'cz', tz: 'Europe/Prague', lat: 49.2039, lon: 16.4447, len: 5.403, turns: 14, match: ['masaryk', 'brno'] },
  { id: 'slovakiaring', name: 'Slovakia Ring', short: 'Slovakia Ring', place: 'Orechová Potôň', cc: 'sk', tz: 'Europe/Bratislava', lat: 48.0547, lon: 17.5722, len: 5.922, turns: 14, match: ['slovakia ring'] },
  { id: 'salzburgring', name: 'Salzburgring', short: 'Salzburgring', place: 'Plainfeld', cc: 'at', tz: 'Europe/Vienna', lat: 47.8233, lon: 13.17, len: 4.241, turns: null, match: ['salzburgring'] },
  { id: 'yasmarina', name: 'Yas Marina Circuit', short: 'Abu Dhabi', place: 'Abu Dhabi', cc: 'ae', tz: 'Asia/Dubai', lat: 24.4672, lon: 54.6031, len: 5.281, turns: 16, match: ['yas marina'] },
  { id: 'dubai', name: 'Dubai Autodrome', short: 'Dubai', place: 'Dubai', cc: 'ae', tz: 'Asia/Dubai', lat: 25.0497, lon: 55.2386, len: 5.39, turns: 16, match: ['dubai autodrome', 'dubai'] },
  { id: 'sepang', name: 'Sepang International Circuit', short: 'Sepang', place: 'Sepang', cc: 'my', tz: 'Asia/Kuala_Lumpur', lat: 2.7608, lon: 101.7381, len: 5.543, turns: 15, match: ['sepang'] },
  { id: 'buriram', name: 'Chang International Circuit', short: 'Buriram', place: 'Buriram', cc: 'th', tz: 'Asia/Bangkok', lat: 14.9578, lon: 103.0847, len: 4.554, turns: 12, match: ['chang international', 'buriram'] },
  { id: 'inje', name: 'Inje Speedium', short: 'Inje', place: 'Inje', cc: 'kr', tz: 'Asia/Seoul', lat: 38.0006, lon: 128.2911, len: 3.908, turns: null, match: ['inje'] },
  { id: 'chengdu', name: 'Chengdu Tianfu International Circuit', short: 'Chengdu', place: 'Chengdu', cc: 'cn', tz: 'Asia/Shanghai', lat: 30.36, lon: 104.11, len: null, turns: null, match: ['chengdu'] },
  { id: 'zhejiang', name: 'Zhejiang International Circuit', short: 'Zhejiang', place: 'Shaoxing', cc: 'cn', tz: 'Asia/Shanghai', lat: 30.0811, lon: 120.5853, len: 3.2, turns: null, match: ['zhejiang'] },
  { id: 'shanghai', name: 'Shanghai International Circuit', short: 'Shanghai', place: 'Shanghai', cc: 'cn', tz: 'Asia/Shanghai', lat: 31.3389, lon: 121.22, len: 5.451, turns: 16, match: ['shanghai international'] },
  { id: 'macau', name: 'Guia Circuit', short: 'Macau', place: 'Macau', cc: 'mo', tz: 'Asia/Macau', lat: 22.1972, lon: 113.5586, len: 6.12, turns: null, match: ['guia', 'macau'] },
  { id: 'elpinar', name: 'Autódromo Víctor Borrat Fabini', short: 'El Pinar', place: 'El Pinar', cc: 'uy', tz: 'America/Montevideo', lat: -34.81, lon: -55.91, len: null, turns: null, match: ['borrat fabini', 'el pinar'] },
  { id: 'mexicocity', name: 'Autódromo Hermanos Rodríguez', short: 'Mexiko-Stadt', place: 'Mexiko-Stadt', cc: 'mx', tz: 'America/Mexico_City', lat: 19.4042, lon: -99.0907, len: 4.304, turns: 17, match: ['hermanos rodríguez', 'hermanos rodriguez'] },
  // Touring cars: DTM
  { id: 'redbullring', name: 'Red Bull Ring', short: 'Spielberg', place: 'Spielberg', cc: 'at', tz: 'Europe/Vienna', lat: 47.2197, lon: 14.7647, len: 4.318, turns: 10, match: ['red bull ring', 'spielberg'] },
  { id: 'oschersleben', name: 'Motorsport Arena Oschersleben', short: 'Oschersleben', place: 'Oschersleben', cc: 'de', tz: 'Europe/Berlin', lat: 52.0272, lon: 11.2797, len: 3.696, turns: 14, match: ['oschersleben'] },
  { id: 'lausitzring', name: 'Lausitzring', short: 'Lausitzring', place: 'Klettwitz', cc: 'de', tz: 'Europe/Berlin', lat: 51.5333, lon: 13.9194, len: null, turns: null, match: ['lausitz'] },
  { id: 'norisring', name: 'Norisring', short: 'Norisring', place: 'Nürnberg', cc: 'de', tz: 'Europe/Berlin', lat: 49.4306, lon: 11.1197, len: 2.3, turns: null, match: ['norisring'] },
  { id: 'zandvoort', name: 'Circuit Zandvoort', short: 'Zandvoort', place: 'Zandvoort', cc: 'nl', tz: 'Europe/Amsterdam', lat: 52.3888, lon: 4.5409, len: 4.259, turns: 14, match: ['zandvoort'] },
  { id: 'sachsenring', name: 'Sachsenring', short: 'Sachsenring', place: 'Hohenstein-Ernstthal', cc: 'de', tz: 'Europe/Berlin', lat: 50.7917, lon: 12.6889, len: 3.671, turns: 13, match: ['sachsenring'] },
  { id: 'hockenheim', name: 'Hockenheimring', short: 'Hockenheim', place: 'Hockenheim', cc: 'de', tz: 'Europe/Berlin', lat: 49.3278, lon: 8.5656, len: 4.574, turns: 17, match: ['hockenheim'] },
  // Touring cars: BTCC
  { id: 'brandsindy', name: 'Brands Hatch (Indy)', short: 'Brands Hatch', place: 'Kent', cc: 'gb', tz: 'Europe/London', lat: 51.3569, lon: 0.2631, len: 1.944, turns: 6, match: ['brands hatch (indy', 'brands hatch indy'] },
  { id: 'brandsgp', name: 'Brands Hatch (GP)', short: 'Brands Hatch', place: 'Kent', cc: 'gb', tz: 'Europe/London', lat: 51.3569, lon: 0.2631, len: 3.908, turns: 9, match: ['brands hatch'] },
  { id: 'doningtonnat', name: 'Donington Park (National)', short: 'Donington', place: 'Leicestershire', cc: 'gb', tz: 'Europe/London', lat: 52.8306, lon: -1.3756, len: 3.185, turns: null, match: ['donington park (national', 'donington national'] },
  { id: 'donington', name: 'Donington Park (GP)', short: 'Donington', place: 'Leicestershire', cc: 'gb', tz: 'Europe/London', lat: 52.8306, lon: -1.3756, len: 4.02, turns: 12, match: ['donington'] },
  { id: 'snetterton', name: 'Snetterton Circuit', short: 'Snetterton', place: 'Norfolk', cc: 'gb', tz: 'Europe/London', lat: 52.4664, lon: 0.9486, len: 4.778, turns: 12, match: ['snetterton'] },
  { id: 'oultonpark', name: 'Oulton Park', short: 'Oulton Park', place: 'Cheshire', cc: 'gb', tz: 'Europe/London', lat: 53.1781, lon: -2.6142, len: null, turns: null, match: ['oulton park'] },
  { id: 'thruxton', name: 'Thruxton Circuit', short: 'Thruxton', place: 'Hampshire', cc: 'gb', tz: 'Europe/London', lat: 51.2097, lon: -1.6011, len: 3.792, turns: null, match: ['thruxton'] },
  { id: 'knockhill', name: 'Knockhill Racing Circuit', short: 'Knockhill', place: 'Fife', cc: 'gb', tz: 'Europe/London', lat: 56.1294, lon: -3.5031, len: 2.065, turns: null, match: ['knockhill'] },
  { id: 'croft', name: 'Croft Circuit', short: 'Croft', place: 'North Yorkshire', cc: 'gb', tz: 'Europe/London', lat: 54.4558, lon: -1.5633, len: null, turns: null, match: ['croft'] },
  // Touring cars: Supercars
  { id: 'sydneymp', name: 'Sydney Motorsport Park', short: 'Sydney', place: 'Eastern Creek', cc: 'au', tz: 'Australia/Sydney', lat: -33.8031, lon: 150.8706, len: null, turns: null, match: ['sydney motorsport park', 'eastern creek'] },
  { id: 'symmons', name: 'Symmons Plains Raceway', short: 'Tasmanien', place: 'Launceston', cc: 'au', tz: 'Australia/Hobart', lat: -41.6539, lon: 147.2506, len: 2.41, turns: null, match: ['symmons plains'] },
  { id: 'albertpark', name: 'Albert Park Circuit', short: 'Melbourne', place: 'Melbourne', cc: 'au', tz: 'Australia/Melbourne', lat: -37.8497, lon: 144.968, len: 5.278, turns: 14, match: ['albert park'] },
  { id: 'christchurch', name: 'Euromarque Motorsport Park', short: 'Christchurch', place: 'Christchurch', cc: 'nz', tz: 'Pacific/Auckland', lat: -43.315, lon: 172.2847, len: null, turns: null, match: ['euromarque', 'ruapuna'] },
  { id: 'taupo', name: 'Taupō International Motorsport Park', short: 'Taupō', place: 'Taupō', cc: 'nz', tz: 'Pacific/Auckland', lat: -38.6656, lon: 176.1442, len: null, turns: null, match: ['taupo', 'taupō'] },
  { id: 'hiddenvalley', name: 'Hidden Valley Raceway', short: 'Darwin', place: 'Darwin', cc: 'au', tz: 'Australia/Darwin', lat: -12.4467, lon: 130.9089, len: 2.87, turns: null, match: ['hidden valley'] },
  { id: 'townsville', name: 'Reid Park Street Circuit', short: 'Townsville', place: 'Townsville', cc: 'au', tz: 'Australia/Brisbane', lat: -19.27, lon: 146.8, len: 2.86, turns: null, match: ['reid park', 'townsville'] },
  { id: 'wanneroo', name: 'Wanneroo Raceway', short: 'Perth', place: 'Neerabup', cc: 'au', tz: 'Australia/Perth', lat: -31.66, lon: 115.79, len: 2.411, turns: null, match: ['wanneroo', 'barbagallo'] },
  { id: 'sandown', name: 'Sandown Raceway', short: 'Sandown', place: 'Springvale', cc: 'au', tz: 'Australia/Melbourne', lat: -37.95, lon: 145.16, len: 3.104, turns: null, match: ['sandown'] },
  { id: 'thebend', name: 'The Bend Motorsport Park', short: 'The Bend', place: 'Tailem Bend', cc: 'au', tz: 'Australia/Adelaide', lat: -35.3083, lon: 139.5167, len: null, turns: null, match: ['the bend'] },
  { id: 'goldcoast', name: 'Surfers Paradise Street Circuit', short: 'Gold Coast', place: 'Surfers Paradise', cc: 'au', tz: 'Australia/Brisbane', lat: -27.98, lon: 153.42, len: 2.96, turns: null, match: ['surfers paradise', 'gold coast'] },
  { id: 'phillipisland', name: 'Phillip Island Grand Prix Circuit', short: 'Phillip Island', place: 'Phillip Island', cc: 'au', tz: 'Australia/Melbourne', lat: -38.5006, lon: 145.2328, len: 4.445, turns: 12, match: ['phillip island'] },
  { id: 'adelaide', name: 'Adelaide Street Circuit', short: 'Adelaide', place: 'Adelaide', cc: 'au', tz: 'Australia/Adelaide', lat: -34.9275, lon: 138.6167, len: 3.219, turns: null, match: ['adelaide'] },
];

// Country: German name and the ribbon colors, top layer first (black drawn as dark gray so it shows).
export const LANDS = {
  za: ['Südafrika', ['#007A4D', '#FFB612', '#DE3831', '#2B57D6']],
  us: ['USA', ['#E03A3E', '#FFFFFF', '#3F63D8']],
  au: ['Australien', ['#2B57D6', '#FFFFFF', '#E4002B']],
  qa: ['Katar', ['#B0244F', '#FFFFFF']],
  it: ['Italien', ['#009246', '#FFFFFF', '#CE2B37']],
  gb: ['Großbritannien', ['#2B57D6', '#FFFFFF', '#C8102E']],
  be: ['Belgien', ['#FDDA24', '#EF3340', '#4A4A4A']],
  de: ['Deutschland', ['#FFCE00', '#DD0000', '#4A4A4A']],
  fr: ['Frankreich', ['#2B57D6', '#FFFFFF', '#ED2939']],
  br: ['Brasilien', ['#009C3B', '#FFDF00', '#2B57D6']],
  jp: ['Japan', ['#FFFFFF', '#BC002D']],
  bh: ['Bahrain', ['#CE1126', '#FFFFFF']],
  at: ['Österreich', ['#ED2939', '#FFFFFF']],
  es: ['Spanien', ['#AA151B', '#F1BF00']],
  pt: ['Portugal', ['#046A38', '#DA291C', '#FFE900']],
  nl: ['Niederlande', ['#AE1C28', '#FFFFFF', '#2B57D6']],
  ca: ['Kanada', ['#D80621', '#FFFFFF']],
  nz: ['Neuseeland', ['#2B57D6', '#FFFFFF', '#CC142B']],
  hu: ['Ungarn', ['#CE2939', '#FFFFFF', '#477050']],
  mx: ['Mexiko', ['#006847', '#FFFFFF', '#CE1126']],
  ar: ['Argentinien', ['#74ACDF', '#FFFFFF', '#F6B40E']],
  cn: ['China', ['#EE1C25', '#FFFF00']],
  my: ['Malaysia', ['#CC0001', '#FFFFFF', '#2B57D6', '#FFCC00']],
  th: ['Thailand', ['#A51931', '#FFFFFF', '#2D2A4A']],
  ae: ['VAE', ['#00732F', '#FFFFFF', '#FF0000']],
  sa: ['Saudi-Arabien', ['#006C35', '#FFFFFF']],
  ch: ['Schweiz', ['#DA291C', '#FFFFFF']],
  se: ['Schweden', ['#006AA7', '#FECC00']],
  dk: ['Dänemark', ['#C8102E', '#FFFFFF']],
  pl: ['Polen', ['#FFFFFF', '#DC143C']],
  cz: ['Tschechien', ['#FFFFFF', '#D7141A', '#2B57D6']],
  tr: ['Türkei', ['#E30A17', '#FFFFFF']],
  kr: ['Südkorea', ['#FFFFFF', '#CD2E3A', '#2B57D6']],
  mo: ['Macau', ['#00785E', '#FFFFFF', '#FBD116']],
  uy: ['Uruguay', ['#FFFFFF', '#2B57D6', '#FCD116']],
  in: ['Indien', ['#FF9933', '#FFFFFF', '#138808']],
  id: ['Indonesien', ['#CE1126', '#FFFFFF']],
  fi: ['Finnland', ['#FFFFFF', '#2B57D6']],
  no: ['Norwegen', ['#BA0C2F', '#FFFFFF', '#2B57D6']],
  sk: ['Slowakei', ['#FFFFFF', '#2B57D6', '#EE1C25']],
  si: ['Slowenien', ['#FFFFFF', '#2B57D6', '#ED1C24']],
  hr: ['Kroatien', ['#FF0000', '#FFFFFF', '#2B57D6']],
};

// {{flagicon|XXX}} codes and region names -> ISO 3166-1 alpha-2.
export const FLAG_CC = {
  gbr: 'gb', uk: 'gb', usa: 'us', aus: 'au', qat: 'qa', ita: 'it', bel: 'be', deu: 'de', ger: 'de', fra: 'fr', bra: 'br', jpn: 'jp', bhr: 'bh',
  aut: 'at', esp: 'es', prt: 'pt', por: 'pt', nld: 'nl', ned: 'nl', hun: 'hu', nzl: 'nz', can: 'ca', mex: 'mx', arg: 'ar', chn: 'cn', mys: 'my', mas: 'my',
  tha: 'th', are: 'ae', uae: 'ae', sau: 'sa', ksa: 'sa', zaf: 'za', rsa: 'za', che: 'ch', sui: 'ch', swe: 'se', dnk: 'dk', den: 'dk', pol: 'pl', cze: 'cz',
  tur: 'tr', kor: 'kr', mac: 'mo', ury: 'uy', uru: 'uy', ind: 'in', idn: 'id', ina: 'id', fin: 'fi', nor: 'no', svk: 'sk', svn: 'si', slo: 'si', hrv: 'hr', cro: 'hr',
  'new south wales': 'au', tasmania: 'au', vic: 'au', victoria: 'au', 'western australia': 'au', 'northern territory': 'au', qld: 'au', queensland: 'au', 'south australia': 'au',
  tochigi: 'jp', shizuoka: 'jp', oita: 'jp', miyagi: 'jp', mie: 'jp', okayama: 'jp',
};

// Time zone of a single-zone country; multi-zone countries are resolved from longitude.
export const COUNTRY_TZ = {
  gb: 'Europe/London', qa: 'Asia/Qatar', it: 'Europe/Rome', be: 'Europe/Brussels', de: 'Europe/Berlin', fr: 'Europe/Paris', jp: 'Asia/Tokyo', bh: 'Asia/Bahrain',
  at: 'Europe/Vienna', es: 'Europe/Madrid', pt: 'Europe/Lisbon', nl: 'Europe/Amsterdam', hu: 'Europe/Budapest', nz: 'Pacific/Auckland', za: 'Africa/Johannesburg',
  cn: 'Asia/Shanghai', my: 'Asia/Kuala_Lumpur', th: 'Asia/Bangkok', ae: 'Asia/Dubai', sa: 'Asia/Riyadh', ch: 'Europe/Zurich', se: 'Europe/Stockholm', dk: 'Europe/Copenhagen',
  pl: 'Europe/Warsaw', cz: 'Europe/Prague', tr: 'Europe/Istanbul', kr: 'Asia/Seoul', mo: 'Asia/Macau', uy: 'America/Montevideo', in: 'Asia/Kolkata', fi: 'Europe/Helsinki',
  no: 'Europe/Oslo', sk: 'Europe/Bratislava', si: 'Europe/Ljubljana', hr: 'Europe/Zagreb', ar: 'America/Argentina/Buenos_Aires', id: 'Asia/Jakarta',
};

export function zoneFor(cc, lon, lat) {
  if (COUNTRY_TZ[cc]) return COUNTRY_TZ[cc];
  if (cc === 'us') return lon < -114 ? 'America/Los_Angeles' : lon < -102 ? 'America/Denver' : lon < -86.5 ? 'America/Chicago' : 'America/New_York';
  if (cc === 'ca') return lon < -114 ? 'America/Vancouver' : lon < -90 ? 'America/Winnipeg' : 'America/Toronto';
  if (cc === 'au') return lon < 129 ? 'Australia/Perth' : lon < 141 ? (lat > -26 ? 'Australia/Darwin' : 'Australia/Adelaide') : lat > -29 ? 'Australia/Brisbane' : lat < -39.5 ? 'Australia/Hobart' : 'Australia/Sydney';
  if (cc === 'br') return 'America/Sao_Paulo';
  if (cc === 'mx') return 'America/Mexico_City';
  return 'UTC';
}

export function findCircuit(texts) {
  const hay = texts.filter(Boolean).map(s => s.toLowerCase());
  for (const h of hay) for (const c of CIRCUITS) if (c.match.some(m => h.includes(m))) return c;
  return null;
}
