export type Sector = {
  id: string
  name: string
  short: string
  emoji: string
  bg: string
  fg: string
  tasks: string[]
}

export const SECTORS: Sector[] = [
  { id: 'fin', name: 'Finance, HR & administratie', short: 'Finance & HR', emoji: '📊', bg: '#ABD3CC', fg: '#151558',
    tasks: ['Je zorgt dat de administratie klopt en op tijd klaar is', 'Je denkt mee over het verbeteren van processen', 'Je werkt nauw samen met collega\'s en externe partijen', 'Je bent aanspreekpunt voor vragen binnen jouw vakgebied'] },
  { id: 'ict', name: 'ICT', short: 'ICT', emoji: '💻', bg: '#35497B', fg: '#FBF7F0',
    tasks: ['Je bouwt, beheert of verbetert systemen waar echte mensen mee werken', 'Je werkt in een klein, zelfsturend team', 'Je deelt kennis en leert van collega\'s', 'Je denkt mee over de technische keuzes'] },
  { id: 'hor', name: 'Horeca & Retail', short: 'Horeca & Retail', emoji: '☕', bg: '#FFC73B', fg: '#151558',
    tasks: ['Je zorgt dat gasten en klanten zich welkom voelen', 'Je werkt samen in een gezellig, druk team', 'Je houdt de werkplek netjes en op orde', 'Je denkt mee over wat beter kan'] },
  { id: 'mkt', name: 'Marketing & Communicatie', short: 'Marketing', emoji: '📣', bg: '#ED1D49', fg: '#FBF7F0',
    tasks: ['Je bedenkt en maakt content die opvalt', 'Je meet wat werkt en stuurt bij', 'Je werkt samen met design, sales en klanten', 'Je houdt trends in de gaten en vertaalt ze naar actie'] },
  { id: 'sal', name: 'Sales & Inkoop', short: 'Sales & Inkoop', emoji: '🤝', bg: '#587F9B', fg: '#FBF7F0',
    tasks: ['Je bouwt aan sterke relaties met klanten of leveranciers', 'Je bewaakt afspraken, prijzen en levertijden', 'Je werkt samen met collega\'s op de binnen- en buitendienst', 'Je haalt je doelen en deelt wat je leert'] },
  { id: 'bel', name: 'Beleid & Organisatie', short: 'Beleid', emoji: '🏛️', bg: '#80B0B8', fg: '#151558',
    tasks: ['Je analyseert vraagstukken en komt met een helder advies', 'Je schrijft stukken die iedereen begrijpt', 'Je brengt partijen bij elkaar', 'Je bewaakt de voortgang van projecten'] },
  { id: 'ond', name: 'Onderwijs & Kinderopvang', short: 'Onderwijs', emoji: '🎒', bg: '#43CE95', fg: '#151558',
    tasks: ['Je begeleidt kinderen of leerlingen in hun ontwikkeling', 'Je werkt samen met collega\'s en ouders', 'Je zorgt voor een veilige, uitdagende omgeving', 'Je draagt bij aan de sfeer op school of locatie'] },
  { id: 'tec', name: 'Techniek, Productie, Logistiek & Groen', short: 'Techniek & Logistiek', emoji: '🔧', bg: '#151558', fg: '#FFC73B',
    tasks: ['Je werkt zelfstandig of in een klein team aan echte klussen', 'Je let op veiligheid en kwaliteit', 'Je staat in contact met collega\'s en klanten', 'Je denkt mee over een slimmere werkwijze'] },
  { id: 'zor', name: 'Zorg & Welzijn', short: 'Zorg & Welzijn', emoji: '💚', bg: '#DA394E', fg: '#FBF7F0',
    tasks: ['Je ondersteunt cliënten met aandacht en respect', 'Je werkt samen met een betrokken team', 'Je legt je werk helder vast', 'Je levert zorg die past bij wat iemand nodig heeft'] },
]

export const CITIES: Record<string, [number, number]> = {
  Groningen: [53.2194, 6.5665],
  Leeuwarden: [53.2012, 5.7999],
  Assen: [52.9925, 6.5649],
  Emmen: [52.7792, 6.9069],
  Meppel: [52.696, 6.1944],
  Heerenveen: [52.96, 5.92],
  Zwolle: [52.5168, 6.083],
  Apeldoorn: [52.2112, 5.9699],
  Almere: [52.3508, 5.2647],
  Amsterdam: [52.3676, 4.9041],
  Utrecht: [52.0907, 5.1214],
  'Den Haag': [52.0705, 4.3007],
  Rotterdam: [51.9244, 4.4777],
  Arnhem: [51.9851, 5.8987],
  Eindhoven: [51.4416, 5.4697],
}
export const CITY_NAMES = Object.keys(CITIES)
export const DISTANCES = [5, 10, 25, 50, 100, 999]
export const distLabel = (km: number) => (km >= 999 ? 'Heel Nederland' : `${km} km`)

export function distanceKm(a: string, b: string): number | null {
  const A = CITIES[a]
  const B = CITIES[b]
  if (!A || !B) return null
  const rad = (d: number) => (d * Math.PI) / 180
  const dLat = rad(B[0] - A[0])
  const dLon = rad(B[1] - A[1])
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(A[0])) * Math.cos(rad(B[0])) * Math.sin(dLon / 2) ** 2
  return Math.round(2 * 6371 * Math.asin(Math.sqrt(h)))
}

