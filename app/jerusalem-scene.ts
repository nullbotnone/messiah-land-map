import * as THREE from 'three';
import { cityGround, streetLevel, distanceToPath, platformToWorld, FIRST_WALL, SECOND_WALL, GATES, PILGRIM_ROAD, PLATFORM, JERUSALEM_BOUNDS, insidePolygon, type Point } from './jerusalem-data';

const stone = new THREE.Color('#d5c7a7');
const darkStone = new THREE.Color('#a69a7f');
const gold = new THREE.Color('#c5a35d');

export function buildJerusalemScene() {
  const root = new THREE.Group();
  const housing = new THREE.Group();
  const walls = new THREE.Group();
  const roads = new THREE.Group();
  const landmarks = new THREE.Group();
  root.add(housing, walls, roads, landmarks);
  const materials = new Map<string, THREE.MeshStandardMaterial>();
  const mat = (color: THREE.ColorRepresentation) => {
    const key = new THREE.Color(color).getHexString();
    if (!materials.has(key)) materials.set(key, new THREE.MeshStandardMaterial({ color, roughness: 0.95 }));
    return materials.get(key)!;
  };
  const boxGeometry = new THREE.BoxGeometry(1, 1, 1);
  const columnGeometry = new THREE.CylinderGeometry(1, 1.12, 1, 8);
  const treeGeometry = new THREE.IcosahedronGeometry(1, 1);
  const coneGeometry = new THREE.ConeGeometry(1, 1, 12);
  function box(parent: THREE.Object3D, x: number, y: number, z: number, w: number, h: number, d: number, color: THREE.ColorRepresentation = stone, rotY = 0) {
    const mesh = new THREE.Mesh(boxGeometry, mat(color));
    mesh.position.set(x, y + h / 2, z);
    mesh.scale.set(w, h, d);
    mesh.rotation.y = rotY;
    parent.add(mesh);
    return mesh;
  }
  /** An arch cut into the bottom of a closed outline. A hole touching the
   * outer boundary is invalid for triangulation; trace the intrados instead.
   * Span follows local x, passage follows z, and rise is the actual rise. */
  function archWall(parent: THREE.Object3D, x: number, y: number, z: number, span: number, rise: number, height: number, depth: number, color: THREE.ColorRepresentation = darkStone, rotY = 0, thickness = 2.4) {
    const outer = new THREE.Shape();
    const half = span / 2 + thickness;
    const spring = height - rise - 1.4;
    if (spring < 0) throw new Error('Arch needs room for its crown masonry');
    outer.moveTo(-half, 0); outer.lineTo(-span / 2, 0);
    outer.lineTo(-span / 2, spring);
    for (let i = 0; i <= 32; i++) {
      const a = Math.PI * (1 - i / 32);
      outer.lineTo(Math.cos(a) * span / 2, spring + Math.sin(a) * rise);
    }
    outer.lineTo(span / 2, 0); outer.lineTo(half, 0);
    outer.lineTo(half, height); outer.lineTo(-half, height); outer.closePath();
    const geometry = new THREE.ExtrudeGeometry(outer, { depth, bevelEnabled: false, curveSegments: 24 });
    geometry.translate(0, 0, -depth / 2);
    const mesh = new THREE.Mesh(geometry, mat(color));
    mesh.userData.modelPart = 'arch';
    mesh.userData.opening = { span, rise, spring, depth, height };
    mesh.position.set(x, y, z); mesh.rotation.y = rotY;
    parent.add(mesh);
    return mesh;
  }
  function part(parent: THREE.Object3D, name: string) {
    const group = new THREE.Group(); group.name = name; parent.add(group); return group;
  }
  /** A supported staircase rising north (-z), optionally turned as a group.
   * Each tread starts at the foundation so the flight has no floating slices. */
  function stair(parent: THREE.Object3D, name: string, x: number, z: number, bottom: number, top: number, width: number, treads: number[], rotation = 0, foundation = 1) {
    const group = part(parent, name);
    group.position.set(x, 0, z); group.rotation.y = rotation;
    const length = treads.reduce((sum, d) => sum + d, 0);
    let cursor = length / 2;
    treads.forEach((d, i) => {
      const y = bottom + (top - bottom) * (i + 1) / treads.length;
      box(group, 0, bottom - foundation, cursor - d / 2, width, y - bottom + foundation, d, '#cabf9f');
      cursor -= d;
    });
    group.userData.flight = { bottom, top, length, width, steps: treads.length };
    return group;
  }
  /** Wall with real rectangular openings; spans x, thickness along z. */
  function gatedWall(parent: THREE.Object3D, x: number, y: number, z: number, width: number, height: number, depth: number, openings: number[], doorWidth = 5, doorHeight = 10, rotation = 0) {
    const group = part(parent, 'gated-wall');
    group.position.set(x, y, z); group.rotation.y = rotation;
    let edge = -width / 2;
    for (const centre of openings) {
      const left = centre - doorWidth / 2;
      if (left > edge) box(group, (edge + left) / 2, 0, 0, left - edge, height, depth);
      box(group, centre, doorHeight, 0, doorWidth, height - doorHeight, depth);
      edge = centre + doorWidth / 2;
    }
    if (edge < width / 2) box(group, (edge + width / 2) / 2, 0, 0, width / 2 - edge, height, depth);
    return group;
  }
  function instances(parent: THREE.Object3D, geometry: THREE.BufferGeometry, color: THREE.ColorRepresentation, transforms: number[][]) {
    const mesh = new THREE.InstancedMesh(geometry, mat(color), transforms.length);
    const dummy = new THREE.Object3D();
    transforms.forEach(([x, y, z, w, h, d, rotY], i) => {
      dummy.position.set(x, y, z); dummy.scale.set(w, h, d); dummy.rotation.y = rotY ?? 0; dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });
    parent.add(mesh);
    return mesh;
  }
  /** A run of columns carrying an entablature, between two points of a group.
   * Shafts are collected per group and drawn as one instanced mesh at the end. */
  const columnsBy = new Map<THREE.Object3D, number[][]>();
  function colonnade(parent: THREE.Object3D, x1: number, z1: number, x2: number, z2: number, y: number, height: number, spacing = 6, radius = 0.85, count?: number, beam: 'full' | 'inset' | 'none' = 'full') {
    if (!columnsBy.has(parent)) columnsBy.set(parent, []);
    const columns = columnsBy.get(parent)!;
    const length = Math.hypot(x2 - x1, z2 - z1);
    const n = count ? count - 1 : Math.max(1, Math.round(length / spacing));
    for (let i = 0; i <= n; i++) {
      const x = x1 + (x2 - x1) * i / n, z = z1 + (z2 - z1) * i / n;
      // Intersecting porticoes share the corner shaft and its capital.
      if (columns.some(([cx, cy, cz]) => Math.abs(cx - x) < 1e-6 && cy === y + height / 2 && Math.abs(cz - z) < 1e-6)) continue;
      columns.push([x, y + height / 2, z, radius, height, radius]);
      box(parent, x, y + height - 0.8, z, radius * 2.6, 1, radius * 2.6, '#c1b394');
    }
    if (beam === 'none') return;
    // At a T-junction the crossbeam ends at the face of the through beam.
    const span = beam === 'inset' ? length - radius * 3.6 : length + radius * 4;
    box(parent, (x1 + x2) / 2, y + height, (z1 + z2) / 2, radius * 3.6, 2.4, span, '#c0af8b', Math.atan2(x2 - x1, z2 - z1));
  }

  const bounds = JERUSALEM_BOUNDS;
  // Resolve the narrow western street terrace; a 12 m terrain cell is wider
  // than the street and interpolates a ridge straight through its paving.
  const samples = (min: number, max: number, count: number, near: number, far: number) => [...new Set([
    ...Array.from({ length: count + 1 }, (_, i) => min + (max - min) * i / count),
    ...Array.from({ length: Math.floor((far - near) / 2) + 1 }, (_, i) => near + i * 2),
  ])].sort((a, b) => a - b);
  const terrainXs = samples(bounds.west, bounds.east, 205, -220, 160);
  const terrainZs = [...new Set([...samples(bounds.north, bounds.south, 200, -70, 320),
    ...Array.from({ length: 51 }, (_, i) => 810 + i * 1.5),
    ...Array.from({ length: 61 }, (_, i) => -452 + i * 2),
  ])].sort((a, b) => a - b);
  const nx = terrainXs.length - 1, nz = terrainZs.length - 1;
  const terrain = new THREE.PlaneGeometry(bounds.east - bounds.west, bounds.south - bounds.north, nx, nz);
  terrain.rotateX(-Math.PI / 2);
  const pos = terrain.attributes.position;
  const colors = [];
  for (let i = 0; i < pos.count; i++) {
    const x = terrainXs[i % (nx + 1)];
    const z = terrainZs[Math.floor(i / (nx + 1))];
    const y = cityGround(x, z);
    pos.setXYZ(i, x, y, z);
    const patch = (Math.sin(x * 0.023 + z * 0.036) + Math.sin(x * 0.051 - z * 0.021)
      + Math.sin(x * 0.095 + 2 * Math.cos(z * 0.053))) * 0.048;
    const c = new THREE.Color('#555f3e').lerp(new THREE.Color('#ab956e'),
      THREE.MathUtils.clamp(0.15 + (y - 45) / 235 + patch, 0, 1));
    colors.push(c.r, c.g, c.b);
  }
  terrain.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  terrain.computeVertexNormals();
  const landMaterial = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.DoubleSide });
  const groundMesh = new THREE.Mesh(terrain, landMaterial);
  groundMesh.receiveShadow = true; root.add(groundMesh);
  // A thin slab beneath the relief makes the city read as an archaeological model.
  const PLINTH = -30;
  box(root, 125, -60, 225, 2750, 30, 2550, '#243c37');
  // The relief is a surface, so without a skirt down to the plinth you can see
  // straight in under the land at every edge. Close all four.
  const skirt: number[] = [];
  const edge = (ax: number, az: number, bx: number, bz: number) => {
    const ay = cityGround(ax, az), by = cityGround(bx, bz);
    skirt.push(ax, ay, az, bx, by, bz, bx, PLINTH, bz);
    skirt.push(ax, ay, az, bx, PLINTH, bz, ax, PLINTH, az);
  };
  for (let i = 0; i < nx; i++) {
    const x1 = terrainXs[i], x2 = terrainXs[i + 1];
    edge(x1, bounds.north, x2, bounds.north);
    edge(x1, bounds.south, x2, bounds.south);
  }
  for (let i = 0; i < nz; i++) {
    const z1 = terrainZs[i], z2 = terrainZs[i + 1];
    edge(bounds.west, z1, bounds.west, z2);
    edge(bounds.east, z1, bounds.east, z2);
  }
  const skirtGeometry = new THREE.BufferGeometry();
  skirtGeometry.setAttribute('position', new THREE.Float32BufferAttribute(skirt, 3));
  skirtGeometry.computeVertexNormals();
  root.add(new THREE.Mesh(skirtGeometry, new THREE.MeshStandardMaterial({ color: '#6f6a56', roughness: 1, side: THREE.DoubleSide })));

  const site = (id: string, parent: THREE.Object3D = landmarks) => {
    const group = new THREE.Group(); group.userData.siteId = id; parent.add(group); return group;
  };

  // ---- The Temple Mount, laid out in the turned frame of its own walls ------
  const mount = new THREE.Group();
  mount.position.set(PLATFORM.centre[0], 0, PLATFORM.centre[1]);
  mount.rotation.y = PLATFORM.angle;
  landmarks.add(mount);
  const c = Math.cos(PLATFORM.angle), s = Math.sin(PLATFORM.angle);
  const local = PLATFORM.corners.map(([x, z]) => {
    const dx = x - PLATFORM.centre[0], dz = z - PLATFORM.centre[1];
    return [dx * c - dz * s, dx * s + dz * c] as const;
  });
  const BASE = 70; // the retaining walls are carried well below the lowest ground
  const platformShape = new THREE.Shape(local.map(([x, z]) => new THREE.Vector2(x, z)));
  const platformGeometry = new THREE.ExtrudeGeometry(platformShape, { depth: PLATFORM.top - BASE, bevelEnabled: false });
  platformGeometry.rotateX(Math.PI / 2);
  platformGeometry.translate(0, PLATFORM.top, 0);
  const temple = site('temple', mount);
  // Set the western sanctuary chamber near the traditional anchor and
  // leave a lane between the eastern soreg and the outer portico.
  temple.position.x = -7;
  const royal = site('royal-stoa', mount);
  // ExtrudeGeometry uses local metres for its UVs. Alternate the joints in
  // successive courses and generate subtle colour variation without assets.
  const paving = new Uint8Array(256 * 256 * 4);
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
    const row = Math.floor(y / 32), tx = (x + row % 2 * 32) % 256;
    const block = (row * 17 + Math.floor(tx / 64) * 23) % 19;
    const joint = tx % 64 === 0 || y % 32 === 0;
    const shade = (joint ? 158 : 225) + block + (x * y % 11);
    const index = (y * 256 + x) * 4;
    paving.fill(shade, index, index + 3);
    paving[index + 3] = 255;
  }
  const masonry = new THREE.DataTexture(paving, 256, 256);
  masonry.wrapS = masonry.wrapT = THREE.RepeatWrapping;
  masonry.repeat.set(1 / 10, 1 / 10);
  masonry.minFilter = THREE.LinearMipmapLinearFilter;
  masonry.magFilter = THREE.LinearFilter;
  masonry.generateMipmaps = true;
  masonry.needsUpdate = true;
  mount.add(new THREE.Mesh(platformGeometry, [
    new THREE.MeshStandardMaterial({ color: '#dfd2b6', map: masonry, roughness: 1 }),
    new THREE.MeshStandardMaterial({ color: '#c2af91', map: masonry, roughness: 1 }),
  ]));
  // Double porticoes round the outer court; the eastern one is Solomon's Portico.
  const SOUTH = 240;
  const WEST = local[3][0], EAST = local[2][0]; // where the south wall meets the side walls
  /** The quad drawn in by d on every side: offset each edge along its inward
   * normal and intersect the neighbours, so corners stay on the walls' own lines. */
  function inset(d: number) {
    return local.map((_, i) => {
      const lines = [(i + 3) % 4, i].map((e) => {
        const [ax, az] = local[e], [bx, bz] = local[(e + 1) % 4];
        const len = Math.hypot(bx - ax, bz - az);
        const nx = -(bz - az) / len, nz = (bx - ax) / len; // inward: the quad runs clockwise
        return { px: ax + nx * d, pz: az + nz * d, dx: bx - ax, dz: bz - az };
      });
      const [u, v] = lines;
      const t = ((v.px - u.px) * v.dz - (v.pz - u.pz) * v.dx) / (u.dx * v.dz - u.dz * v.dx);
      return [u.px + u.dx * t, u.pz + u.dz * t] as const;
    });
  }
  // A single mitred outline follows the skew corners of the north,
  // east and west porticoes. Separate rectangular runs overlap at each turn.
  function porticoBand(offset: number, width: number, y: number, height: number, color: string) {
    const run = (d: number) => {
      const [nw, ne, se, sw] = inset(d);
      return [[sw[0], SOUTH - 36], nw, ne, [se[0], SOUTH - 36]];
    };
    const outline = [...run(offset - width / 2), ...run(offset + width / 2).reverse()];
    const shape = new THREE.Shape(outline.map(([x, z]) => new THREE.Vector2(x, z)));
    const geometry = new THREE.ExtrudeGeometry(shape, { depth: height, bevelEnabled: false });
    geometry.rotateX(Math.PI / 2);
    geometry.translate(0, y + height, 0);
    mount.add(new THREE.Mesh(geometry, mat(color)));
  }
  for (const d of [10, 24]) {
    const [nw, ne, se, sw] = inset(d);
    const shafts = (a: Point, b: Point) =>
      colonnade(mount, a[0], a[1], b[0], b[1], PLATFORM.top, 12.5, 6, 0.85, undefined, 'none');
    shafts(nw, ne);
    shafts(nw, [sw[0], SOUTH - 36]);
    shafts(ne, [se[0], SOUTH - 36]);
    porticoBand(d, 3.06, PLATFORM.top + 12.5, 2.4, '#c0af8b');
  }
  porticoBand(17, 20, PLATFORM.top + 14.9, 1.6, '#cbbb9a');
  // Josephus Ant. 15.413–416: 162 Corinthian columns, three aisles in a
  // 1:1.5:1 ratio, with the SOUTHERN row engaged in the wall. His 27-foot
  // shafts do not run the full height of the 100-foot central nave.
  const stoa = part(royal, 'royal-basilica');
  const stoaX = (WEST + EAST) / 2, stoaWidth = EAST - WEST - 6;
  const rows = [SOUTH - 2.5, SOUTH - 11.9, SOUTH - 26, SOUTH - 35.4];
  rows.forEach((z, i) => {
    // 40/41/41/40 is a schematic distribution of the literary total.
    colonnade(stoa, WEST + 4, z, EAST - 4, z, PLATFORM.top, 8.2, 7, 0.85, i === 0 || i === 3 ? 40 : 41);
    box(stoa, stoaX, PLATFORM.top + 10.6, z, stoaWidth, 4.4, i === 0 ? 1.2 : 1.8, '#b9a785');
  });
  box(stoa, stoaX, PLATFORM.top, SOUTH - 1, stoaWidth, 15, 1.8);
  // Clerestory masonry and windows support the raised roof continuously.
  for (const z of [rows[1], rows[2]]) {
    box(stoa, stoaX, PLATFORM.top + 15, z, stoaWidth, 5, 1.8);
    for (let i = 0; i <= 40; i++) box(stoa, WEST + 4 + (EAST - WEST - 8) * i / 40, PLATFORM.top + 20, z, 2.4, 8.8, 1.8);
    box(stoa, stoaX, PLATFORM.top + 28.8, z, stoaWidth, 1.2, 1.8);
  }
  box(stoa, stoaX, PLATFORM.top + 30, (rows[1] + rows[2]) / 2, stoaWidth, 1.1, 16, '#bba37c');
  for (const [a, b] of [[rows[0] + 0.9, rows[1] + 0.9], [rows[2] - 0.9, rows[3] - 0.9]]) {
    box(stoa, stoaX, PLATFORM.top + 15, (a + b) / 2, stoaWidth + 0.8, 1, a - b, '#c5b593');
  }

  // ---- The inner precinct, in cubits ---------------------------------------
  // Mishnah Middot measures the whole enclosure, and every number below is its
  // own: the court 187 × 135, the Court of the Women 135 square with four
  // 40-cubit corner chambers, the altar 32 square with a 32 × 16 ramp, the
  // sanctuary 100 × 100 × 100 — narrow behind and broad in front, "resembling
  // a lion". A Herodian royal cubit is taken as 0.50 m.
  //
  // The precinct climbs as you go in, half a cubit at a time: twelve steps from
  // the outer court to the chel, fifteen more from the Court of the Women to
  // the court itself, twelve again from the court up to the porch — ten metres
  // in all, which is what "going up to the house of the Lord" is made of.
  const cu = (n: number) => n * 0.5;
  const court = { west: -41.9, east: 51.6, north: -37, south: 30.5 };
  const axis = (court.north + court.south) / 2;
  const women = { west: court.east, east: court.east + cu(135) };
  // "All the steps in the Temple were half a cubit high with a tread of half a
  // cubit" — twelve of them to the chel, fifteen to the court, twelve to the
  // porch: six, seven and a half and six cubits, nearly ten metres in all.
  const rise = cu(0.5);
  const outerFloor = PLATFORM.top;
  const chelFloor = outerFloor + 12 * rise;
  const courtFloor = chelFloor + 15 * rise;
  // Middot 2.6, R. Eliezer b. Jacob's raised priestly court: one cubit,
  // followed by three half-cubit steps. Keep the whole western floor raised.
  const priestFloor = courtFloor + cu(2.5);
  const porchFloor = priestFloor + 12 * rise;
  // The chel is ten cubits wide all round the precinct, and the soreg stands at
  // its edge: ten handbreadths high, with the thirteen breaches the Greek kings
  // made in it and the priests repaired.
  const chel = { west: court.west - cu(10), east: women.east + cu(10), north: court.north - cu(10), south: court.south + cu(10) };
  // Each tread wraps the previous one. The north/south runs own the corners.
  for (let i = 0; i < 12; i++) {
    const out = (i + 0.5) * rise, y = chelFloor - (i + 1) * rise;
    box(temple, chel.east + out, y, axis, cu(0.5), rise, chel.south - chel.north + 2 * i * rise, '#c8bfa6');
    box(temple, chel.west - out, y, axis, cu(0.5), rise, chel.south - chel.north + 2 * i * rise, '#c8bfa6');
    for (const z of [chel.north - out, chel.south + out]) {
      box(temple, (chel.west + chel.east) / 2, y, z, chel.east - chel.west + 2 * (i + 1) * rise, rise, cu(0.5), '#c8bfa6');
    }
  }
  box(temple, (chel.west + chel.east) / 2, outerFloor, axis, chel.east - chel.west, chelFloor - outerFloor, chel.south - chel.north, '#cfc6ae');
  // Soreg outside the chel and its steps, ten handbreadths (Middot 2.3).
  // Josephus gives three cubits instead; the UI records the disagreement.
  const soreg = part(temple, 'soreg');
  for (const z of [chel.north - 3.6, chel.south + 3.6]) {
    const width = chel.east - chel.west + 7.2;
    for (let i = 0; i < 7; i++) box(soreg, chel.west - 3.6 + width * (i + 0.5) / 7, outerFloor, z, width / 7 - 2.5, cu(10 / 6), 0.35, '#b6a98a');
  }
  for (const x of [chel.west - 3.6, chel.east + 3.6]) {
    for (const sign of [-1, 1]) box(soreg, x, outerFloor, axis + sign * 24, 0.35, cu(10 / 6), 36, '#b6a98a');
  }

  // The Court of the Women, with four unroofed chambers forty cubits square in
  // its corners — Nazirites, wood, those with skin disease, oil — the balcony
  // added so the women could look on from above, and the thirteen shofar chests.
  // The chel slab already carries this court at exactly chelFloor.
  for (const z of [court.north, court.south]) box(temple, (women.west + women.east) / 2, chelFloor, z, women.east - women.west - 3, cu(20), 3, '#cdc4ab');
  gatedWall(temple, women.east, chelFloor, axis, court.south - court.north, cu(24), 3, [0], cu(10), cu(20), Math.PI / 2).name = 'women-east-gate';
  for (const x of [women.west + cu(20) + 2.1, women.east - cu(20) - 2.1]) {
    for (const z of [court.north + cu(20) + 2.1, court.south - cu(20) - 2.1]) {
      for (const [dx, dz, w, d] of [[0, -cu(20), cu(40) + 1.2, 1.2], [0, cu(20), cu(40) + 1.2, 1.2], [-cu(20), 0, 1.2, cu(40) - 1.2], [cu(20), 0, 1.2, cu(40) - 1.2]]) {
        box(temple, x + dx, chelFloor, z + dz, w, cu(14), d, '#c9c0a7');
      }
    }
  }
  for (const z of [court.north + 4, court.south - 4]) box(temple, (women.west + women.east) / 2, chelFloor + cu(12), z, women.east - women.west - 8, 1.2, 3.4, '#c1b79b');
  for (let i = 0; i < 13; i++) box(temple, women.west + 17 + i * 3.4, chelFloor, axis + 6, 0.8, 1.2, 0.8, '#b2a385');

  // Fifteen steps climb from the Court of the Women to the Nicanor Gate, "not
  // rectangular but circular like the half of a threshing floor", bulging east
  // into the court; the Levites sang the Songs of Ascents standing on them.
  const stepGeometry = new THREE.CylinderGeometry(1, 1, 1, 26, 1, false, -Math.PI / 2, Math.PI);
  for (let i = 0; i < 15; i++) {
    const mesh = new THREE.Mesh(stepGeometry, mat('#cabf9f'));
    mesh.position.set(court.east, chelFloor + i * rise + rise / 2, axis);
    mesh.scale.set(cu(24) - i * cu(0.5), rise, cu(24) - i * cu(0.5));
    mesh.rotation.y = Math.PI / 2;
    temple.add(mesh);
  }

  // The court itself, walled and gated: four gates on the south, four on the
  // north, and on the east the Nicanor Gate, whose bronze doors were kept when
  // all the others were replaced with gold.
  box(temple, (court.west + court.east) / 2, chelFloor, axis, court.east - court.west, courtFloor - chelFloor, court.south - court.north, '#c7bea1');
  for (const z of [court.north, court.south]) gatedWall(temple, (court.west + court.east) / 2, courtFloor, z, court.east - court.west - 3, cu(24), 3, [-32, -10, 12, 34]);
  box(temple, court.west, courtFloor, axis, 3, cu(22), court.south - court.north, '#cdc4ab');
  gatedWall(temple, court.east, courtFloor, axis, court.south - court.north, cu(24), 3, [0], cu(10), cu(20), Math.PI / 2).name = 'nicanor-gate';
  for (const dz of [-2.9, 2.9]) box(temple, court.east + 1.725, courtFloor, axis + dz, 0.45, cu(20), 0.7, gold);
  for (const dz of [-cu(12), cu(12)]) box(temple, court.east + 2.2, courtFloor, axis + dz, 1.4, cu(18), cu(9), '#8a6a2e');

  // Eleven cubits for Israel, then a dais of three half-cubit steps lifting the
  // Court of the Priests two and a half cubits above it.
  const daisEast = court.east - cu(11), daisWest = daisEast - cu(2);
  box(temple, daisEast - 0.125, courtFloor, axis, 0.25, cu(1), court.south - court.north - 3);
  for (let i = 0; i < 3; i++) box(temple, daisEast - 0.375 - i * 0.25, courtFloor, axis, 0.25, cu(1.5 + i * 0.5), court.south - court.north - 3);
  box(temple, (court.west + 1.5 + daisWest) / 2, courtFloor, axis, daisWest - court.west - 1.5, priestFloor - courtFloor, court.south - court.north - 3).name = 'priest-floor';

  // Six chambers open off the court: salt, parvah and the washers' chamber on
  // the north; the wood chamber, the chamber of the exile with its cistern, and
  // the Chamber of Hewn Stone where the Sanhedrin judged the priesthood.
  // Schematic shallow rooms within the wall zone; do not obstruct the porch,
  // the altar ramp or the working area north of the altar.
  for (const [z, d] of [[court.north + 3.5, 1], [court.south - 3.5, -1]] as const) {
    for (let i = 0; i < 3; i++) {
      const x = -26 + i * 22;
      box(temple, x, priestFloor, z, 10, 7, 4, '#c4bb9e');
      box(temple, x, priestFloor + 7, z, 10.4, 0.6, 4.4, '#b3a887');
      box(temple, x, priestFloor, z + d * 2.075, 2, 4, 0.15, '#4a4437');
    }
  }

  // The altar of unhewn stone, thirty-two cubits square, rising by foundation
  // and surround to the horns, with the ramp on its south side, the laver a
  // little south of the line between porch and altar, and north of it the place
  // of slaughtering: twenty-four rings, eight tables, eight dwarf pillars.
  const altar = { x: 32.6, z: axis };
  const altarGroup = part(temple, 'altar');
  box(altarGroup, altar.x, priestFloor, altar.z, cu(32), cu(1), cu(32), '#c0b596');
  box(altarGroup, altar.x, priestFloor + cu(1), altar.z, cu(30), cu(5), cu(30), '#bcb191');
  box(altarGroup, altar.x, priestFloor + cu(6), altar.z, cu(28), cu(3), cu(28), '#b8ac8d');
  for (const dx of [-cu(13), cu(13)]) for (const dz of [-cu(13), cu(13)]) {
    box(altarGroup, altar.x + dx, priestFloor + cu(9), altar.z + dz, cu(2), cu(1), cu(2), '#c8bda0');
  }
  box(altarGroup, altar.x, priestFloor + cu(9), altar.z, cu(24), cu(0.3), cu(24), '#6b5a46');
  // A continuous 32 × 16-cubit ramp, never steps (Middot 3.3; Exodus 20.26).
  const rampSection = new THREE.Shape();
  rampSection.moveTo(0, 0); rampSection.lineTo(16, 0); rampSection.lineTo(0, 4.5); rampSection.closePath();
  const rampGeometry = new THREE.ExtrudeGeometry(rampSection, { depth: 8, bevelEnabled: false });
  rampGeometry.rotateY(-Math.PI / 2);
  const ramp = new THREE.Mesh(rampGeometry, mat('#bdb293'));
  ramp.name = 'altar-ramp'; ramp.position.set(altar.x + 4, priestFloor, altar.z + 7);
  temple.add(ramp);
  box(temple, altar.x - cu(21), priestFloor, altar.z + cu(25), cu(4), cu(4), cu(4), '#9aa79a');
  const slaughter = { pillars: court.north + cu(8), tables: court.north + cu(12), rings: court.north + cu(16) };
  for (let row = 0; row < 6; row++) for (let k = 0; k < 4; k++) {
    box(temple, altar.x - cu(9) + k * cu(6), priestFloor, slaughter.rings + row * 2.4, cu(1.6), 0.2, cu(1.6), '#6f6a55');
  }
  for (let i = 0; i < 8; i++) box(temple, altar.x - cu(13) + i * cu(3.6), priestFloor, slaughter.tables, cu(2.4), cu(1.6), cu(5), '#d2cab4');
  for (let i = 0; i < 8; i++) box(temple, altar.x - cu(13) + i * cu(3.6), priestFloor, slaughter.pillars, cu(1.2), cu(8), cu(1.2), '#b0a68a');
  box(temple, altar.x - cu(0.4), priestFloor + cu(8), slaughter.pillars, cu(27), cu(0.8), cu(1.4), '#7b6a4a');


  // The sanctuary. A hundred cubits each way: the porch a hundred wide and a
  // hundred high, the body behind it seventy wide, thirty-eight cells in three
  // storeys round the north, west and south, and the Hekhal and its upper
  // chamber rising through them to the roof.
  const porch = { east: 13.6, west: 5.6 };
  const body = { east: porch.west, west: -36.4 };
  // Twelve risers within the 22-cubit porch-to-altar interval (Middot 3.6,
  // 5.1). Landing distribution is schematic; it must not run into the altar.
  const porchTreads = Array.from({ length: 12 }, (_, i) => 0.5 + (i === 3 || i === 7 ? 1.5 : i === 11 ? 2 : 0));
  stair(temple, 'porch-steps', porch.east + cu(11), axis, priestFloor, porchFloor, cu(40), porchTreads, Math.PI / 2);
  const cells = { x: (body.east + body.west) / 2, w: body.east - body.west };
  const sanctuary = part(temple, 'sanctuary');
  box(sanctuary, cells.x, priestFloor, axis, cells.w, porchFloor - priestFloor, cu(70), '#e4dbc4');
  box(sanctuary, (porch.east + porch.west) / 2, priestFloor, axis, porch.east - porch.west, porchFloor - priestFloor, cu(100), '#e4dbc4');
  // The porch is an open recess with two massive wings and a high lintel.
  // A dark rectangle pasted onto a solid tower cannot convey that depth.
  for (const sign of [-1, 1]) box(sanctuary, (porch.east + porch.west) / 2, porchFloor, axis + sign * 15, porch.east - porch.west, cu(100), 20, '#efe7d4');
  box(sanctuary, (porch.east + porch.west) / 2, porchFloor + cu(40), axis, porch.east - porch.west, cu(60), cu(20), '#efe7d4');
  box(temple, cells.x, porchFloor, axis, cells.w, cu(40), cu(70), '#eae2ce');
  box(temple, cells.x - 0.25, porchFloor + cu(40), axis, cells.w + 0.5, cu(3), cu(70) + 1, '#d8cfb6'); // guttering over the cells
  // Three storeys of cells: 15 each north/south and eight west (Middot 4.3).
  for (let level = 0; level < 3; level++) {
    for (const sign of [-1, 1]) {
      box(temple, cells.x, porchFloor + (level + 1) * 6.4, axis + sign * 17.6, cells.w - 0.5, 0.35, 0.45, '#b9ad94');
      for (let i = 0; i < 5; i++) box(temple, body.west + 4 + i * 8, porchFloor + 2 + level * 6.4, axis + sign * 17.55, 1.2, 2, 0.12, '#6d624e');
    }
    for (let i = 0; i < (level === 2 ? 2 : 3); i++) box(temple, body.west - 0.05, porchFloor + 2 + level * 6.4, axis + (i - (level === 2 ? 0.5 : 1)) * 8, 0.12, 2, 1.2, '#6d624e');
  }
  box(temple, cells.x + 3, porchFloor + cu(43), axis, cells.w - 6, cu(57), cu(32), '#efe7d4');
  box(temple, cells.x + 2.5, porchFloor + cu(100), axis, cells.w - 6, cu(3), cu(33), '#e2d9c0'); // the parapet
  box(temple, (porch.east + porch.west) / 2, porchFloor + cu(100), axis, porch.east - porch.west + 1, cu(3), cu(101), '#e2d9c0');
  // War 5.222–224. The extent of individual gold plates and mouldings
  // is an illustration. Leave the recess open all the way to the lintel.
  for (const side of [-1, 1]) {
    box(sanctuary, porch.east + 0.08, porchFloor, axis + side * 15, 0.16, 50, 20, '#dda441');
    for (const offset of [5.7, 13.5, 23.6]) {
      box(sanctuary, porch.east + 0.32, porchFloor + 0.5, axis + side * offset, 0.65, 45, 1.1, '#f1ca72');
    }
    for (const dz of [7.5, 11, 16, 19, 22]) {
      box(sanctuary, porch.east + 0.22, porchFloor, axis + side * dz, 0.12, 48, 0.12, '#ad7828');
    }
  }
  box(sanctuary, porch.east + 0.08, porchFloor + 20, axis, 0.16, 30, 10, '#dda441');
  for (const y of [22.5, 44, 46.5, 49]) {
    box(sanctuary, porch.east + 0.5, porchFloor + y, axis, 1.3, 0.9, 50.6, '#f1c366');
  }
  // Golden spikes along the roofs, so that no bird should settle on the house.
  const spikes: number[][] = [];
  for (let i = 0; i < 24; i++) {
    spikes.push([porch.east - 0.5, porchFloor + cu(103), axis - cu(48) + i * 2.1, 0.2, cu(1), 0.2]);
    spikes.push([cells.x + 3, porchFloor + cu(103), axis - cu(15) + i * 0.65, 0.2, cu(1), 0.2]);
  }
  instances(temple, coneGeometry, gold, spikes);
  // The porch stands open — Josephus hangs a golden vine with clusters the
  // height of a man over it — and the doorway of the Hekhal behind it is twenty
  // cubits high and ten broad, with its four doors.
  box(temple, porch.east + 0.76, porchFloor + cu(40), axis, 1.2, cu(5), cu(26), gold);
  for (let i = -6; i <= 6; i++) {
    const dz = i * 0.94;
    box(temple, porch.east + 1.45, porchFloor + 21 + Math.sin(i * 1.8) * 0.5, axis + dz, 0.24, 0.4, 0.94, '#f8d775');
    if (i % 2 === 0) for (let j = 0; j < 3; j++) {
      const grape = new THREE.Mesh(treeGeometry, mat('#e5ac38'));
      grape.position.set(porch.east + 1.52, porchFloor + 20.8 + Math.sin(i * 1.8) * 0.5 - j * 0.48, axis + dz);
      grape.scale.setScalar(0.5 - j * 0.1); temple.add(grape);
    }
  }
  box(temple, porch.west + 0.2, porchFloor, axis, 0.25, cu(20), cu(10), '#4a4029');

  // Small low-poly figures give the courts a human scale without pretending to
  // reconstruct individual people. They stay on the documented floor levels:
  // worshippers in the Court of the Women and Israelite court, and priests or
  // attendants around the raised court and the altar service area.
  const people = part(temple, 'sanctuary-people');
  const personBodyGeometry = new THREE.ConeGeometry(0.72, 1, 6);
  const personHeadGeometry = new THREE.SphereGeometry(1, 6, 4);
  const bodyTransforms = new Map<string, number[][]>();
  const headTransforms: number[][] = [];
  const person = (x: number, z: number, floor: number, robe: string, rotation = 0) => {
    const body = bodyTransforms.get(robe) ?? [];
    body.push([x, floor + 1.25, z, 1, 2.5, 1, rotation]);
    bodyTransforms.set(robe, body);
    headTransforms.push([x, floor + 2.8, z, 0.48, 0.48, 0.48, rotation]);
  };
  const womenPeople: [number, number][] = [
    [65, -24], [78, -24], [91, -24], [104, -24],
    [65, 23], [80, 23], [95, 23], [109, 23],
    [61, -8], [61, 8], [74, -8], [88, 10], [101, -8], [112, 8],
  ];
  womenPeople.forEach(([x, z], i) => person(x, z, chelFloor, i % 3 === 0 ? '#8e806c' : i % 3 === 1 ? '#697a78' : '#a38c6d', i % 2 ? Math.PI : 0));
  const courtPeople: [number, number][] = [
    [-31, -23], [-18, -23], [-5, -23], [9, -23],
    [-31, 20], [-18, 20], [-5, 20], [9, 20],
    [-27, -7], [-14, 6], [0, -7], [14, 8],
  ];
  courtPeople.forEach(([x, z], i) => person(x, z, courtFloor, i % 2 ? '#7c7161' : '#9a8569', i % 2 ? Math.PI : 0));
  const priestPeople: [number, number][] = [
    [20, -13], [20, 7], [44, -14], [44, 10],
    [24, -27], [35, -27], [42, -27], [18, 13],
  ];
  priestPeople.forEach(([x, z], i) => person(x, z, priestFloor, i % 2 ? '#b7a27e' : '#6c7771', i % 2 ? Math.PI : 0));
  for (const [robe, transforms] of bodyTransforms) instances(people, personBodyGeometry, robe, transforms);
  instances(people, personHeadGeometry, '#8a6f59', headTransforms);

  // Separate southern approaches: the broad excavated flight belongs to the
  // Double Gate. The narrower Triple Gate approach is schematic. The doors
  // are below the esplanade and lead to internal rising passages.
  for (const [x, width, doors, name] of [[-67, 64, 2, 'double'], [38, 28, 3, 'triple']] as const) {
    const treads = Array.from({ length: 30 }, (_, i) => i % 2 ? 0.45 : 0.9);
    const length = treads.reduce((sum, d) => sum + d, 0);
    const foot = cityGround(...platformToWorld(x, SOUTH + 3 + length)) + 0.3;
    const threshold = foot + 6.6;
    stair(royal, `${name}-gate-steps`, x, SOUTH + 3 + length / 2, foot, threshold, width, treads);
    box(royal, x, foot - 1, SOUTH + 1.5, width, threshold - foot + 1, 3).name = `${name}-gate-landing`;
    box(royal, x, foot - 1, SOUTH + 4.25 + length, width, 1, 2.5);
    for (let i = 0; i < doors; i++) {
      const gx = x + (i - (doors - 1) / 2) * 5;
      // Recessed portal facade at the actual wall face; interiors are hidden
      // by the platform solid, not represented as archaeological cutaways.
      box(royal, gx, threshold, SOUTH + 0.36, 3.6, 5, 0.15, '#38362c');
      for (const side of [-1, 1]) box(royal, gx + side * 2.1, threshold, SOUTH + 0.65, 0.6, 5, 0.65);
      box(royal, gx, threshold + 5, SOUTH + 0.65, 4.8, 0.6, 0.65);
    }
  }

  // The west wall is slightly skew even within the mount's rotated frame.
  const westAt = (z: number) => local[0][0] + (local[3][0] - local[0][0]) * (z - local[0][1]) / (local[3][1] - local[0][1]);
  const westAngle = -Math.atan2(local[3][0] - local[0][0], local[3][1] - local[0][1]);
  const westFrame = (id: string, z: number) => {
    const group = site(id, mount);
    group.position.set(westAt(z), 0, z); group.rotation.y = westAngle;
    return group;
  };
  // Robinson: northbound stair WEST of the street, turning EAST over the
  // main arch. Mazar's plan has smaller vaults to the SOUTH, not to the west.
  const robinson = westFrame('robinson', 228);
  const rStreet = cityGround(...platformToWorld(westAt(228) - 6.4, 228)) + 0.3;
  const landingTop = PLATFORM.top - 4;
  const rDeck = landingTop - 1;
  archWall(robinson, -6.4, rStreet, 0, 12.8, 6.4, rDeck - rStreet, 15.2, darkStone, 0, 1.8).name = 'robinson-main-arch';
  box(robinson, -6.4, rDeck, 0, 16.4, 1, 15.2).name = 'robinson-overpass';
  // West landing and a 35 m supported ascending flight on transverse vaults.
  const stairX = -20.4, flightStart = 43, flightEnd = 7.6;
  const stairFoot = cityGround(...platformToWorld(westAt(228) + stairX, 228 + flightStart)) + 0.3;
  const stairFloor = (z: number) => stairFoot + (landingTop - stairFoot) * (flightStart - z) / (flightStart - flightEnd);
  const vaultTop = (z: number) => stairFloor(z + 2.9) - 0.85;
  const nSteps = Math.ceil((landingTop - stairFoot) / 0.24);
  const stepDepth = (flightStart - flightEnd) / nSteps;
  const stairDeck = part(robinson, 'robinson-south-flight');
  for (let i = 0; i < nSteps; i++) {
    const z = flightStart - (i + 0.5) * stepDepth;
    const bayZ = 10.2 + Math.max(0, Math.min(5, Math.round((z - 10.2) / 5.8))) * 5.8;
    const base = Math.max(stairFoot - 1, vaultTop(bayZ));
    box(stairDeck, stairX, base, z, 11.6, stairFloor(z - stepDepth / 2) - base, stepDepth);
  }
  // Parapets follow the stairs without sealing the transverse vault openings.
  for (const x of [stairX - 5.8, stairX + 5.8]) {
    for (let i = 0; i < nSteps; i++) {
      const z = flightStart - (i + 0.5) * stepDepth;
      box(robinson, x, stairFloor(z - stepDepth / 2), z, 0.55, 0.9, stepDepth, darkStone);
    }
  }
  for (let i = 0; i < 6; i++) {
    const z = 10.2 + i * 5.8;
    const h = vaultTop(z) - stairFoot;
    if (h >= 3.5) archWall(robinson, stairX, stairFoot, z, 4, 2, h, 11.6, darkStone, Math.PI / 2, 0.9);
    else if (h > 0) box(robinson, stairX, stairFoot - 1, z, 11.4, h + 1, 5.8, darkStone);
  }
  box(robinson, stairX, stairFoot - 1, 0, 11.6, landingTop - stairFoot + 1, 15.2);
  stair(robinson, 'robinson-east-flight', -9.1, 0, landingTop, PLATFORM.top, 13, Array(17).fill(18.2 / 17), -Math.PI / 2, 0);
  // Shop recesses on the eastern face of the west pier leave the street open.
  for (const z of [-5, 0, 5]) box(robinson, -14.5, rStreet, z, 0.12, 3.6, 2.8, '#494537');

  // Regev et al. 2020: 7.4 m northern phase, widened south to 14.8 m in
  // AD 30–60. For c. AD 30 choose the earlier phase. The western bays are
  // conjectural, not the surviving two-row later Roman Great Causeway.
  const wilson = westFrame('wilson', 76.3);
  const wStreet = cityGround(...platformToWorld(westAt(76.3) - 6.4, 76.3)) + 0.3;
  const deckBottom = PLATFORM.top - 1;
  archWall(wilson, -6.4, wStreet, 0, 12.8, 6.4, deckBottom - wStreet, 7.4, darkStone, 0, 1.8).name = 'wilson-main-arch';
  let abutment = -100;
  while (abutment > -150 && cityGround(...platformToWorld(westAt(76.3) + abutment, 76.3)) < PLATFORM.top - 1) abutment -= 2;
  // Bays share piers and stop at the continuous bridge soffit.
  for (let x = -21.4; x > abutment + 4; x -= 11) {
    const base = cityGround(...platformToWorld(westAt(76.3) + x, 76.3)) - 1;
    const height = deckBottom - base;
    if (height > 6) archWall(wilson, x, base, 0, 7.4, 3.7, height, 7.4, darkStone, 0, 1.8);
    else if (height > 0) box(wilson, x, base, 0, 11, height, 7.4, darkStone);
  }
  box(wilson, abutment / 2, deckBottom, 0, -abutment, 1, 7.4).name = 'wilson-deck';
  for (const z of [-3.5, 3.5]) box(wilson, (abutment + 1.8) / 2, PLATFORM.top, z, 1.8 - abutment, 1, 0.45);
  // A low, terrain-supported plaza indicates the uncertain Xystus location.
  // No invented enclosing walls or confidently positioned council chamber.
  const xystus = part(wilson, 'xystus');
  for (let x = abutment - 40; x < abutment; x += 4) for (let z = -16; z < 20; z += 4) {
    const y = Math.max(PLATFORM.top, cityGround(...platformToWorld(westAt(76.3) + x + 2, 76.3 + z + 2)) + 0.2);
    box(xystus, x + 2, y - 3, z + 2, 4, 3, 4, '#bcb59e');
  }

  // ---- Districts, fortifications and pools --------------------------------

  // Battlements and narrow lights are schematic. The heights below include
  // the crown, so the parapets do not add another storey to the literary totals.
  function tower(parent: THREE.Object3D, x: number, z: number, base: number, width: number, height: number, solid: number) {
    const top = base + height, half = width / 2;
    box(parent, x, base, z, width, solid, width, '#b7a37c');
    box(parent, x, base + solid, z, width - 0.6, height - solid - 1.5, width - 0.6, '#dacbae');
    box(parent, x, base + solid - 0.4, z, width + 0.4, 0.5, width + 0.4);
    box(parent, x, top - 2, z, width + 0.6, 0.75, width + 0.6);
    const n = Math.round(width / 2.5);
    for (let side = 0; side < 4; side++) {
      const face = part(parent, 'tower-face');
      face.position.set(x, 0, z); face.rotation.y = side * Math.PI / 2;
      box(face, 0, top - 1.25, half - 0.4, side % 2 ? width - 1.6 : width, 0.5, 0.8);
      for (let i = 0; i < n; i++) box(face, (i + 0.5) * width / n - half, top - 0.75, half - 0.4, 0.7, 0.75, 0.8);
      for (let y = top - 6; y > base + solid; y -= 5) {
        for (let i = -1; i <= 1; i++) box(face, i * width * 0.24, y, half - 0.3, 0.8, 1.9, 0.12, '#554b3b');
      }
    }
  }

  // War 5.238–243. Set the south facade on the scarp at the NW corner.
  const antonia = site('antonia', mount);
  const fortFloor = 158, ax = -92, az = -273;
  box(antonia, ax, 122, az, 120, fortFloor - 122, 45, '#ab9878');
  for (const side of [-1, 1]) {
    const z = az + side * 18;
    box(antonia, ax, fortFloor, z, 92, 19, 9);
    box(antonia, ax, fortFloor + 19, z, 92, 1, 10, '#bba17b');
    for (let i = -10; i <= 10; i++) {
      for (const h of [7, 13]) box(antonia, ax + i * 4.2, fortFloor + h, z + side * 4.5, 1, 2.4, 0.15, '#655944');
    }
    for (const end of [-1, 1]) {
      const corner = part(antonia, 'antonia-tower');
      tower(corner, ax + end * 53, az + side * 16, fortFloor, 14, end > 0 && side > 0 ? 35 : 25, 12);
    }
  }
  box(antonia, ax, fortFloor, az, 10, 19, 27);
  box(antonia, ax, fortFloor + 19, az, 10, 1, 26);
  for (const x of [ax - 53, ax + 53]) box(antonia, x, fortFloor, az, 10, 20, 18);
  for (const x of [ax - 26, ax + 26]) {
    box(antonia, x, fortFloor, az, 42, 0.3, 18, '#c7b694');
    for (const z of [az - 10, az + 10]) colonnade(antonia, x - 19, z, x + 19, z, fortFloor, 8, 4.8, 0.55);
  }
  // Struthion reservoir, north of the fortress.
  box(antonia, ax, 135, -304, 54, 21, 16, '#b5a888');
  box(antonia, ax, 156, -304, 52, 0.12, 14, '#477b7a');

  // War 5.163–181 and Peleg-Barkat (2019). A hypothetical arrangement
  // within the previous approximate precinct, with a supported level terrace.
  const palace = site('palace');
  const py = 181, px = -710;
  box(palace, px, 145, 338.5, 128, py - 146, 297, '#b4a080');
  box(palace, px, py - 1, 338.75, 129, 1, 297.5, '#ded0b2');
  for (const side of [-1, 1]) {
    const x = px + side * 62;
    box(palace, x, py, 337, 4, cu(30), 300);
    for (const z of [205, 270, 335, 400, 465]) {
      box(palace, x, py - 2, z, 10, 20, 10);
      box(palace, x, py + 18, z, 11, 1, 11, '#c6b391');
    }
    // Suites on the long sides overlook two garden courts.
    for (const z of [271, 403]) {
      box(palace, px + side * 50, py, z, 18, 12, 94);
      box(palace, px + side * 50, py + 12, z, 19, 1, 96, '#b09070');
      colonnade(palace, px + side * 35, z - 47, px + side * 35, z + 47, py, 8, 5, 0.6);
      box(palace, px + side * 38, py + 10.4, z, 9, 0.8, 96, '#c1a27f');
    }
  }
  for (const z of [205, 337, 469]) {
    gatedWall(palace, px, py, z, 116, 15, z === 205 ? 30 : 34, [0], 7, 9);
    box(palace, px, py + 15, z, 117, 1, 35, '#af8964');
    box(palace, px, py + 16, z, 55, 4, 24);
    box(palace, px, py + 20, z, 57, 1, 26, '#c19972');
    for (const side of [-1, 1]) {
      for (let i = -9; i <= 9; i++) {
        if (Math.abs(i) > 0) box(palace, px + i * 5.5, py + 8, z + side * (z === 205 ? 15 : 17), 1.8, 4, 0.2, '#604b39');
      }
    }
  }
  const gardenTrees: number[][] = [];
  for (const z of [271, 403]) {
    box(palace, px, py, z, 62, 0.15, 85, '#82915b');
    box(palace, px, py + 0.15, z, 16, 0.45, 62, '#ebe0c3');
    box(palace, px, py + 0.6, z, 14, 0.08, 60, '#448487');
    for (const side of [-1, 1]) {
      box(palace, px + side * 14, py + 0.15, z, 4, 0.2, 85);
      box(palace, px + side * 19, py + 0.15, z, 1.4, 0.15, 78, '#598680');
      colonnade(palace, px - 35, z + side * 45, px + 35, z + side * 45, py, 8, 5, 0.6, undefined, 'inset');
      box(palace, px, py + 10.4, z + side * 47, 67, 0.8, 7, '#c1a27f');
      for (let i = -4; i <= 4; i++) {
        const x = px + side * 25;
        box(palace, x, py + 0.15, z + i * 9, 0.85, 3.85, 0.85, '#6e583e');
        gardenTrees.push([x, py + 6, z + i * 9, 3.8, 4.7, 3.8]);
      }
    }
  }
  instances(palace, treeGeometry, '#47643d', gardenTrees);
  // Whiston, War 5.171 reads 50 cubits for Mariamne (other texts give 55).
  const hippicus = part(palace, 'hippicus'), phasael = part(palace, 'phasael'), mariamne = part(palace, 'mariamne');
  tower(hippicus, -767, 180, py, cu(25), cu(80), cu(30 + 20));
  tower(mariamne, -654, 180, py, cu(20), cu(50), cu(20));
  box(phasael, px, py, 180, 20, 20, 20, '#b7a37c');
  for (const side of [-9, 9]) {
    colonnade(phasael, px - 9, 180 + side, px + 9, 180 + side, py + 20, 4.5, 3, 0.48);
    colonnade(phasael, px + side, 174, px + side, 186, py + 20, 4.5, 3, 0.48);
  }
  box(phasael, px, py + 25, 180, 20, 2, 20);
  tower(phasael, px, 180, py + 27, 15, 18, 2);
  box(palace, px, 155, 180, 127, py - 155, 20, '#b4a080');
  // Level basins recessed into the terrain. Water levels are illustrative.
  const siloam = site('siloam');
  // The unexcavated extent and number of exposed courses are interpretive.
  // Extrude continuous U-shaped treads so the corners share the same mitres.
  function basinLayer(top: number, inset: number, depth: number, color: string) {
    const bank = new THREE.Shape();
    const edge = (d: number) => {
      const north = 34 - d * (1 + 8 / 54), south = 26 - d;
      return [[-south, 27], [-north, -27 + d], [north, -27 + d], [south, 27]];
    };
    const outline = edge(inset);
    if (depth) outline.push(...edge(inset + depth).reverse());
    bank.setFromPoints(outline.map(([x, z]) => new THREE.Vector2(x, z)));
    bank.closePath();
    const shape = new THREE.ExtrudeGeometry(bank, { depth: top - 28, bevelEnabled: false });
    shape.rotateX(Math.PI / 2);
    const layer = new THREE.Mesh(shape, mat(color));
    layer.position.set(-26, top, 843); siloam.add(layer);
  }
  basinLayer(42.45, 0.18, 0, '#418182');
  let setback = 0;
  for (let i = 0; i < 15; i++) {
    const depth = i === 4 || i === 9 ? 1.62 : 0.42;
    basinLayer(46.05 - i * 0.25, setback, depth, i % 5 === 4 ? '#ebdbb8' : '#d5c3a1');
    setback += depth;
  }
  box(siloam, -26, 28, 870, 53, 18, 1.5);
  const bethesda = site('bethesda');
  const by = 146;
  const bathRun = 16 * 0.63;
  for (const [a, b] of [[-437.5, -397], [-389, -342.5 - bathRun]]) {
    box(bethesda, 73, 141.3, (a + b) / 2, 53, 0.8, b - a, '#3f7a7b');
  }
  for (const z of [-440, -393, -340]) {
    box(bethesda, 73, 132, z, 62, by - 132, z === -393 ? 8 : 5);
    colonnade(bethesda, 44, z, 102, z, by, 7, 5, 0.85, undefined, 'inset');
    box(bethesda, 73, by + 9.4, z, 65, 0.8, 8, '#b69870');
  }
  for (const x of [44, 102]) {
    // Terminate the side walls and eaves at each cross-wall.
    for (const [a, b] of [[-437.5, -397], [-389, -342.5]]) {
      box(bethesda, x, 132, (a + b) / 2, 5, by - 132, b - a);
    }
    // Make the divider a column station on both long sides.
    colonnade(bethesda, x, -440, x, -393, by, 7, 5, 0.85, undefined, 'none');
    colonnade(bethesda, x, -393, x, -340, by, 7, 5, 0.85, undefined, 'none');
    box(bethesda, x, by + 7, -390, 3.06, 2.4, 103.4, '#c0af8b');
    for (const [a, b] of [[-436, -397], [-389, -344]]) {
      box(bethesda, x, by + 9.4, (a + b) / 2, 7, 0.8, b - a, '#b69870');
    }
  }
  stair(bethesda, 'bethesda-descent', 73, -342.5 - bathRun / 2, 142, by, 53, Array(16).fill(0.63), Math.PI);
  const reservoirs = new THREE.Group(); root.add(reservoirs);
  for (const [x, z, w, d] of [[-654, -83, 73, 44], [-864, 649, 100, 40]]) {
    const y = Math.max(...[-1, 1].flatMap(a => [-1, 1].map(b => cityGround(x + a * w / 2, z + b * d / 2))));
    box(reservoirs, x, y - 26, z, w + 4, 27, d + 4, '#b6ac90');
    box(reservoirs, x, y + 1, z, w, 0.2, d, '#427371');
  }

  // A schematic cutaway of the Palatial Mansion. The upper, western
  // reception wing and the lower eastern service rooms follow the slope.
  const upper = site('upper');
  upper.position.set(-290, 156, 292);
  box(upper, 0, -13, 0, 25, 8, 24, '#b69e77');
  box(upper, -8.5, -5, 0, 8, 5, 24, '#dfcda6');
  box(upper, 0.75, -5, 0, 10.5, 5, 12, '#dfcda6');
  box(upper, -8.5, 0, 0, 8, 6.4, 24, '#e6d6b3');
  box(upper, -8.5, 6.4, 0, 8.6, 0.5, 24.6, '#c4a67e');
  for (const z of [-9, 9]) {
    box(upper, 4, -5, z, 17, 9.6, 6, '#dcceaf');
    box(upper, 4, 4.6, z, 17.4, 0.4, 6.4, '#c4a67e');
  }
  for (const z of [-4, 0, 4]) {
    box(upper, -4.45, 0, z, 0.1, 3.4, 1.6, '#523f31');
    box(upper, -4.38, 3.4, z, 0.26, 0.4, 2.2, '#af5136');
  }
  for (let x = -4; x <= 5; x++) for (let z = -6; z < 6; z++) {
    box(upper, x + 0.5, 0, z + 0.5, 0.97, 0.08, 0.97, '#ece0c5');
  }
  stair(upper, 'mansion-stair', 8.5, 3, -5, 0, 3.6, Array(20).fill(0.25), Math.PI / 2);
  for (const z of [-5.8, 5.8]) {
    box(upper, 9, -5, z, 1.4, 2.7, 0.4, '#493b2d');
    for (const x of [-1.5, 3]) box(upper, x, 0.08, z, 1.5, 2.72, 0.4, '#584334');
  }
  box(upper, 9, -5, -2, 5, 0.5, 4, '#428080');
  box(upper, 12, -5, 0, 1, 6, 12);
  // Akeldama: the rock face on the Hinnom's southern slope, honeycombed with
  // first-century burial chambers.
  const hinnom = site('hinnom');
  for (let i = 0; i < 5; i++) {
    const x = -400 + i * 36, z = 1105 + i * 12;
    const y = cityGround(x, z);
    box(hinnom, x, y - 9, z, 34, 11, 16, '#ab a1 89'.replaceAll(' ', ''));
    box(hinnom, x, y - 3.5, z - 7.5, 3, 3.4, 3, '#3d382c');
  }

  // Quarries and rock-cut tombs in the open ground of Bezetha, north of the wall.
  const bezetha = site('bezetha');
  for (let i = 0; i < 4; i++) {
    const x = -330 + i * 60, z = -505 + (i % 2) * 60;
    const y = cityGround(x, z);
    box(bezetha, x, y - 7, z, 42, 8, 34, '#b5ab8f');
    box(bezetha, x - 14, y + 1, z, 6, 2.5, 10, '#c3b998');
  }

  // The Gihon spring house, and the Siloam channel below the eastern slope.
  const gihon = site('gihon');
  const spring = cityGround(135, 528);
  box(gihon, 135, spring - 6, 528, 26, 9, 22, '#ac a2 88'.replaceAll(' ', ''));
  box(gihon, 135, spring + 3, 523, 15, 7, 3, '#bdb191');
  for (const dx of [-11, 11]) box(gihon, 135 + dx, spring + 3, 528, 7, 11, 9, '#b0a487');
  box(gihon, 135, spring + 3.2, 528, 9, 0.6, 7, '#3f6f70'); // the basin the spring fills
  // Hezekiah's tunnel runs underground from here to Siloam, so nothing of it
  // belongs on the surface; only its mouth is built.
  box(gihon, 148, spring - 1, 534, 5, 3.6, 6, '#3d382c');

  // Zissu & Abadi (2024), pp. 368–371. The paired engaged columns
  // of the freestanding monuments differ from the open burial portico.
  const tombs = site('kidron-tombs');
  function memorial(x: number, z: number, y: number, size: number) {
    const half = size / 2;
    box(tombs, x, y - 4, z, size, 10, size, '#b8a684');
    const shafts = [];
    for (const sign of [-1, 1]) {
      for (const dx of [-half, -half / 3, half / 3, half]) {
        shafts.push([x + dx, y + 3, z + sign * half, 0.34, 5, 0.34]);
        if (Math.abs(dx) < half) shafts.push([x + sign * half, y + 3, z + dx, 0.34, 5, 0.34]);
      }
      box(tombs, x, y + 5.5, z + sign * half, size + 0.8, 0.4, 0.8);
      box(tombs, x + sign * half, y + 5.5, z, 0.8, 0.4, size - 0.8);
    }
    instances(tombs, columnGeometry, stone, shafts);
    box(tombs, x, y + 6, z, size + 0.5, 1, size + 0.5, '#c8b18b');
    box(tombs, x, y + 7, z, size + 1.2, 0.45, size + 1.2);
  }
  const ay = cityGround(331, 83);
  memorial(331, 83, ay, 7);
  box(tombs, 331, ay + 7.45, 83, 6.6, 1.55, 6.6);
  const profile = [[3.2, 9], [3.2, 12], [3.45, 12.2], [3.45, 12.6],
    [2.3, 14], [1.5, 15.4], [0.85, 17], [0.55, 18.7], [1, 19.6], [0, 19.8]];
  const crown = new THREE.Mesh(new THREE.LatheGeometry(profile.map(([r, h]) => new THREE.Vector2(r, h)), 24), mat(stone));
  crown.position.set(331, ay, 83); tombs.add(crown);
  const hy = cityGround(336, 118);
  box(tombs, 340, hy - 6, 118, 6, 17, 17, '#af9e80');
  box(tombs, 334.75, hy - 6, 118, 4.5, 6, 14);
  for (const z of [112, 124]) box(tombs, 334.75, hy, z, 4.5, 5, 2, '#b6a586');
  box(tombs, 337, hy, 118, 0.2, 3, 1.5, '#423b31');
  colonnade(tombs, 333, 116, 333, 120, hy, 5, 4, 0.56, 2, 'none');
  box(tombs, 334.75, hy + 5, 118, 4.5, 6, 14, '#bdab8a');
  box(tombs, 332, hy + 5, 118, 0.4, 0.7, 14);
  const zy = cityGround(337, 130);
  for (let i = 0; i < 3; i++) box(tombs, 337, i === 0 ? zy - 3 : zy + i * 0.3, 130, 8 - i * 0.65, i === 0 ? 3.3 : 0.3, 8 - i * 0.65);
  memorial(337, 130, zy + 0.9, 5.6);
  const pyramid = new THREE.Mesh(new THREE.ConeGeometry(4.8, 5, 4), mat('#bfb393'));
  pyramid.position.set(337, zy + 10.85, 130); pyramid.rotation.y = Math.PI / 4;
  tombs.add(pyramid);

  // Golgotha: a spur left standing in an abandoned quarry, with rock-cut tombs
  // in the face across the garden.
  const golgotha = site('golgotha');
  const gy = cityGround(-528, -30);
  // The quarry floor, the faces left standing round it, the spur of poor stone
  // the quarrymen walked away from, and the tomb chambers cut into the west face.
  box(golgotha, -528, gy - 1.2, -30, 58, 1.2, 56, '#bfb69b');
  for (const [dx, dz, w, d] of [[0, -29, 62, 5], [-31.5, 0.75, 5, 54.5], [31.5, 0.75, 5, 54.5]]) {
    box(golgotha, -528 + dx, gy - 1, -30 + dz, w, 6.5, d, '#b0a68b');
  }
  const spur = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 0), mat('#a8a089'));
  spur.position.set(-524, gy + 4, -26); spur.scale.set(6, 9, 5.5); spur.rotation.y = 0.6;
  golgotha.add(spur);
  box(golgotha, -552, gy, -44, 9, 9, 30, '#b0a68b'); // the west face, with its tombs
  for (const dz of [-52, -40]) {
    box(golgotha, -548, gy + 1, dz, 2.5, 3.6, 3.2, '#3a352a');
    box(golgotha, -546, gy + 1, dz + 3, 1.2, 3.4, 3.4, '#9c9480'); // the stone rolled aside
  }
  const gardenTrunks = [], gardenLeaves = [];
  for (let i = 0; i < 9; i++) {
    const x = -528 + (i % 3 - 1) * 17 + (i % 2) * 5, z = -12 + Math.floor(i / 3) * 13;
    const y = cityGround(x, z);
    gardenTrunks.push([x, y + 2.5, z, 0.9, 5, 0.9]);
    gardenLeaves.push([x, y + 6.5, z, 5.5, 4, 5.5]);
  }
  instances(golgotha, columnGeometry, '#665d43', gardenTrunks);
  instances(golgotha, treeGeometry, '#57704b', gardenLeaves);

  // ---- Walls, gates and the stepped street --------------------------------
  // A square end at a bend leaves a wedge on one side and overlaps
  // the next block on the other. Cut both ends on the angle bisector.
  function joinSlope(path: Point[], index: number, bearing: number) {
    if (index < 1 || index >= path.length) return 0;
    const [ax, az] = path[index - 1], [bx, bz] = path[index];
    const slope = Math.tan((Math.atan2(bx - ax, bz - az) - bearing) / 2);
    return Math.abs(slope) < 1e-6 ? 0 : slope;
  }
  function course(parent: THREE.Group, x: number, y: number, z: number, width: number, height: number,
    length: number, color: string, bearing: number, start: number, end: number) {
    if (!start && !end) {
      box(parent, x, y, z, width, height, length, color, bearing);
      return;
    }
    const w = width / 2, d = length / 2;
    const shape = new THREE.Shape();
    shape.moveTo(-w, -d + w * start);
    shape.lineTo(w, -d - w * start);
    shape.lineTo(w, d - w * end);
    shape.lineTo(-w, d + w * end);
    shape.closePath();
    const geometry = new THREE.ExtrudeGeometry(shape, { depth: height, bevelEnabled: false });
    geometry.rotateX(Math.PI / 2);
    const mesh = new THREE.Mesh(geometry, mat(color));
    mesh.position.set(x, y + height, z);
    mesh.rotation.y = bearing;
    parent.add(mesh);
  }
  // Where the outline follows the enclosure, the retaining walls already are the
  // city wall; drawing a second one on the esplanade's edge would be a fiction.
  const enclosure = [...PLATFORM.corners, PLATFORM.corners[0]];
  const onEnclosure = (x: number, z: number) => distanceToPath(x, z, enclosure) < 15;
  const gateAt = (x: number, z: number) => GATES.find(g => g.x === x && g.z === z);
  function wallPath(points: Point[], inferred: boolean) {
    for (let i = 1; i < points.length; i++) {
      const [ax, az] = points[i - 1], [bx, bz] = points[i];
      if (onEnclosure(ax, az) && onEnclosure(bx, bz)) continue;
      if (ax === -767 && bx === -654) continue; // palace towers
      const length = Math.hypot(bx - ax, bz - az);
      const rot = Math.atan2(bx - ax, bz - az);
      const start = gateAt(ax, az) ? 10 : 0;
      // Stop the reconstructed northern arm at the bridge approach.
      // A wall across the street here would seal the excavated passage.
      const end = bx === -102 && bz === 104 ? length - 24 : gateAt(bx, bz) ? length - 10 : length;
      const n = Math.ceil((end - start) / 14), run = (end - start) / n;
      const at = (m: number) => [ax + (bx - ax) * m / length, az + (bz - az) * m / length] as const;
      for (let j = 0; j < n; j++) {
        if (inferred && j % 4 === 2) continue;
        const d = start + j * run;
        const [x, z] = at(d + run / 2);
        const high = Math.max(cityGround(...at(d)), cityGround(...at(d + run)));
        const crown = high + 11, y = cityGround(x, z) - 7;
        const block = inferred ? '#ad956c' : '#c9b591';
        const from = j === 0 && !start && !onEnclosure(ax, az) ? joinSlope(points, i - 1, rot) : 0;
        const to = j === n - 1 && end === length ? joinSlope(points, i + 1, rot) : 0;
        course(walls, x, y, z, 5, crown - y, run, block, rot, from, to);
        course(walls, x, crown, z, 5.4, 0.5, run, '#ddcba6', rot, from, to);
        for (let k = 0; k < 5; k++) {
          const [mx, mz] = at(d + (k + 0.5) * run / 5);
          for (const side of [-2, 2]) box(walls, mx + side * Math.cos(rot), crown + 0.5, mz - side * Math.sin(rot), 1, 1, 1.35, block, rot);
        }
        // Interval and tower placement are approximate. Keep the gate
        // passages and the three distinct palace towers free.
        if (j % (inferred ? 4 : 5) === 0 && d > 12 && length - d > 18) {
          box(walls, x, y - 1, z, 10, crown + 6 - y, 10, block, rot);
          box(walls, x, crown + 5, z, 11, 0.8, 11, '#dfcfae', rot);
          for (const side of [-1, 1]) for (let k = -2; k <= 2; k++) {
            const dx = side * 4.7, dz = k * 2.25;
            box(walls, x + dx * Math.cos(rot) + dz * Math.sin(rot), crown + 5.8, z - dx * Math.sin(rot) + dz * Math.cos(rot), 1.1, 1.1, 1.2, block, rot);
          }
        }
      }
    }
  }
  wallPath(FIRST_WALL, false); wallPath(SECOND_WALL, true);
  for (const gate of GATES) {
    const index = FIRST_WALL.findIndex(([x, z]) => x === gate.x && z === gate.z);
    const [ax, az] = FIRST_WALL[index - 1], [bx, bz] = FIRST_WALL[index + 1];
    const passage = part(walls, 'gate-' + gate.id);
    passage.position.set(gate.x, cityGround(gate.x, gate.z), gate.z);
    passage.rotation.y = Math.atan2(az - bz, bx - ax);
    archWall(passage, 0, -6, 0, gate.w * 0.55, gate.w * 0.275, 19, 8, stone);
    for (const side of [-1, 1]) {
      const x = side * (gate.w * 0.275 + 5);
      box(passage, x, -8, 0, 10, 26, 15);
      box(passage, x, 18, 0, 10.8, 1, 15.8, '#c2aa86');
      for (const z of [-7, 7]) for (const dx of [-4, -1.33, 1.33, 4]) box(passage, x + dx, 19, z, 1.4, 1.3, 1.4);
    }
  }

  // Excavation L1000. Place the street podium on the east edge of a
  // 5 m tread. The adjoining treads expose two risers north and four south.
  const podium = site('podium', roads);
  const podiumX = -62 - 18 * (700 - 623) / 140;
  podium.position.set(podiumX, streetLevel(623), 623);
  podium.rotation.y = Math.atan2(18, 140);
  for (let i = 0; i < 4; i++) {
    const w = 0.90 + Math.min(i, 3) * 0.34;
    const north = -0.675 - Math.min(i, 2) * 0.34;
    const south = 0.675 + i * 0.34;
    const edge = i === 3 ? 1.35 : north;
    box(podium, 4.05 - w / 2, 0.5 - i * 0.25, (south + edge) / 2, w, 0.25, south - edge,
      i % 2 ? '#c6917d' : '#d6a28c').name = 'podium-slab-' + i;
  }
  // Paving touches different levels on each side of the stepped base.
  const halfTread = 2.5 * Math.hypot(1, 18 / 140);
  const northEdge = 0.675 + 2 * 0.34;
  box(podium, 3.08, 0, -(northEdge + halfTread) / 2, 1.94, 0.25, halfTread - northEdge, '#dfcdaa');
  box(podium, 1.2, -0.13, 0, 0.53, 0.15, 0.60, '#948567').name = 'drain-cover';
  box(podium, 4.45, -1, 0, 0.8, 3.5, 15, '#b19b78');
  for (let i = 1; i < PILGRIM_ROAD.length; i++) {
    const [ax, az] = PILGRIM_ROAD[i - 1], [bx, bz] = PILGRIM_ROAD[i];
    const length = Math.hypot(bx - ax, bz - az);
    const rot = Math.atan2(bx - ax, bz - az);
    // Break the run at the measured section so its paving lands exactly
    // at the level of the podium. Elsewhere limit individual risers.
    const cuts = i === 2 ? [az, 635.5, 610.5, bz] : [az, bz];
    for (let k = 1; k < cuts.length; k++) {
      const south = cuts[k - 1], north = cuts[k];
      const measured = south === 635.5;
      const rise = streetLevel(north) - streetLevel(south);
      const n = measured ? 5 : Math.ceil(Math.max((south - north) / 3.5, i <= 6 ? rise / 0.22 : 0));
      const depth = (south - north) / n;
      for (let j = 0; j < n; j++) {
        const z = south - (j + 0.5) * depth, x = ax + (bx - ax) * (z - az) / (bz - az);
        const top = i <= 6 ? streetLevel(z) : cityGround(x, z) + 0.24;
        if (measured && j === 2) {
          box(podium, 0, -3, (1.35 - halfTread) / 2, 8.1, 3, halfTread + 1.35, '#e0cda7');
          box(podium, 0, -3, (1.35 + halfTread) / 2, 8.1, 2.75, halfTread - 1.35, '#e7d9bc');
          continue;
        }
        const from = j === 0 && south === az ? joinSlope(PILGRIM_ROAD, i - 1, rot) : 0;
        const to = j === n - 1 && north === bz ? joinSlope(PILGRIM_ROAD, i + 1, rot) : 0;
        course(roads, x, top - 3, z, 8.1, 3, depth * length / (az - bz),
          j % 2 ? '#e7d9bc' : '#e0cda7', rot, from, to);
      }
    }
  }
  // Courtyard houses sit on stepped foundations. Group adjoining plots
  // along a common bearing, leaving lanes and the excavated sites clear.
  let seed = 30;
  const random = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
  const northQuarter: Point[] = [...SECOND_WALL, [-102, 104], [-250, 130]];
  const houses: number[][] = [], plaster: THREE.Color[] = [];
  const palette = ['#dfcca9', '#e6d9bb', '#c4b497', '#cdbc9d', '#d9c6a4'].map(c => new THREE.Color(c));
  const roofs = ['#b89873', '#b89f7e', '#cdb795', '#d4b995'].map(c => new THREE.Color(c));
  const openings = new THREE.Color('#584936');
  let houseCount = 0;
  for (let row = 0, z = -545; z < 950; row++, z += 23 + random() * 3) {
    const shift = random() * 19;
    for (let x = -810 + shift; x < 220; x += 22 + random() * 4) {
      const hx = x + random() * 1.4, hz = z + random() * 1.4 + Math.sin(x * 0.024 + row * 0.3) * 5;
      const inCity = insidePolygon(hx, hz, FIRST_WALL) || insidePolygon(hx, hz, northQuarter);
      const suburb = !inCity && hz < -280 && hx > -560 && hx < 120 && random() > 0.82;
      if (!inCity && !suburb) continue;
      if (insidePolygon(hx, hz, PLATFORM.corners) || distanceToPath(hx, hz, enclosure) < 36) continue;
      if (distanceToPath(hx, hz, FIRST_WALL) < 18 || distanceToPath(hx, hz, SECOND_WALL) < 18) continue;
      if (hx > -190 && hz > -340 && hz < 300) continue;
      if (hx > -325 && hz > 60 && hz < 140) continue;
      if (hx < -625 && hz > 150 && hz < 505) continue;
      if (Math.abs(hx + 290) < 27 && Math.abs(hz - 292) < 27) continue;
      if (Math.abs(hx + 240) < 125 && hz < -410) continue;
      if (Math.hypot(hx + 26, hz - 843) < 62 || Math.hypot(hx - 73, hz + 390) < 81) continue;
      if (Math.hypot(hx - 135, hz - 528) < 36 || distanceToPath(hx, hz, PILGRIM_ROAD) < 21) continue;
      if (Math.abs(hx - (-250 + hz * 0.1)) < 13 && hz > 150) continue;
      if (random() < 0.075) continue;
      const upperHill = hx < -230 && hz > 150;
      const w = (upperHill ? 17 : 13) + random() * 3, d = 15 + random() * 5;
      const angle = (hz < 150 ? -0.09 : hx > -200 ? 0.12 : Math.sin(row * 0.65) * 0.115);
      const cos = Math.cos(angle), sin = Math.sin(angle);
      const corners = [-1, 1].flatMap(a => [-1, 1].map(b => cityGround(hx + a * w / 2, hz + b * d / 2)));
      const bottom = Math.min(...corners) - 2, y = Math.max(...corners) + 0.3;
      if (y - bottom > 12) continue;
      const color = palette[Math.floor(random() * palette.length)];
      const roof = roofs[Math.floor(random() * roofs.length)];
      function block(u: number, v: number, base: number, width: number, height: number, depth: number, tint: THREE.Color) {
        houses.push([hx + u * cos + v * sin, base + height / 2, hz - u * sin + v * cos, width, height, depth, angle]);
        plaster.push(tint);
      }
      block(0, 0, bottom, w, y - bottom, d, roof);
      const side = random() < 0.5 ? 1 : -1;
      const main = (random() < (upperHill ? 0.75 : 0.32) ? 7 : 3.6) + random();
      const front = d * 0.33, wing = w * 0.32;
      function room(u: number, v: number, width: number, depth: number, height: number) {
        block(u, v, y, width, height, depth, color);
        // Project the eaves only at the exterior. Both roofs stop at
        // the shared wall even when the wings have different heights.
        block(u, v + (u === 0 ? -1 : 1) * 0.0625, y + height, width + 0.25, 0.35, depth + 0.125, roof);
      }
      room(0, (front - d) / 2, w, front, main);
      room(side * (w - wing) / 2, front / 2, wing, d - front, 3.4 + random() * 2);
      const paired = upperHill || random() > 0.6;
      if (paired) room(-side * (w - wing) / 2, front / 2, wing, d - front, 4.1);
      // Only close the open length between the wings.
      block(paired ? 0 : -side * wing / 2, (d - 0.5) / 2, y, w - (paired ? 2 : 1) * wing, 1.6, 0.5, color);
      for (const sign of [-1, 1]) {
        block(sign * (w - 0.3) / 2, (front - d) / 2, y + main + 0.35, 0.3, 0.55, front, color);
        block(sign * w / 4, -d / 2, y + main - 2.4, 1.05, 1.3, 0.12, openings);
        block(side * (w - wing) / 2 + sign, d / 2, y + 1.7, 0.75, 1.05, 0.12, openings);
      }
      block(0, -d / 2 + front + 0.08, y, 1.25, 2.5, 0.16, openings);
      block(0, -d / 2 + front - 0.2, y + main + 0.35, w - 0.6, 0.55, 0.4, color);
      houseCount++;
    }
  }
  const dwellings = instances(housing, boxGeometry, '#ffffff', houses);
  plaster.forEach((tint, i) => dwellings.setColorAt(i, tint));

  // ---- Olive groves on the eastern slopes ----------------------------------
  const trunks: number[][] = [], leaves: number[][] = [];
  const groveTrunks: number[][] = [], groveLeaves: number[][] = [];
  const grove = site('gethsemane');
  const vegetation = new THREE.Group(); root.add(vegetation);
  // Small clusters along the slopes, with open ground above the Kidron.
  for (let i = 0; i < 100; i++) {
    const east = i < 65;
    const cx = east ? 420 + random() * 890 : -1060 + random() * 510;
    const cz = east ? -660 + random() * 1530 : -780 + random() * 1360;
    for (let j = 0; j < 16; j++) {
      const x = cx + (random() - 0.5) * 155, z = cz + (random() - 0.5) * 125;
      if ((!east && x > -910 && z > 20) || Math.hypot(x + 654, z + 83) < 75 || Math.hypot(x + 528, z + 30) < 85) continue;
      if (Math.hypot(x - 413, z + 145) < 80) continue;
      const y = cityGround(x, z), size = 3 + random() * 3;
      trunks.push([x, y + 2, z, 0.6, 5, 0.6]);
      leaves.push([x, y + size + 1, z, size, size * 0.9, size * 1.2, random() * Math.PI]);
      leaves.push([x + size * 0.65, y + size, z, size * 0.7, size * 0.6, size * 0.9]);
    }
  }
  for (let i = 0; i < 18; i++) {
    const x = 413 + (random() - 0.5) * 110, z = -145 + (random() - 0.5) * 115;
    const y = cityGround(x, z);
    groveTrunks.push([x, y + 3, z, 1.1, 6, 1.1]);
    groveLeaves.push([x, y + 8, z, 8, 5, 7]);
  }
  instances(vegetation, columnGeometry, '#665d43', trunks);
  instances(vegetation, treeGeometry, '#506a48', leaves);
  instances(grove, columnGeometry, '#665d43', groveTrunks);
  instances(grove, treeGeometry, '#506a48', groveLeaves);
  let columnCount = 0;
  for (const [parent, shafts] of columnsBy) { instances(parent, columnGeometry, stone, shafts); columnCount += shafts.length; }

  // Combine repeated masonry within each parent, preserving selectable
  // groups, named architectural parts and independent layer visibility.
  const parents = new Set<THREE.Object3D>();
  root.traverse(o => { if (o.children.length >= 4) parents.add(o); });
  for (const parent of parents) {
    const blocks = parent.children.filter((m): m is THREE.Mesh<THREE.BoxGeometry, THREE.MeshStandardMaterial> =>
      m instanceof THREE.Mesh && !m.name && !(m instanceof THREE.InstancedMesh) && m.geometry === boxGeometry && !m.children.length);
    if (blocks.length < 4) continue;
    const batch = new THREE.InstancedMesh(boxGeometry, mat('#ffffff'), blocks.length);
    blocks.forEach((block, i) => {
      block.updateMatrix();
      batch.setMatrixAt(i, block.matrix);
      batch.setColorAt(i, block.material.color);
    });
    parent.remove(...blocks);
    parent.add(batch);
  }
  return { root, housing, walls, roads, landmarks, houseCount, columnCount };
}

/** Shared geometries and materials are disposed once, including instanced buffers. */
export function disposeJerusalem(root: THREE.Object3D) {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      geometries.add(obj.geometry);
      for (const material of Array.isArray(obj.material) ? obj.material : [obj.material]) materials.add(material);
      if (obj instanceof THREE.InstancedMesh) obj.dispose();
    }
  });
  const textures = new Set<THREE.Texture>();
  for (const material of materials) {
    if (material instanceof THREE.MeshStandardMaterial && material.map) textures.add(material.map);
    material.dispose();
  }
  textures.forEach(t => t.dispose());
  geometries.forEach(g => g.dispose());
}
