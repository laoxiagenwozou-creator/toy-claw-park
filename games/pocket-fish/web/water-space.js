// Z is measured in scene units, with the glass at zero and positive Z above water.
export const BED_Z = -7.8;
export const LURE_Z = [-0.95, -3.15, -6.15];
export const REFUGE = {x:0.43, y:0.36, z:-6.1};

export function windowSize(pixelWidth,pixelHeight) {
  const ratio=Math.max(1,pixelWidth)/Math.max(1,pixelHeight);
  const height=ratio>=1 ? 8.4 : 8.4/Math.sqrt(Math.max(.43,ratio));
  return {width:height*ratio,height};
}

const modelScales={shark:1.31,tuna:1.08,manta:1.18,koi:1.10,goldfish:.64,clownfish:.64};
export const modelScale=id=>modelScales[id] ?? 1;
const snouts={crab:.33,jellyfish:.22,sea_turtle:1.04,turtle:1.04,manta:.48};
export const snoutLength=id=>snouts[id] ?? .96;
