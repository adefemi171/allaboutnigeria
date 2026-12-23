// The box includes every occupied 2 km cell, including coastal islands.
export const FOV = 32;

interface Bounds {
  west: number;
  east: number;
  north: number;
  south: number;
}

export function countryBounds(regions: Bounds[]): Bounds {
  return {
    west: Math.min(...regions.map(r => r.west)), east: Math.max(...regions.map(r => r.east)),
    north: Math.min(...regions.map(r => r.north)), south: Math.max(...regions.map(r => r.south)),
  };
}

export function mapInsets(width: number, height: number) {
  const phone = width <= 720;
  if (height <= 500) {
    return { top: 125, bottom: phone ? 72 : 54, left: 18, right: 68 };
  }
  return { top: 180, bottom: phone ? 136 : 90, left: 16, right: phone ? 16 : 76 };
}

export function frameRegion(box: Bounds, width: number, height: number,
  inset: { top: number; bottom: number; left: number; right: number }) {
  const usableWidth = Math.max(100, width - inset.left - inset.right);
  const usableHeight = Math.max(100, height - inset.top - inset.bottom);
  const tilt = 15;
  const angle = tilt * Math.PI / 180;
  const depth = box.south - box.north;
  // The near (southern) edge is closer than the map centre. Fit the full
  // width even there, leaving headroom for the raised terrain and labels.
  const kmPerPixel = Math.max((box.east - box.west) / usableWidth,
    depth * Math.cos(angle) / usableHeight);
  const focal = height / (2 * Math.tan(FOV * Math.PI / 360));
  return {
    x: (box.west + box.east) / 2, z: (box.north + box.south) / 2,
    dist: focal * kmPerPixel + depth * Math.sin(angle) / 2 + 10,
    az: 0, tilt,
    shiftX: (inset.left - inset.right) / (2 * width),
    shiftY: (inset.top - inset.bottom) / (2 * height),
  };
}
