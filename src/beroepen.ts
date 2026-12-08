import { type Vacancy, VACANCIES, distanceTo } from './data'

/** Genormaliseerde beroepen: verschillende functietitels horen bij één landingspagina. */
export type Beroep = { slug: string; naam: string; match: RegExp; opleiding: string; werk: string; tip: string }

export const BEROEPEN: Beroep[] = [
  { slug: 'elektromonteur', naam: 'Elektromonteur', match: /monteur|elektro|installat/i, opleiding: 'MBO elektrotechniek of installatietechniek (niveau 3 of 4). Een VCA-certificaat wordt vaak gevraagd.', werk: 'Je legt elektrische installaties aan, onderhoudt ze en lost storingen op, bij woningen, bedrijven of in de industrie.', tip: 'Technisch personeel is schaars: werkgevers bieden vaak een leaseauto, opleiding en een vast contract.' },
  { slug: 'verpleegkundige', naam: 'Verpleegkundige', match: /verpleeg|verzorgende|zorg|begeleider|maatschappelijk/i, opleiding: 'MBO of HBO Verpleegkunde, BIG-registratie voor sommige functies.', werk: 'Je verleent zorg aan mensen thuis of in een instelling en werkt samen met huisartsen en familie.', tip: 'Roosters en regio verschillen sterk. Kijk daarom ook naar reisafstand en diensten.' },
  { slug: 'developer', naam: 'Developer', match: /developer|software|engineer|frontend|backend/i, opleiding: 'HBO of WO Informatica, of aantoonbare ervaring. Portfolio en GitHub tellen mee.', werk: 'Je bouwt en onderhoudt software, meestal in een klein team met korte lijnen.', tip: 'Hybride werken is hier gewoon. Let op de gevraagde techniek (React, .NET, SQL).' },
  { slug: 'marketeer', naam: 'Marketeer', match: /market|content|social media|communicatie|ux/i, opleiding: 'HBO Communicatie, Commerciële Economie of vergelijkbaar. Ervaring met campagnes weegt zwaar.', werk: 'Je bedenkt en meet campagnes, schrijft teksten en beheert kanalen als social media en e-mail.', tip: 'Een kleine portfolio met resultaten onderscheidt je meer dan een lang cv.' },
  { slug: 'administratief-medewerker', naam: 'Administratief medewerker', match: /administra|salaris|financieel|boekhoud|hr-|recruiter/i, opleiding: 'MBO Administratie of Financiële beroepen. Kennis van Excel en een boekhoudpakket helpt.', werk: 'Je houdt de administratie bij, verwerkt facturen of salarissen en bent aanspreekpunt voor collega\'s.', tip: 'Nauwkeurigheid en pakketkennis (Exact, AFAS) zijn belangrijker dan jarenlange ervaring.' },
  { slug: 'docent', naam: 'Docent', match: /docent|onderwijs|leraar|pedagogisch/i, opleiding: 'Lesbevoegdheid (HBO of WO) of een pedagogische MBO-opleiding.', werk: 'Je begeleidt kinderen of leerlingen en zorgt voor een veilige, prikkelende leeromgeving.', tip: 'Door het lerarentekort zijn er veel opties, ook voor zij-instromers.' },
  { slug: 'horeca-medewerker', naam: 'Horeca medewerker', match: /barista|gastheer|souschef|kok|winkel|bediening/i, opleiding: 'Geen vaste opleiding nodig. Een MBO Horeca of Retail helpt voor doorgroei.', werk: 'Je ontvangt gasten of klanten en zorgt voor een gezellige, nette werkplek.', tip: 'Flexibele uren maken het goed te combineren met studie of andere activiteiten.' },
  { slug: 'accountmanager', naam: 'Accountmanager', match: /account|binnendienst|inkoper|sales|projectco/i, opleiding: 'MBO of HBO Commerciële Economie. Netwerk en klantcontact zijn belangrijker dan het diploma.', werk: 'Je bouwt aan klantrelaties, bewaakt afspraken en haalt je doelen samen met het team.', tip: 'Veel functies bieden een variabel deel bovenop het basissalaris.' },
  { slug: 'magazijnmedewerker', naam: 'Magazijnmedewerker', match: /magazijn|operator|hovenier|logistiek/i, opleiding: 'Geen opleiding vereist. Een heftruckcertificaat is een pre.', werk: 'Je verwerkt orders, laadt en lost en houdt de voorraad op orde.', tip: 'Er zijn veel vaste contracten. Kijk naar werktijden en reistijd.' },
  { slug: 'data-analist', naam: 'Data-analist', match: /data|analist|beleids/i, opleiding: 'HBO of WO met kwantitatieve achtergrond. SQL en Power BI of Python zijn standaard.', werk: 'Je zet data om in inzichten en rapporten waarmee collega\'s beslissingen nemen.', tip: 'Begrijpelijk uitleggen is minstens zo belangrijk als de techniek.' },
]

export const beroepBySlug = (slug: string) => BEROEPEN.find((b) => b.slug === slug)
export const matchBeroep = (v: Vacancy) => BEROEPEN.find((b) => b.match.test(v.title))

/** Vanaf dit aantal actuele vacatures publiceren we een pagina voor Google; daaronder noindex. */
export const MIN_INDEX = 3

export function vacanciesFor(b: Beroep | null, stad: string | null, km = 25) {
  return VACANCIES.filter((v) => (!b || matchBeroep(v) === b) && (!stad || (distanceTo(v, stad) ?? 999) <= km)).sort((x, y) => x.daysAgo - y.daysAgo)
}

export function statsFor(list: Vacancy[]) {
  if (!list.length) return null
  const mid = (a: number[]) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)]
  const skills = new Map<string, number>()
  list.forEach((v) => v.skills.forEach((s) => skills.set(s, (skills.get(s) ?? 0) + 1)))
  return {
    salMin: mid(list.map((v) => v.salMin)),
    salMax: mid(list.map((v) => v.salMax)),
    skills: [...skills.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([s]) => s),
  }
}
