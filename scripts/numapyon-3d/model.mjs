import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

export const duration = 5.4;

const materials = {
  fin: new THREE.MeshStandardMaterial({ color: 0xaecb76, roughness: 0.43 }),
  ridge: new THREE.MeshStandardMaterial({ color: 0x416637, roughness: 0.5 }),
  eye: new THREE.MeshPhysicalMaterial({ color: 0x142317, roughness: 0.15, clearcoat: 0.85 }),
  glint: new THREE.MeshBasicMaterial({ color: 0xfff8db }),
  cheek: new THREE.MeshStandardMaterial({ color: 0xef9c7e, roughness: 0.52 }),
  whisker: new THREE.MeshStandardMaterial({ color: 0xe6ecc0, roughness: 0.41 }),
  mouth: new THREE.MeshStandardMaterial({ color: 0x284331, roughness: 0.49 }),
  tongue: new THREE.MeshStandardMaterial({ color: 0xf38776, roughness: 0.55 }),
};

const round = new THREE.SphereGeometry(1, 32, 24);

function ellipsoid(parent, name, material, dimensions, position) {
  const mesh = new THREE.Mesh(round, material);
  mesh.name = name;
  mesh.position.set(...position);
  mesh.scale.set(...dimensions);
  parent.add(mesh);
  return mesh;
}

function tube(parent, name, material, points, radius) {
  const path = new THREE.CatmullRomCurve3(points.map(point => new THREE.Vector3(...point)));
  const mesh = new THREE.Mesh(new THREE.TubeGeometry(path, 36, radius, 10, false), material);
  mesh.name = name;
  parent.add(mesh);
  const end = points.at(-1);
  ellipsoid(parent, name, material, [radius, radius, radius], end);
}

function fin(parent, name, outline, thickness) {
  const extruded = new THREE.ExtrudeGeometry(outline, {
    depth: thickness,
    steps: 1,
    bevelEnabled: true,
    bevelSize: thickness * 0.30,
    bevelThickness: thickness * 0.34,
    bevelSegments: 6,
    curveSegments: 18,
  });
  extruded.deleteAttribute('normal');
  extruded.deleteAttribute('uv');
  const geometry = mergeVertices(extruded);
  extruded.dispose();
  geometry.translate(0, 0, -thickness / 2);
  geometry.computeVertexNormals();
  const mesh = new THREE.Mesh(geometry, materials.fin);
  mesh.name = name;
  parent.add(mesh);
}

function body() {
  const geometry = new THREE.SphereGeometry(1, 104, 88);
  const position = geometry.attributes.position;
  const colors = new Float32Array(position.count * 3);
  const green = new THREE.Color(0x779a42);
  const backColor = new THREE.Color(0x577638);
  const cream = new THREE.Color(0xf2ecc5);
  const color = new THREE.Color();

  for (let i = 0; i < position.count; i += 1) {
    const x = position.getX(i);
    const y = position.getY(i);
    const z = position.getZ(i);
    const back = Math.max(0, -z);
    const belly = -.39 + .20 * Math.max(0, z) - .06 * x * x;
    const olive = THREE.MathUtils.smoothstep(y, belly - .025, belly + .025);
    color.copy(green).lerp(backColor, back * .71).lerp(cream, 1 - olive);
    color.toArray(colors, i * 3);
    position.setXYZ(i, .94 * x, .65 * y - .083 * back ** 2, .69 * z - .22 * back ** 3);
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .38 }));
  mesh.name = 'Rounded catfish body';
  return mesh;
}

