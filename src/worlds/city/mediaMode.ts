/** Which parts of the 3D city draw: over the photographic pictures only the live pieces do. */
export type CityLayers = {
  sky: boolean; skyline: boolean; streets: boolean; rooftops: boolean; traffic: boolean;
  rain: boolean; lab: boolean; multiverse: boolean; hero: boolean; webs: boolean; portal: boolean;
};

export function cityLayers(media: boolean): CityLayers {
  const world = !media;
  return {
    sky: world, skyline: world, streets: world, rooftops: world, traffic: world,
    rain: true, lab: true, multiverse: true, hero: true, webs: true, portal: true,
  };
}