export type Vacancy = {
  id: string
  title: string
  company: string
  city: string
  sector: number
  hMin: number
  hMax: number
  salMin: number
  salMax: number
  skills: string[]
  daysAgo: number
  contact: string
  contactRole: string
  size: string
  contract: string
  level: string
  remote: string
  exp: string
}

type Row = [string, string, string, number, number, number, number, number, string[], number]

const rows: Row[] = [
  ['Salarisadministrateur', 'Van der Meer Accountants', 'Groningen', 0, 32, 40, 2900, 3600, ['Loonadministratie', 'Excel', 'Nauwkeurigheid'], 1],
  ['HR-medewerker', 'Noorderlicht Zorggroep', 'Assen', 0, 24, 36, 3000, 3800, ['HR-administratie', 'Communicatie', 'AFAS'], 3],
  ['Financieel administratief medewerker', 'Brouwer Installatie', 'Zwolle', 0, 24, 32, 2600, 3200, ['Boekhouden', 'Excel', 'Exact'], 2],
  ['Recruiter', 'Noorderlicht Zorggroep', 'Groningen', 0, 32, 40, 3200, 4200, ['Werving & selectie', 'LinkedIn', 'Interviewen'], 2],
  ['Frontend developer', 'Pixelboer', 'Groningen', 1, 32, 40, 3800, 5200, ['React', 'TypeScript', 'CSS', 'Git'], 1],
  ['Servicedesk medewerker', 'DataDock', 'Leeuwarden', 1, 32, 40, 2600, 3300, ['Windows', 'Klantcontact', 'Ticketing'], 4],
  ['Software engineer .NET', 'Hanze Logic', 'Groningen', 1, 36, 40, 4200, 5800, ['C#', '.NET', 'SQL', 'Azure'], 0],
  ['Data-analist', 'Logistiek Noord', 'Utrecht', 1, 32, 40, 3600, 4800, ['SQL', 'Power BI', 'Python'], 3],
  ['Barista & gastheer/-vrouw', 'Koffiehuis De Bonenbak', 'Groningen', 2, 16, 28, 2100, 2500, ['Gastvrijheid', 'Barista', 'Teamwork'], 2],
  ['Winkelmedewerker', 'Noordermarkt Mode', 'Zwolle', 2, 16, 24, 2000, 2400, ['Klantvriendelijk', 'Kassa', 'Styling'], 5],
  ['Souschef', 'Restaurant Het Hoekhuis', 'Leeuwarden', 2, 32, 40, 2800, 3400, ['Koken', 'HACCP', 'Leidinggeven'], 3],
  ['Teamleider winkel', 'Noordermarkt Mode', 'Groningen', 2, 32, 40, 2700, 3300, ['Leidinggeven', 'Planning', 'Klantvriendelijk'], 1],
  ['Social media specialist', 'Studio Ketel', 'Utrecht', 3, 24, 32, 3000, 3900, ['Social media', 'Copywriting', 'Canva', 'Analytics'], 1],
  ['Content marketeer', 'Greenfield Energie', 'Groningen', 3, 32, 40, 3300, 4300, ['Content', 'SEO', 'WordPress', 'Copywriting'], 6],
  ['Marketing medewerker', 'Noorderzon Festival', 'Groningen', 3, 24, 36, 2800, 3500, ['Social media', 'Campagnes', 'Canva'], 0],
  ['Online marketeer', 'Friesland Webshops', 'Leeuwarden', 3, 32, 40, 3100, 4000, ['SEO', 'Google Ads', 'Analytics'], 2],
  ['Communicatieadviseur', 'Provincie Drenthe', 'Assen', 3, 32, 36, 3400, 4600, ['Communicatie', 'Copywriting', 'Social media'], 4],
  ['UX designer', 'Studio Kompas', 'Amsterdam', 3, 32, 40, 3700, 5000, ['Figma', 'User research', 'Prototyping'], 2],
  ['Accountmanager B2B', 'Syntra Packaging', 'Zwolle', 4, 36, 40, 3400, 4600, ['Acquisitie', 'CRM', 'Onderhandelen'], 2],
  ['Inkoper', 'Van Dijk Techniek', 'Assen', 4, 32, 40, 3200, 4200, ['Inkoop', 'Onderhandelen', 'SAP'], 4],
  ['Binnendienstmedewerker', 'Wolters Groothandel', 'Meppel', 4, 32, 40, 2700, 3300, ['Orderverwerking', 'Klantcontact', 'Excel'], 7],
  ['Beleidsmedewerker', 'Gemeente Noorderveld', 'Assen', 5, 32, 36, 3600, 4800, ['Beleid schrijven', 'Analyse', 'Communicatie'], 3],
  ['Projectcoördinator', 'Stichting Dorpsvernieuwing', 'Emmen', 5, 24, 32, 3100, 4000, ['Projectmanagement', 'Planning', 'Stakeholders'], 5],
  ['Pedagogisch medewerker', 'Kinderopvang Zonnebloem', 'Groningen', 6, 24, 32, 2400, 3100, ['Pedagogiek', 'Samenwerken', 'Geduld'], 1],
  ['Docent Nederlands', 'Openbare School Het Kompas', 'Heerenveen', 6, 28, 36, 3300, 4900, ['Lesgeven', 'Nederlands', 'Klassenmanagement'], 4],
  ['Onderwijsassistent', 'Basisschool De Regenboog', 'Leeuwarden', 6, 16, 24, 2300, 2900, ['Begeleiden', 'Samenwerken', 'Geduld'], 2],
  ['Elektromonteur', 'Elektrotechniek Bakker', 'Groningen', 7, 40, 40, 2900, 3800, ['Elektra', 'Storingzoeken', 'Rijbewijs B'], 1],
  ['Installatiemonteur', 'Warmte & Co', 'Groningen', 7, 36, 40, 2800, 3600, ['Installatietechniek', 'Rijbewijs B', 'Klantvriendelijk'], 2],
  ['Magazijnmedewerker', 'Logistiek Noord', 'Meppel', 7, 32, 40, 2300, 2900, ['Heftruck', 'Orderpicken', 'Nauwkeurigheid'], 0],
  ['Hovenier', 'Groenrijk Tuinen', 'Zwolle', 7, 36, 40, 2400, 3000, ['Groenonderhoud', 'Rijbewijs B', 'Zelfstandigheid'], 3],
  ['CNC-operator', 'Metaalbewerking De Waal', 'Emmen', 7, 40, 40, 2800, 3500, ['CNC', 'Technisch tekenen', 'Nauwkeurigheid'], 6],
  ['Verpleegkundige wijkzorg', 'Thuiszorg Lente', 'Groningen', 8, 24, 36, 3000, 4300, ['Verpleegkundige zorg', 'Rapporteren', 'Rijbewijs B'], 1],
  ['Begeleider gehandicaptenzorg', 'Stichting Samen Sterk', 'Assen', 8, 24, 32, 2500, 3400, ['Begeleiden', 'Empathie', 'Rapporteren'], 2],
  ['Maatschappelijk werker', 'Welzijn Noord', 'Leeuwarden', 8, 28, 36, 3200, 4200, ['Gespreksvoering', 'Rapporteren', 'Netwerken'], 5],
  ['Verzorgende IG', 'Woonzorg Het Huis', 'Zwolle', 8, 24, 32, 2500, 3300, ['Verzorging', 'Teamwork', 'Empathie'], 0],
]

