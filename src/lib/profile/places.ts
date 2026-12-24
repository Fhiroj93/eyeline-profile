import { ROLE_WORDS } from "../text/words";

/** Tells a place from a job title or a sentence. LinkedIn puts it below the headline and below the dates of a job. */

/** Places that people write as one word. "Pune, Maharashtra, India" is recognised without a list. */
const PLACES = new Set(
  `india hyderabad secunderabad bengaluru bangalore mysuru mysore mangaluru hubli chennai coimbatore madurai trichy salem vellore mumbai thane pune nagpur nashik aurangabad kolhapur solapur delhi gurugram gurgaon
  noida ghaziabad faridabad kolkata howrah durgapur siliguri ahmedabad surat vadodara rajkot gandhinagar jaipur jodhpur udaipur kota lucknow kanpur varanasi agra meerut prayagraj bareilly aligarh bhopal indore
  gwalior jabalpur ujjain raipur bhilai ranchi jamshedpur dhanbad patna gaya bhubaneswar cuttack rourkela visakhapatnam vizag vijayawada guntur tirupati kakinada rajahmundry nellore kurnool anantapur kadapa warangal
  karimnagar nizamabad kochi cochin ernakulam thiruvananthapuram trivandrum kozhikode calicut thrissur kottayam kollam kannur palakkad goa panaji chandigarh mohali panchkula ludhiana amritsar jalandhar patiala shimla
  dehradun haridwar roorkee srinagar jammu guwahati shillong imphal agartala gangtok puducherry telangana karnataka kerala maharashtra gujarat rajasthan punjab haryana bihar odisha assam london manchester birmingham leeds
  glasgow edinburgh bristol dublin paris lyon berlin munich hamburg frankfurt cologne amsterdam rotterdam brussels zurich geneva vienna prague warsaw budapest madrid barcelona lisbon rome milan stockholm copenhagen oslo
  helsinki seattle austin dallas houston chicago boston atlanta miami denver phoenix philadelphia washington toronto vancouver montreal ottawa sydney melbourne brisbane perth auckland wellington singapore dubai doha
  riyadh jeddah muscat manama jakarta manila bangkok hanoi tokyo osaka seoul shanghai beijing taipei karachi lahore islamabad dhaka kathmandu colombo nairobi lagos abuja accra cairo johannesburg remote ireland france germany
  netherlands belgium switzerland austria poland spain portugal italy sweden denmark norway finland canada australia uae qatar kuwait oman bahrain malaysia indonesia philippines thailand vietnam japan china taiwan pakistan
  bangladesh nepal kenya nigeria ghana egypt brazil mexico argentina uk usa`.split(/\s+/),
);

const WAY_OF_WORKING = /\s*[·|(-]*\s*\b(?:on-?site|hybrid|remote)\b\)?\s*$/i;
const PARTS = /^\p{Lu}[\p{L}\p{M}.'’ -]{1,32}(?:,\s*\p{Lu}[\p{L}\p{M}.'’ -]{1,32}){1,3}$/u;

/** "Pune, Maharashtra, India · Hybrid" becomes "Pune, Maharashtra, India". */
export const withoutWayOfWorking = (text: string) => text.replace(WAY_OF_WORKING, "").trim();

export function isPlace(text: string): boolean {
  const plain = withoutWayOfWorking(text) || text.trim();
  if (!plain || plain.length > 80 || ROLE_WORDS.test(plain) || /[.!?:|@]$|\d{1,3}%/.test(plain)) return false;
  if (/^(?:greater\s+)?\p{Lu}[\p{L} .-]+\s(?:area|metropolitan area|metropolitan region|region|metroplex)$/iu.test(plain)) return true;
  const parts = plain.toLowerCase().split(/\s*,\s*/);
  if (parts.some((part) => PLACES.has(part) || /^(?:united (?:states|kingdom|arab emirates)|new (?:delhi|york|zealand)|navi mumbai|greater noida|andhra pradesh|uttar pradesh|madhya pradesh|himachal pradesh|tamil nadu|west bengal|san (?:francisco|diego|jose)|los angeles|abu dhabi|hong kong|kuala lumpur|cape town|south (?:africa|korea)|saudi arabia|sri lanka|mexico city|são paulo|sao paulo)$/.test(part))) return true;
  // Three parts with capitals and commas are a place. Two could also be a job title and a company.
  return PARTS.test(plain) && parts.length >= 3;
}

/** "Ahmedabad, Gujarat, India" becomes "Ahmedabad". */
export const cityOf = (place: string) =>
  withoutWayOfWorking(place)
    .split(",")[0]
    .replace(/^greater\s+|\s+(?:area|metropolitan area|metropolitan region|metroplex)$/gi, "")
    .trim();