function face(parent) {
  const eyes = [];
  for (const side of [-1, 1]) {
    const eye = new THREE.Group();
    eye.name = 'Eye';
    eye.position.set(side * .365, .105, .619);
    eye.rotation.y = side * .22;
    ellipsoid(eye, 'Glossy eye', materials.eye, [.129, .159, .085], [0, 0, 0]);
    ellipsoid(eye, 'Catchlight', materials.glint, [.037, .040, .011], [-.026, .052, .075]);
    ellipsoid(eye, 'Soft eye highlight', materials.glint, [.012, .013, .007], [.044, -.046, .072]);
    eyes.push(eye);
    parent.add(eye);

    const cheek = ellipsoid(parent, 'Peach cheek', materials.cheek, [.147, .088, .030], [side * .560, -.068, .552]);
    cheek.rotation.y = side * .45;
    tube(parent, 'Bendy whisker', materials.whisker, [
      [side * .442, -.145, .629], [side * .569, -.180, .661],
      [side * .683, -.322, .630], [side * .787, -.516, .543],
      [side * .946, -.571, .447], [side * 1.070, -.508, .383],
      [side * 1.054, -.410, .378],
    ], .041);
  }

  const smile = new THREE.Shape();
  smile.moveTo(-.143, -.089);
  smile.bezierCurveTo(-.088, -.137, .077, -.141, .143, -.089);
  smile.bezierCurveTo(.134, -.183, .076, -.242, 0, -.244);
  smile.bezierCurveTo(-.077, -.244, -.132, -.180, -.143, -.089);
  const smileMesh = new THREE.Mesh(new THREE.ExtrudeGeometry(smile, {
    depth: .016, bevelEnabled: true, bevelSize: .009, bevelThickness: .009, bevelSegments: 3, curveSegments: 16,
  }), materials.mouth);
  smileMesh.name = 'Smile';
  smileMesh.position.z = .663;
  smileMesh.rotation.x = -.22;
  parent.add(smileMesh);
  ellipsoid(parent, 'Tongue', materials.tongue, [.075, .032, .011], [0, -.184, .728]);

  return eyes;
}

function fins(parent) {
  const dorsal = new THREE.Group();
  dorsal.position.set(0, .576, -.067);
  dorsal.rotation.x = -.20;
  const tip = new THREE.Shape();
  tip.moveTo(-.254, -.13);
  tip.bezierCurveTo(-.255, .085, -.129, .362, 0, .367);
  tip.bezierCurveTo(.129, .362, .255, .085, .254, -.13);
  tip.quadraticCurveTo(0, -.02, -.254, -.13);
  fin(dorsal, 'Rounded dorsal fin', tip, .124);
  for (const side of [-1, 1]) {
    tube(dorsal, 'Dorsal ridge', materials.ridge, [
      [side * .035, .039, .105], [side * .065, .122, .106], [side * .106, .194, .106],
    ], .014);
  }
  parent.add(dorsal);

  const sides = [-1, 1].map(side => {
    const group = new THREE.Group();
    group.name = 'Side fin joint';
    group.position.set(side * .755, -.045, -.020);
    group.scale.x = side;
    group.rotation.y = side * .33;

    const shape = new THREE.Shape();
    shape.moveTo(-.095, .035);
    shape.bezierCurveTo(.130, .245, .335, .241, .389, .033);
    shape.bezierCurveTo(.432, -.150, .289, -.247, .144, -.189);
    shape.bezierCurveTo(.040, -.135, -.033, -.069, -.095, .035);
    fin(group, 'Pectoral fin', shape, .127);
    for (const offset of [-.082, .014, .109]) {
      tube(group, 'Pectoral ridge', materials.ridge, [
        [.113, .38 * offset, .095], [.227, offset, .095], [.302, .89 * offset, .090],
      ], .013);
    }
    parent.add(group);
    return group;
  });

  const tail = new THREE.Group();
  tail.name = 'Tail joint';
  tail.position.set(0, -.116, -.801);
  ellipsoid(tail, 'Rounded tail base', materials.ridge, [.164, .148, .199], [0, 0, -.064]);

  const fan = new THREE.Group();
  fan.position.z = -.136;
  fan.rotation.y = Math.PI / 2;
  const lobes = new THREE.Shape();
  lobes.moveTo(-.115, .010);
  lobes.bezierCurveTo(.054, .059, .207, .329, .389, .258);
  lobes.bezierCurveTo(.523, .202, .412, .055, .295, .002);
  lobes.bezierCurveTo(.451, -.054, .492, -.199, .372, -.238);
  lobes.bezierCurveTo(.192, -.261, .078, -.048, -.115, .010);
  fin(fan, 'Rounded forked tail', lobes, .092);
  for (const side of [-1, 1]) {
    tube(fan, 'Tail fin ridge', materials.ridge, [
      [.097, .004, side * .066], [.205, .071, side * .066], [.324, .141, side * .066],
    ], .013);
  }
  tail.add(fan);
  parent.add(tail);
  return { sides, tail };
}