const CONTACTS: [string, string][] = [
  ['Lotte Bakker', 'Recruiter'], ['Daan de Boer', 'Teamleider'], ['Fenna Visser', 'HR-adviseur'],
  ['Sander Mulder', 'Manager'], ['Noor Smit', 'Recruiter'], ['Joris Kuiper', 'Teamleider'],
]

// Gegenereerde vacatures, zodat filteren echt iets te filteren heeft ---------
// [titel, skills, salMin, salMax, hMin, hMax] per sector
type Tpl = [string, string[], number, number, number, number]
const TEMPLATES: Tpl[][] = [
  [ // Finance, HR & administratie
    ['Boekhouder', ['Boekhouden', 'Excel', 'Exact'], 2800, 3800, 24, 40], ['Controller', ['Analyse', 'Excel', 'Rapporteren'], 4500, 6200, 36, 40],
    ['Debiteurenbeheerder', ['Debiteurenbeheer', 'Nauwkeurigheid', 'Excel'], 2500, 3200, 24, 36], ['Office manager', ['Planning', 'Communicatie', 'Office'], 2600, 3400, 24, 40],
    ['HR-adviseur', ['HR-administratie', 'Gespreksvoering', 'Arbeidsrecht'], 3500, 4800, 32, 40], ['Payroll medewerker', ['Loonadministratie', 'Excel', 'Nauwkeurigheid'], 2700, 3500, 32, 40],
    ['Financieel analist', ['Analyse', 'Power BI', 'Excel'], 3800, 5200, 32, 40], ['Secretaresse', ['Agendabeheer', 'Communicatie', 'Office'], 2300, 3000, 16, 32],
    ['Receptionist', ['Gastvrijheid', 'Communicatie', 'Office'], 2200, 2800, 16, 32], ['Recruitment coördinator', ['Werving & selectie', 'LinkedIn', 'Planning'], 2800, 3500, 24, 40],
  ],
  [ // ICT
    ['Backend developer', ['Node.js', 'SQL', 'API\'s', 'Git'], 3900, 5600, 32, 40], ['DevOps engineer', ['Docker', 'CI/CD', 'Azure', 'Linux'], 4300, 6000, 32, 40],
    ['Systeembeheerder', ['Windows', 'Netwerken', 'Microsoft 365'], 3000, 4200, 32, 40], ['Scrum master', ['Scrum', 'Coachen', 'Communicatie'], 4200, 5600, 32, 40],
    ['Test engineer', ['Testautomatisering', 'Cypress', 'SQL'], 3500, 4800, 32, 40], ['Product owner', ['Roadmap', 'Stakeholders', 'Scrum'], 4300, 6000, 32, 40],
    ['Security specialist', ['Security', 'Netwerken', 'Risicoanalyse'], 4500, 6500, 36, 40], ['Fullstack developer', ['React', 'Node.js', 'TypeScript', 'SQL'], 4000, 5800, 32, 40],
    ['Helpdeskmedewerker', ['Klantcontact', 'Windows', 'Ticketing'], 2400, 3100, 24, 40], ['Business analist', ['Analyse', 'Requirements', 'Communicatie'], 3800, 5200, 32, 40],
  ],
  [ // Horeca & Retail
    ['Bedieningsmedewerker', ['Gastvrijheid', 'Teamwork', 'Kassa'], 2000, 2500, 12, 32], ['Kok', ['Koken', 'HACCP', 'Teamwork'], 2500, 3200, 24, 40],
    ['Hotelreceptionist', ['Gastvrijheid', 'Talen', 'Reserveringen'], 2300, 2900, 24, 40], ['Verkoper', ['Klantvriendelijk', 'Kassa', 'Productkennis'], 2000, 2600, 16, 32],
    ['Filiaalmanager', ['Leidinggeven', 'Planning', 'Omzetsturing'], 3000, 3900, 36, 40], ['Barmedewerker', ['Gastvrijheid', 'Barista', 'Teamwork'], 1900, 2400, 8, 24],
    ['Vers medewerker supermarkt', ['Klantvriendelijk', 'Versproducten', 'Teamwork'], 2000, 2500, 16, 32], ['Restaurantmanager', ['Leidinggeven', 'Gastvrijheid', 'Planning'], 3200, 4200, 36, 40],
    ['Kassamedewerker', ['Kassa', 'Klantvriendelijk', 'Nauwkeurigheid'], 1900, 2300, 8, 24], ['Visual merchandiser', ['Styling', 'Creativiteit', 'Retail'], 2500, 3200, 24, 36],
  ],
  [ // Marketing & Communicatie
    ['Marketing manager', ['Strategie', 'Leidinggeven', 'Analytics'], 4300, 5800, 36, 40], ['SEO specialist', ['SEO', 'Analytics', 'Content'], 3200, 4400, 32, 40],
    ['Grafisch ontwerper', ['Adobe', 'Figma', 'Creativiteit'], 2900, 3900, 24, 40], ['Copywriter', ['Copywriting', 'Content', 'SEO'], 2800, 3800, 24, 36],
    ['Webredacteur', ['Content', 'WordPress', 'SEO'], 2700, 3500, 24, 36], ['Eventmarketeer', ['Events', 'Planning', 'Communicatie'], 2900, 3800, 32, 40],
    ['PR-medewerker', ['Persberichten', 'Communicatie', 'Netwerken'], 3000, 4000, 32, 40], ['E-mailmarketeer', ['E-mailmarketing', 'Analytics', 'Copywriting'], 3000, 4000, 24, 40],
    ['Videomaker', ['Video-editing', 'Creativiteit', 'Storytelling'], 2700, 3600, 24, 40], ['Community manager', ['Social media', 'Communicatie', 'Content'], 2600, 3400, 24, 36],
  ],
  [ // Sales & Inkoop
    ['Buitendienstmedewerker', ['Acquisitie', 'Rijbewijs B', 'Onderhandelen'], 3000, 4400, 36, 40], ['Sales development rep', ['Acquisitie', 'CRM', 'Communicatie'], 2800, 3800, 36, 40],
    ['Key accountmanager', ['Onderhandelen', 'CRM', 'Relatiebeheer'], 4000, 5600, 36, 40], ['Customer success manager', ['Relatiebeheer', 'CRM', 'Communicatie'], 3300, 4500, 32, 40],
    ['Inkoopadviseur', ['Inkoop', 'Onderhandelen', 'Analyse'], 3400, 4600, 32, 40], ['Verkoopadviseur', ['Productkennis', 'Klantvriendelijk', 'Onderhandelen'], 2500, 3500, 24, 40],
    ['Telefonisch verkoper', ['Klantcontact', 'Acquisitie', 'Communicatie'], 2200, 3000, 16, 32], ['Tendermanager', ['Offertes', 'Schrijven', 'Planning'], 3800, 5200, 32, 40],
    ['Supply chain planner', ['Planning', 'SAP', 'Excel'], 3200, 4300, 32, 40], ['Commercieel medewerker', ['Offertes', 'CRM', 'Excel'], 2700, 3500, 32, 40],
  ],
  [ // Beleid & Organisatie
    ['Beleidsadviseur', ['Beleid schrijven', 'Analyse', 'Stakeholders'], 3800, 5200, 32, 36], ['Projectmanager', ['Projectmanagement', 'Planning', 'Stakeholders'], 4000, 5600, 32, 40],
    ['Communicatieadviseur gemeente', ['Communicatie', 'Beleid schrijven', 'Social media'], 3300, 4500, 32, 36], ['Juridisch medewerker', ['Juridisch', 'Schrijven', 'Analyse'], 3300, 4500, 32, 40],
    ['Kwaliteitsmedewerker', ['Kwaliteitszorg', 'Audits', 'Rapporteren'], 3200, 4300, 32, 40], ['Programmamanager', ['Programmamanagement', 'Stakeholders', 'Leidinggeven'], 5000, 6800, 36, 40],
    ['Beleidsmedewerker zorg', ['Beleid schrijven', 'Zorgkennis', 'Analyse'], 3500, 4800, 28, 36], ['Subsidieadviseur', ['Subsidies', 'Schrijven', 'Analyse'], 3300, 4400, 24, 36],
    ['Teamleider klantenservice', ['Leidinggeven', 'Klantcontact', 'Planning'], 3300, 4200, 36, 40], ['Veiligheidskundige', ['Veiligheid', 'Risicoanalyse', 'Rapporteren'], 3500, 4800, 32, 40],
  ],
  [ // Onderwijs & Kinderopvang
    ['Leerkracht basisonderwijs', ['Lesgeven', 'Klassenmanagement', 'Pedagogiek'], 3100, 4600, 24, 36], ['Docent wiskunde', ['Lesgeven', 'Wiskunde', 'Klassenmanagement'], 3300, 4900, 28, 36],
    ['Mentor mbo', ['Begeleiden', 'Coachen', 'Lesgeven'], 3200, 4600, 28, 36], ['Peuterleidster', ['Pedagogiek', 'Geduld', 'Samenwerken'], 2300, 2900, 16, 32],
    ['Gastouder', ['Pedagogiek', 'Geduld', 'Zelfstandigheid'], 2000, 2600, 16, 32], ['Remedial teacher', ['Begeleiden', 'Dyslexie', 'Geduld'], 3200, 4200, 16, 28],
    ['Vestigingsmanager kinderopvang', ['Leidinggeven', 'Pedagogiek', 'Planning'], 3300, 4300, 32, 40], ['Docent Engels', ['Lesgeven', 'Engels', 'Klassenmanagement'], 3300, 4900, 24, 36],
    ['Schoolmaatschappelijk werker', ['Gespreksvoering', 'Netwerken', 'Rapporteren'], 3200, 4300, 24, 32], ['Conciërge', ['Zelfstandigheid', 'Techniek', 'Klantvriendelijk'], 2200, 2800, 16, 32],
  ],
  [ // Techniek, Productie, Logistiek & Groen
    ['Lasser', ['Lassen', 'Technisch tekenen', 'Nauwkeurigheid'], 2600, 3500, 40, 40], ['Chauffeur C/CE', ['Rijbewijs C', 'Code 95', 'Zelfstandigheid'], 2500, 3300, 32, 40],
    ['Werktuigbouwkundig monteur', ['Monteren', 'Technisch tekenen', 'Nauwkeurigheid'], 2700, 3600, 40, 40], ['Planner transport', ['Planning', 'Communicatie', 'Transportkennis'], 2800, 3700, 32, 40],
    ['Heftruckchauffeur', ['Heftruck', 'Orderpicken', 'Nauwkeurigheid'], 2200, 2800, 24, 40], ['Productiemedewerker', ['Productie', 'Nauwkeurigheid', 'Teamwork'], 2200, 2800, 32, 40],
    ['Timmerman', ['Timmeren', 'Rijbewijs B', 'Zelfstandigheid'], 2600, 3400, 40, 40], ['Schilder', ['Schilderen', 'Rijbewijs B', 'Nauwkeurigheid'], 2400, 3100, 36, 40],
    ['Technisch tekenaar', ['AutoCAD', 'Technisch tekenen', 'Nauwkeurigheid'], 2800, 3800, 32, 40], ['Loodgieter', ['Installatietechniek', 'Rijbewijs B', 'Storingzoeken'], 2700, 3600, 40, 40],
    ['Cv-monteur', ['Installatietechniek', 'Storingzoeken', 'Rijbewijs B'], 2700, 3600, 36, 40], ['Teamleider productie', ['Leidinggeven', 'Productie', 'Planning'], 3300, 4300, 40, 40],
    ['Dakdekker', ['Dakwerk', 'Zelfstandigheid', 'Rijbewijs B'], 2500, 3300, 40, 40], ['Onderhoudsmonteur', ['Storingzoeken', 'Elektra', 'Monteren'], 2800, 3700, 36, 40],
  ],
  [ // Zorg & Welzijn
    ['Gespecialiseerd verpleegkundige', ['Verpleegkundige zorg', 'Rapporteren', 'Teamwork'], 3200, 4600, 24, 36], ['Helpende zorg & welzijn', ['Verzorging', 'Empathie', 'Teamwork'], 2200, 2800, 16, 32],
    ['Huisartsenassistent', ['Triage', 'Administratie', 'Empathie'], 2400, 3100, 24, 36], ['Fysiotherapeut', ['Fysiotherapie', 'Gespreksvoering', 'Rapporteren'], 3200, 4300, 24, 36],
    ['Jeugdzorgwerker', ['Begeleiden', 'Gespreksvoering', 'Rapporteren'], 2800, 3800, 24, 36], ['Activiteitenbegeleider', ['Begeleiden', 'Creativiteit', 'Empathie'], 2300, 3000, 16, 32],
    ['Ambulant begeleider', ['Begeleiden', 'Gespreksvoering', 'Rijbewijs B'], 2700, 3600, 24, 36], ['GGZ-agoog', ['Begeleiden', 'Empathie', 'Rapporteren'], 2900, 3900, 28, 36],
    ['Wijkverpleegkundige', ['Verpleegkundige zorg', 'Rijbewijs B', 'Rapporteren'], 3300, 4600, 24, 36], ['Doktersassistent', ['Triage', 'Administratie', 'Nauwkeurigheid'], 2400, 3100, 24, 36],
  ],
]

