import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import * as THREE from "three";
import type { RouteLine } from "@/lib/lagos-voxel-mesher";

/** The vehicles and pedestrians that move through a voxel city. */

export type VehicleKind = "danfo" | "brt" | "car" | "ferry";

export interface VehicleInstance {
  mesh: THREE.Group;
  route: RouteLine;
  kind: VehicleKind;
  progress: number;
  speedMps: number;
  segLengths: number[];
  totalLen: number;
}

export interface PedestrianInstance {
  mesh: THREE.Group;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  leftArm: THREE.Mesh;
  rightArm: THREE.Mesh;
  route: RouteLine;
  label: string;
  progress: number;
  dirSign: 1 | -1;
  sideOffset: number;
  speedMps: number;
  stridePhase: number;
  segLengths: number[];
  totalLen: number;
}

/** Length of each segment of a route, and their sum, in metres on the ground plane. */
export function routeLengths(route: RouteLine): { segLengths: number[]; totalLen: number } {
  const segLengths: number[] = [];
  let totalLen = 0;
  for (let i = 0; i < route.pts.length - 1; i++) {
    const len = Math.hypot(route.pts[i + 1][0] - route.pts[i][0], route.pts[i + 1][2] - route.pts[i][2]);
    segLengths.push(len);
    totalLen += len;
  }
  return { segLengths, totalLen };
}

/** What the ride HUD calls a vehicle. */
export function vehicleLabel(kind: VehicleKind, isLagos: boolean, capital: string): string {
  if (kind === "danfo") return isLagos ? "Yellow Danfo" : `${capital} Transit`;
  if (kind === "brt") return "Metro BRT";
  if (kind === "ferry") return "River Ferry";
  return "City Car";
}

// Cache the rigid body once per livery. Coloured vertices let the wheels,
// glass, bumpers and panels share a single draw call for every vehicle.
const bodies = new Map<string, THREE.Mesh>();
export function buildVehicleMesh(kind: VehicleKind, isLagos: boolean): THREE.Group {
  const g = new THREE.Group();
  const bus = kind === "brt";
  const van = kind === "danfo";
  const boat = kind === "ferry";
  const paint = bus ? 0x1d70b8 : van ? (isLagos ? 0xf5b800 : 0x10b981) : boat ? 0xf4f7f8
    : [0xe4e4e7, 0xb94337, 0x334155, 0x277859, 0xd9aa67][Math.floor(Math.random()*5)];
  const length = bus ? 10.5 : boat ? 14 : van ? 5.4 : 4.4;
  const key = kind + paint;
  let body = bodies.get(key);
  if (!body) {
    const parts: THREE.BufferGeometry[] = [];
    function part(geo: THREE.BufferGeometry, color: number, x: number, y: number, z: number) {
      const tint = new THREE.Color(color);
      const data = new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count * 3), 3);
      for (let i = 0; i < data.count; i++) data.setXYZ(i, tint.r, tint.g, tint.b);
      geo.setAttribute("color", data);
      parts.push(geo.translate(x, y, z));
    }
    function box(color: number, x: number, y: number, z: number, w: number, h: number, d: number) {
      part(new THREE.BoxGeometry(w, h, d), color, x, y, z);
    }
    const glass = 0x244155, trim = 0x151d27;
    const w = boat ? 5.2 : bus ? 2.8 : van ? 2.5 : 2;
    const height = boat ? 1.4 : bus ? 1.97 : van ? 1.55 : 1;
    const roof = boat ? 3.2 : bus ? 3.32 : van ? 2.54 : 1.59;
    const span = boat ? 9.2 : bus || van ? length - .26 : 2.58;
    const cabin = boat ? 4.1 : w - .2;
    const count = boat ? 6 : bus ? 8 : van ? 4 : 2;
    box(paint, 0, (height+.24)/2, 0, w, height-.24, length);
    box(glass, 0, (roof+height)/2, -.09, cabin, roof-height, span);
    box(bus ? 0xe5e7eb : paint, 0, roof, -.09, cabin+.04, .135, span+.04);
    for (let i=0; i<=count; i++) box(paint, 0, (roof+height)/2, span*(i/count-.5)-.09, cabin+.025, roof-height, .092);
    if (van || bus) {
      box(bus ? 0xe5e7eb : (isLagos ? 0x121417 : 0xf8fafc), 0, height-.24, 0, w+.04, .28, length+.02);
      box(0xe4e6df, 0, roof+.13, -.81, w*.63, .17, span*.36);
    }
    for (const side of [-1, 1]) {
      box(trim, 0, .45, side*length/2, w*.94, .16, .12);
      if (!boat) {
        const radius = bus ? .53 : .36;
        for (const end of [-1,1]) {
          for (const hub of [false,true]) {
            const r = hub ? radius*.53 : radius;
            part(new THREE.CylinderGeometry(r,r,hub ? .33 : .31,10).rotateZ(Math.PI/2),
              hub ? 0xabb7bb : trim, side*(w/2-.085), radius, end*length*.33);
          }
        }
      }
    }
    body = new THREE.Mesh(mergeGeometries(parts), new THREE.MeshLambertMaterial({vertexColors:true}));
    bodies.set(key, body);
  }
  g.add(body.clone());
  const frontZ = length / 2 + .055;
  const lights = new THREE.Mesh(lightPair, headlight);
  lights.position.set(0, .8, frontZ);
  g.add(lights);
  if (!boat) {
    const tail = new THREE.Mesh(lightPair, tailLight);
    tail.position.set(0, .8, -frontZ);
    g.add(tail);
  }
  return g;
}

