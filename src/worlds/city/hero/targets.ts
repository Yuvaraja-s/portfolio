const CITY = ["skyline", "rooftops", "streets"];
const LAB = ["lab"];

/** The named scene groups a web can stick to in each set (0 the city, 1 the lab, 2 the multiverse). */
export function webTargets(set: 0 | 1 | 2): string[] {
  return set === 0 ? CITY : set === 1 ? LAB : [];
}