const GEN_COMPANIES: string[][] = [
  ['Admin Groep Noord', 'Kroon & Partners', 'FinFlow', 'Brinkman Advies', 'De Rekenkamer', 'Cijfer & Co'],
  ['Codehaven', 'ByteBoer', 'CloudNoord', 'Datamosaic', 'Nova Systems', 'Pixelwerk', 'Quantum Leaf'],
  ['Café De Hoek', 'Hotel Het Gouden Hoofd', 'Supermarkt Dorpsplein', 'Brasserie Zuidwest', 'Mode & Meer', 'Bakkerij Oogst', 'Keukenhof Retail'],
  ['Bureau Vlam', 'Studio Zonder', 'Mediahuis Noord', 'Tekstatelier', 'Merkmakers', 'Fris Communicatie'],
  ['Handelshuis Rijnstroom', 'Vitesse Groothandel', 'Prima Parts', 'Nordic Trade', 'Koopman Techniek', 'SalesPlein'],
  ['Gemeente Veldhoven-Noord', 'Waterschap Hunze', 'Stichting Buurtkracht', 'Provincie Overland', 'Regio Samenwerking', 'Zorgkantoor Oost'],
  ['Kindcentrum De Ontdekking', 'Montessori College', 'ROC Noordkust', 'Kinderopvang Kleurrijk', 'Basisschool De Linde', 'SKO Kinderwereld'],
  ['Bouwbedrijf Hendriks', 'Transport Veenstra', 'Metaalwerk Oost', 'Logistics Hub Zwolle', 'Groenbeheer Noord', 'Installatiebedrijf Pol', 'ProdFlex'],
  ['Zorggroep Hoogland', 'Thuiszorg Zonnestraal', 'Huisartsenpraktijk De Linde', 'Jeugdhulp Noord', 'Woonzorg De Hof', 'GGZ Waterland', 'Zorgcentrum Het Anker'],
]