const lightPair = mergeGeometries([-1, 1].map(side =>
  new THREE.BoxGeometry(.37, .18, .07).translate(side*.72, 0, 0)));
const headlight = new THREE.MeshBasicMaterial({ color: 0xffefbf });
const tailLight = new THREE.MeshBasicMaterial({ color: 0xed3428 });

export const PEDESTRIAN_NAMES = [
  "Amina",
  "Chinedu",
  "Tunde",
  "Zainab",
  "Kelechi",
  "Sadiq",
  "Bisi",
  "Efe",
  "Ngozi",
  "Ibrahim",
  "Damilola",
  "Chukwuma",
  "Halima",
  "Uche",
  "Femi",
  "Musa",
];

export function buildPedestrianMesh(seed: number): {
  group: THREE.Group;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  leftArm: THREE.Mesh;
  rightArm: THREE.Mesh;
} {
  const group = new THREE.Group();
  const skinTones = [0x6d4730, 0x553421, 0x82573c, 0x452819];
  const shirtColors = [
    0xf4f4f5, // crisp white kaftan/shirt
    0xd96b27, // warm terracotta
    0x10b981, // emerald green
    0x2563eb, // indigo / adire blue
    0xeab308, // ochre gold
    0xec4899, // magenta
    0x0ea5e9, // sky blue
    0x334155, // slate
  ];
  const pantColors = [0x18181b, 0x1e293b, 0x3f3f46, 0x451a03, 0x27272a];

  const skinMat = new THREE.MeshLambertMaterial({
    color: skinTones[seed % skinTones.length],
  });
  const shirtMat = new THREE.MeshLambertMaterial({
    color: shirtColors[(seed * 3) % shirtColors.length],
  });
  const pantMat = new THREE.MeshLambertMaterial({
    color: pantColors[(seed * 7) % pantColors.length],
  });

  // Legs (pivot at hip y = 0.85)
  const legGeo = new THREE.BoxGeometry(0.26, 0.82, 0.28);
  legGeo.translate(0, -0.41, 0);
  const leftLeg = new THREE.Mesh(legGeo, pantMat);
  leftLeg.position.set(-0.17, 0.85, 0);
  leftLeg.castShadow = true;
  group.add(leftLeg);

  const rightLeg = new THREE.Mesh(legGeo, pantMat);
  rightLeg.position.set(0.17, 0.85, 0);
  rightLeg.castShadow = true;
  group.add(rightLeg);

  // Torso
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.88, 0.38), shirtMat);
  torso.position.set(0, 1.3, 0);
  torso.castShadow = true;
  group.add(torso);

  // Arms (pivot at shoulder y = 1.68)
  const armGeo = new THREE.BoxGeometry(0.22, 0.74, 0.24);
  armGeo.translate(0, -0.35, 0);
  const leftArm = new THREE.Mesh(armGeo, shirtMat);
  leftArm.position.set(-0.46, 1.68, 0);
  group.add(leftArm);

  const rightArm = new THREE.Mesh(armGeo, shirtMat);
  rightArm.position.set(0.46, 1.68, 0);
  group.add(rightArm);

  // Head
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.5), skinMat);
  head.position.set(0, 2.02, 0);
  head.castShadow = true;
  group.add(head);

  // Optional cap / headwrap on some pedestrians
  if (seed % 3 === 0) {
    const cap = new THREE.Mesh(
      new THREE.BoxGeometry(0.54, 0.18, 0.54),
      new THREE.MeshLambertMaterial({ color: shirtColors[(seed + 2) % shirtColors.length] })
    );
    cap.position.set(0, 2.3, 0);
    group.add(cap);
  }

  // Slightly larger invisible hit box for easy clicking in 3D view
  const hitBox = new THREE.Mesh(
    new THREE.BoxGeometry(1.8, 3.2, 1.8),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitBox.position.set(0, 1.4, 0);
  group.add(hitBox);

  // Scale cleanly so walking people read vividly at both street level and low city orbit
  group.scale.setScalar(1.35);

  return { group, leftLeg, rightLeg, leftArm, rightArm };
}

/** Position and heading at `dist` metres along a route, wrapping at the end. */
export function sampleRoutePoint(
  v: { route: RouteLine; segLengths: number[]; totalLen: number },
  dist: number,
  outPos: THREE.Vector3,
  outDir: THREE.Vector3
) {
  let d = ((dist % v.totalLen) + v.totalLen) % v.totalLen;
  const pts = v.route.pts;
  for (let i = 0; i < v.segLengths.length; i++) {
    const segLen = v.segLengths[i];
    if (d <= segLen || i === v.segLengths.length - 1) {
      const t = segLen > 0 ? d / segLen : 0;
      const p0 = pts[i];
      const p1 = pts[i + 1];
      outPos.set(
        p0[0] + (p1[0] - p0[0]) * t,
        p0[1] + (p1[1] - p0[1]) * t,
        p0[2] + (p1[2] - p0[2]) * t
      );
      outDir.set(p1[0] - p0[0], 0, p1[2] - p0[2]).normalize();
      return;
    }
    d -= segLen;
  }
}
