/** Which parts of the 3D city draw: over the photographic pictures only the live pieces do. */
export type CityLayers = {
  sky: boolean; skyline: boolean; streets: boolean; rooftops: boolean; traffic: boolean;
  rain: boolean; lab: boolean; multiverse: boolean; hero: boolean; webs: boolean; portal: boolean;
  /** The lab's walls, scan sheet, conduit and furniture: the chapter 3 video has its own room. */
  labRoom: boolean;
  /** The multiverse's sky dome: the chapter 4 video's rift is the backdrop instead. */
  multiverseSky: boolean;
};

export function cityLayers(media: boolean): CityLayers {
  const world = !media;
  return {
    sky: world, skyline: world, streets: world, rooftops: world, traffic: world,
    rain: true, lab: true, multiverse: true, hero: true, webs: true, portal: true,
    labRoom: world, multiverseSky: world,
  };
}