// Deterministische pseudo-random, zodat de demo elke keer dezelfde vacatures toont
function mulberry(seed: number) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const rand = mulberry(20260312)
const pick = <T,>(a: T[]): T => a[Math.floor(rand() * a.length)]

// Noordelijke steden vaker, zodat de demo rond Groningen goed gevuld is
const CITY_POOL = [...CITY_NAMES, 'Groningen', 'Groningen', 'Groningen', 'Groningen', 'Assen', 'Assen', 'Leeuwarden', 'Leeuwarden', 'Zwolle', 'Zwolle', 'Emmen', 'Meppel', 'Heerenveen', 'Utrecht', 'Amsterdam']

const SECTOR_WEIGHTS = [10, 9, 10, 8, 9, 6, 8, 14, 12] // aantal vacatures per sector
const GENERATED: Row[] = []
SECTOR_WEIGHTS.forEach((count, sec) => {
  for (let i = 0; i < count * 3; i++) {
    const t = pick(TEMPLATES[sec])
    const wiggle = Math.round((rand() - 0.5) * 6) * 50
    const salMin = Math.max(1900, t[2] + wiggle)
    const salMax = Math.max(salMin + 300, t[3] + wiggle)
    const hMax = pick([t[5], t[5], 32, 36, 40].filter((h) => h >= t[4] && h <= 40))
    const hMin = Math.min(hMax, Math.max(t[4], hMax - pick([0, 4, 8])))
    GENERATED.push([t[0], pick(GEN_COMPANIES[sec]), pick(CITY_POOL), sec, hMin, hMax, salMin, salMax, t[1], Math.floor(rand() ** 2 * 21)])
  }
})