export function createNumapyon() {
  const root = new THREE.Group();
  root.name = 'Numapyon';
  const turn = new THREE.Group();
  turn.name = 'Yaw';
  const rock = new THREE.Group();
  rock.name = 'Low rocking pivot';
  const figure = new THREE.Group();
  figure.position.y = .55;
  rock.position.y = -.55;
  figure.add(body());

  const eyes = face(figure);
  const { sides, tail } = fins(figure);
  rock.add(figure);
  turn.add(rock);
  root.add(turn);

  return { root, turn, rock, eyes, sides, tail };
}

const tilts = [
  [0, 0], [.43, 10], [.99, -13], [1.53, 11], [2.07, -9], [2.57, 0],
  [2.70, 10], [2.91, -4], [4.17, -5], [4.55, 4], [4.91, -2], [duration, 0],
];

function tiltAt(time) {
  const next = tilts.findIndex(([key]) => key > time);
  const [start, first] = tilts[next - 1];
  const [end, last] = tilts[next];
  return THREE.MathUtils.degToRad(THREE.MathUtils.lerp(first, last, THREE.MathUtils.smoothstep(time, start, end)));
}

export function pose(model, seconds) {
  const time = THREE.MathUtils.euclideanModulo(seconds, duration);
  const crouch = THREE.MathUtils.smoothstep(time, 2.31, 2.65) - THREE.MathUtils.smoothstep(time, 2.65, 2.87);
  const turning = THREE.MathUtils.smootherstep(time, 2.67, 4.23);
  const beat = time / duration * Math.PI * 2;
  const rock = tiltAt(time);
  model.turn.rotation.y = Math.PI * 2 * turning + Math.sin(beat * 2) * .075 - .41 * crouch;
  model.rock.rotation.z = rock;
  model.rock.rotation.x = Math.sin(beat * 2.0) * .024;
  model.rock.scale.set(1 + .03 * crouch, 1 - .11 * crouch, 1 + .03 * crouch);
  model.root.position.y = .025 * Math.sin(beat * 2) ** 2 + .11 * Math.sin(Math.PI * turning);
  model.tail.rotation.y = Math.sin(beat * 4 - turning * Math.PI * 2) * .23;
  model.sides.forEach((fin, index) => {
    fin.rotation.z = Math.sin(beat * 3 + index * Math.PI) * .086 + rock * .27;
  });
  const blink = THREE.MathUtils.smoothstep(Math.abs(time - 4.58), .018, .089);
  model.eyes.forEach(eye => { eye.scale.y = .10 + .90 * blink; });
}

function hop(time, start, end, height) {
  const phase = THREE.MathUtils.clamp((time - start) / (end - start), 0, 1);
  return height * 4 * phase * (1 - phase);
}

export function welcomePose(model, seconds) {
  const time = THREE.MathUtils.euclideanModulo(seconds + .17, 6);
  const firstHop = hop(time, .28, .81, .20);
  const secondHop = hop(time, .92, 1.42, .11);
  const bow = THREE.MathUtils.smoothstep(time, 1.37, 1.69) - THREE.MathUtils.smoothstep(time, 1.69, 2.06);
  const blink = THREE.MathUtils.smoothstep(Math.abs(time - 1.73), .022, .106);
  model.root.position.y = firstHop + secondHop;
  model.turn.rotation.y = .28 * bow;
  model.rock.rotation.x = .25 * bow;
  model.rock.rotation.z = .14 * bow;
  model.rock.scale.setScalar(1);
  model.tail.rotation.y = .18 * Math.sin(time * 9) * bow;
  model.sides[0].rotation.z = .42 * bow * Math.sin(time * 14);
  model.sides[1].rotation.z = -.11 * bow;
  model.eyes.forEach(eye => { eye.scale.y = .10 + .90 * blink; });
}