// Extra kenmerken (bedrijfsgrootte, dienstverband, ...), deterministisch afgeleid ---------
export const SIZES = ['1–10', '11–50', '51–200', '201–1.000', '1.000+']
export const CONTRACTS = ['Vast', 'Tijdelijk', 'Zzp', 'Leerwerk']
export const LEVELS = ['MBO', 'HBO', 'WO']
export const REMOTES = ['Op locatie', 'Hybride', 'Thuiswerken']
export const EXPS = ['Starter', 'Ervaren', 'Senior']
export const POSTED: [number, string][] = [[0, 'Maakt niet uit'], [1, 'Laatste 24 uur'], [3, 'Laatste 3 dagen'], [7, 'Laatste week'], [14, 'Laatste 2 weken']]

const hash = (t: string) => { let h = 2166136261; for (const c of t) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) } return h >>> 0 }
function weighted<T>(seed: number, items: [T, number][]): T {
  let r = seed % items.reduce((a, b) => a + b[1], 0)
  for (const [it, w] of items) { if (r < w) return it; r -= w }
  return items[0][0]
}
const LEVEL_W: [number, number, number][] = [[40, 45, 15], [15, 55, 30], [75, 22, 3], [25, 60, 15], [35, 55, 10], [5, 50, 45], [40, 50, 10], [85, 14, 1], [55, 40, 5]]
const REMOTE_W: [number, number, number][] = [[40, 50, 10], [20, 50, 30], [100, 0, 0], [25, 55, 20], [40, 50, 10], [25, 60, 15], [95, 5, 0], [100, 0, 0], [95, 5, 0]]
const BIG = /gemeente|provincie|waterschap|zorggroep|college|roc |hanze|zorgkantoor|regio/i

function enrich(r: Row, i: number) {
  const seed = hash(r[0] + r[1] + i)
  const sec = r[3]
  const size = SIZES[BIG.test(r[1]) ? 3 + (hash(r[1]) % 2) : hash(r[1]) % 4]
  const contract = weighted(seed, [['Vast', 62], ['Tijdelijk', 26], ['Zzp', 6], ['Leerwerk', r[7] < 3000 ? 6 : 0]] as [string, number][])
  const level = weighted(seed >>> 3, LEVEL_W[sec].map((w, k) => [LEVELS[k], w] as [string, number]))
  const remote = weighted(seed >>> 5, REMOTE_W[sec].map((w, k) => [REMOTES[k], w] as [string, number]).filter(([, w]) => w > 0))
  const exp = r[7] < 3300 ? 'Starter' : r[7] < 4600 ? 'Ervaren' : 'Senior'
  return { size, contract, level, remote, exp }
}

export const VACANCIES: Vacancy[] = [...rows, ...GENERATED].map((r, i) => ({
  id: 'v' + (i + 1),
  title: r[0], company: r[1], city: r[2], sector: r[3],
  hMin: r[4], hMax: r[5], salMin: r[6], salMax: r[7], skills: r[8], daysAgo: r[9],
  contact: CONTACTS[i % CONTACTS.length][0], contactRole: CONTACTS[i % CONTACTS.length][1],
  ...enrich(r, i),
}))

export const vacancyById = (id: string) => VACANCIES.find((v) => v.id === id)
export const sectorOf = (v: Vacancy) => SECTORS[v.sector]

const PHOTOS: Record<string, string[]> = {
  fin: ['finance-3', 'overheid-3'], ict: ['it-2', 'it-3', 'it-4'], hor: ['horeca-1', 'horeca-3'], mkt: ['marketing-1', 'marketing-2'],
  sal: ['sales-2', 'sales-3', 'sales-4'], bel: ['overheid-3', 'overheid-4'], ond: ['onderwijs-1', 'zorg-2'],
  tec: ['techniek-1', 'techniek-2', 'techniek-3', 'techniek-4'], zor: ['zorg-2', 'onderwijs-1'],
}
/** Foto bij een vacature: per sector een kleine set, deterministisch gekozen. */
export function photoOf(v: Vacancy) {
  const set = PHOTOS[sectorOf(v).id] ?? PHOTOS.fin
  const n = [...v.id].reduce((a, c) => a + c.charCodeAt(0), 0)
  return `${import.meta.env.BASE_URL}img/vac/${set[n % set.length]}.webp`
}

export const hoursLabel = (v: Vacancy) => (v.hMin === v.hMax ? `${v.hMax} uur` : `${v.hMin}–${v.hMax} uur`)
export const salaryLabel = (v: Vacancy) => `€${v.salMin.toLocaleString('nl-NL')}–${v.salMax.toLocaleString('nl-NL')}`
export const agoLabel = (d: number) => (d === 0 ? 'Vandaag' : d === 1 ? 'Gisteren' : `${d} dagen geleden`)
export const initials = (s: string) => s.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase()

export function describe(v: Vacancy) {
  const s = sectorOf(v)
  return {
    intro: `${v.company} zoekt een ${v.title.toLowerCase()} voor ${hoursLabel(v)} per week in ${v.city}. Een plek waar je écht iets kunt betekenen, in een team dat je welkom heet met een bakje koffie.`,
    tasks: s.tasks,
    wanted: [`Je hebt ervaring met ${v.skills.slice(0, 2).join(' en ').toLowerCase()}, of je leert het snel`, 'Je bent open, eerlijk en neemt initiatief', 'Je woont in de buurt of bent bereid te reizen'],
    offer: [`Een salaris van ${salaryLabel(v)} bruto per maand`, '25 vakantiedagen en 8% vakantiegeld', 'Ruimte voor opleiding en ontwikkeling', 'Flexibele werktijden waar het kan'],
  }
}

// Zoeken ----------------------------------------------------------------

export const SAL_BOUNDS: [number, number] = [1800, 7000]
export const HOURS_BOUNDS: [number, number] = [8, 40]
export type Filters = {
  functie: string; regio: string; afstand: number
  salMin: number; salMax: number; hMin: number; hMax: number
  sizes: string[]; contracts: string[]; levels: string[]; remote: string[]; exps: string[]
  maxAge: number
}
export type Prefs = Filters
export const emptyFilters = (): Filters => ({
  functie: '', regio: '', afstand: 50,
  salMin: SAL_BOUNDS[0], salMax: SAL_BOUNDS[1], hMin: HOURS_BOUNDS[0], hMax: HOURS_BOUNDS[1],
  sizes: [], contracts: [], levels: [], remote: [], exps: [], maxAge: 0,
})
/** Alleen bekende velden, aangevuld met standaardwaarden (ook voor oude opgeslagen filters). */
export function withDefaults(f: Partial<Filters>): Filters {
  const base = emptyFilters()
  const out = { ...base }
  for (const k of Object.keys(base) as (keyof Filters)[]) if (f[k] !== undefined) (out as Record<string, unknown>)[k] = f[k]
  return out
}

// Blokkeerlijst: bedrijven en functies die je nooit wilt zien -----------------
export type Blocklist = { companies: string[]; functies: string[] }
let BLOCK: Blocklist = { companies: [], functies: [] }
export const setBlocklist = (b: Blocklist) => { BLOCK = b }
export const isBlocked = (v: Vacancy) =>
  BLOCK.companies.includes(v.company) || BLOCK.functies.some((t) => t.trim() && v.title.toLowerCase().includes(t.trim().toLowerCase()))
export const COMPANIES = [...new Set(VACANCIES.map((v) => v.company))].sort()

const stem = (w: string) => w.toLowerCase().replace(/[^a-z0-9à-ÿ ]/gi, '').slice(0, 5)

export function matchesFunctie(v: Vacancy, functie: string) {
  const words = functie.split(/[\s,/]+/).map(stem).filter((w) => w.length > 2)
  if (!words.length) return true
  const hay = [v.title, sectorOf(v).name, ...v.skills].join(' ').toLowerCase()
  return words.some((w) => hay.includes(w))
}

export function distanceTo(v: Vacancy, regio: string) {
  return regio ? distanceKm(regio, v.city) : null
}

export function search(f: Filters, ignoreBlocked = false) {
  const salOn = f.salMin > SAL_BOUNDS[0] || f.salMax < SAL_BOUNDS[1]
  const hOn = f.hMin > HOURS_BOUNDS[0] || f.hMax < HOURS_BOUNDS[1]
  return VACANCIES.map((v) => ({ v, d: distanceTo(v, f.regio) }))
    .filter(({ v }) => ignoreBlocked || !isBlocked(v))
    .filter(({ v, d }) => matchesFunctie(v, f.functie) && (d === null || d <= f.afstand))
    .filter(({ v }) => !salOn || (v.salMax >= f.salMin && v.salMin <= f.salMax))
    .filter(({ v }) => !hOn || (v.hMax >= f.hMin && v.hMin <= f.hMax))
    .filter(({ v }) => !f.sizes.length || f.sizes.includes(v.size))
    .filter(({ v }) => !f.contracts.length || f.contracts.includes(v.contract))
    .filter(({ v }) => !f.levels.length || f.levels.includes(v.level))
    .filter(({ v }) => !f.remote.length || f.remote.includes(v.remote))
    .filter(({ v }) => !f.exps.length || f.exps.includes(v.exp))
    .filter(({ v }) => !f.maxAge || v.daysAgo <= f.maxAge)
    .sort((a, b) => (a.d ?? 0) - (b.d ?? 0) || a.v.daysAgo - b.v.daysAgo)
}

export type FilterChip = { key: string; label: string; clear: Partial<Filters> }
export function filterChips(f: Filters): FilterChip[] {
  const out: FilterChip[] = []
  const e = emptyFilters()
  if (f.functie.trim()) out.push({ key: 'functie', label: f.functie.trim(), clear: { functie: '' } })
  if (f.regio) out.push({ key: 'regio', label: `${f.regio} · ${distLabel(f.afstand)}`, clear: { regio: '' } })
  const eur = (n: number) => `€${n.toLocaleString('nl-NL')}`
  if (f.salMin > e.salMin || f.salMax < e.salMax)
    out.push({ key: 'sal', label: f.salMax >= e.salMax ? `Vanaf ${eur(f.salMin)}` : f.salMin <= e.salMin ? `Tot ${eur(f.salMax)}` : `${eur(f.salMin)}–${f.salMax.toLocaleString('nl-NL')}`, clear: { salMin: e.salMin, salMax: e.salMax } })
  if (f.hMin > e.hMin || f.hMax < e.hMax)
    out.push({ key: 'uren', label: f.hMax >= e.hMax ? `Vanaf ${f.hMin} uur` : f.hMin <= e.hMin ? `Tot ${f.hMax} uur` : `${f.hMin}–${f.hMax} uur`, clear: { hMin: e.hMin, hMax: e.hMax } })
  if (f.sizes.length) out.push({ key: 'sizes', label: `Bedrijfsgrootte ${f.sizes.join(', ')}`, clear: { sizes: [] } })
  if (f.contracts.length) out.push({ key: 'contracts', label: f.contracts.join(', '), clear: { contracts: [] } })
  if (f.levels.length) out.push({ key: 'levels', label: f.levels.join(', '), clear: { levels: [] } })
  if (f.remote.length) out.push({ key: 'remote', label: f.remote.join(', '), clear: { remote: [] } })
  if (f.exps.length) out.push({ key: 'exps', label: f.exps.join(', '), clear: { exps: [] } })
  if (f.maxAge) out.push({ key: 'maxAge', label: POSTED.find((p) => p[0] === f.maxAge)?.[1] ?? '', clear: { maxAge: 0 } })
  return out
}

export function autoName(f: Filters) {
  const fn = f.functie.trim()
  if (fn && f.regio) return `${fn} in ${f.regio}`
  if (fn) return fn
  if (f.regio) return `Alles in ${f.regio}`
  return 'Mijn zoekprofiel'
}

export const FUNCTIES = ['Elektromonteur', 'Marketeer', 'Developer', 'Verpleegkundige', 'Administratief medewerker', 'Docent', 'Barista', 'Magazijnmedewerker', 'Accountmanager', 'Pedagogisch medewerker']

export function suggestSkills(functie: string, have: string[]) {
  const pool = VACANCIES.filter((v) => matchesFunctie(v, functie)).flatMap((v) => v.skills)
  const counts = new Map<string, number>()
  pool.forEach((s) => counts.set(s, (counts.get(s) ?? 0) + 1))
  return [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([s]) => s).filter((s) => !have.includes(s)).slice(0, 6)
}

// Screeningsvragen --------------------------------------------------------

export type Question = { id: string; type: 'yesno' | 'choice' | 'text'; q: string; options?: string[] }

export function screeningFor(v: Vacancy): Question[] {
  const sec = sectorOf(v).id
  const qs: Question[] = [
    { id: 'start', type: 'choice', q: 'Wanneer zou je kunnen starten?', options: ['Direct', 'Binnen 1 maand', 'Binnen 3 maanden', 'Liever overleggen'] },
    { id: 'hours', type: 'choice', q: `Hoeveel uur per week wil je werken? (vacature: ${hoursLabel(v)})`, options: ['Minder dan 24', '24–32', '32–40'] },
  ]
  if (sec === 'zor' || sec === 'ond') qs.push({ id: 'vog', type: 'yesno', q: 'Heb je een VOG, of ben je bereid er een aan te vragen?' })
  else if (sec === 'tec') qs.push({ id: 'rij', type: 'yesno', q: 'Heb je een geldig rijbewijs B?' })
  else if (sec === 'hor') qs.push({ id: 'weekend', type: 'yesno', q: 'Kun je ook in weekenden en op feestdagen werken?' })
  else if (sec === 'ict') qs.push({ id: 'exp', type: 'choice', q: 'Hoeveel jaar werkervaring heb je in dit vakgebied?', options: ['0–2 jaar', '2–5 jaar', '5+ jaar'] })
  else qs.push({ id: 'remote', type: 'yesno', q: 'Is af en toe thuiswerken voor jou een voorwaarde?' })
  qs.push({ id: 'why', type: 'text', q: `Motivatie: waarom wil je graag bij ${v.company} werken als ${v.title.toLowerCase()}? (een paar zinnen is genoeg)` })
  return qs
}

export const SLOTS = ['Dinsdag 10:00', 'Woensdag 14:30', 'Vrijdag 09:00']
