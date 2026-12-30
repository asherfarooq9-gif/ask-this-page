// The 3D bottle. It draws only while something moves, so a still page costs nothing.
import {
  ACESFilmicToneMapping, BackSide, BoxGeometry, CanvasTexture, CatmullRomCurve3, CylinderGeometry, DoubleSide, Group,
  InstancedMesh, LatheGeometry, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial, Object3D,
  PerspectiveCamera, PlaneGeometry, PMREMGenerator, RepeatWrapping, Scene, SphereGeometry, SplineCurve, SRGBColorSpace, TubeGeometry,
  Vector2, Vector3, WebGLRenderer,
} from 'three';

export type BottleView = 'outside' | 'inside';

const TURN = Math.PI * 2;
const NAVY = '#14264a';
// Places on the shell: u goes around it, v goes from base to neck.
const WINDOW = { u: 0.75, v: 0.56, width: 0.1, height: 0.3 };
const MARK_U = 0.25;
// The turn that shows each view best.
const FRONT = { outside: 0.03 - MARK_U, inside: 0.118 - WINDOW.u };

const outline = (points: [number, number][]) => new SplineCurve(points.map(([r, y]) => new Vector2(r, y))).getSpacedPoints(160);
const SHELL = outline([
  [1.3, 0.02], [1.48, 0.07], [1.57, 0.22], [1.58, 0.6], [1.58, 2], [1.58, 4], [1.58, 5.6], [1.56, 6.4], [1.45, 7.1],
  [1.22, 7.75], [1.03, 8.2], [0.97, 8.5],
]);
const LINER = SHELL.map(({ x, y }) => new Vector2(Math.max(x - 0.24, 0.6), y * 0.97 + 0.15));

function onShell(u: number, v: number): Vector3 {
  const at = v * (SHELL.length - 1);
  const { x, y } = SHELL[Math.floor(at)].clone().lerp(SHELL[Math.ceil(at)], at % 1);
  return new Vector3(x * Math.sin(u * TURN), y, x * Math.cos(u * TURN));
}

// A tall oval with straight sides, as `t` goes once around it.
function windowEdge(t: number): [number, number] {
  const across = Math.cos(t * TURN);
  return [WINDOW.u + WINDOW.width * Math.sign(across) * Math.abs(across) ** 0.6, WINDOW.v + WINDOW.height * Math.sin(t * TURN)];
}

function paint(width: number, height: number, draw: (context: CanvasRenderingContext2D) => void): CanvasTexture {
  const canvas = Object.assign(document.createElement('canvas'), { width, height });
  const context = canvas.getContext('2d');
  if (context) draw(context);
  const texture = new CanvasTexture(canvas);
  texture.anisotropy = 8;
  return texture;
}

// Light for the metal and paint to reflect: a pale sky, a bright window on the left and a thin one on the right.
function lightRoom(): Scene {
  const room = new Scene();
  const panel = (brightness: number, tint: string, size: [number, number], position: [number, number, number]) => {
    const material = new MeshBasicMaterial({ color: tint, side: DoubleSide });
    material.color.multiplyScalar(brightness);
    const mesh = new Mesh(new PlaneGeometry(...size), material);
    mesh.position.set(...position);
    mesh.lookAt(0, 0, 0);
    room.add(mesh);
  };
  const sky = new MeshBasicMaterial({ color: '#7fa6cf', side: BackSide });
  sky.color.multiplyScalar(0.55);
  room.add(new Mesh(new BoxGeometry(20, 20, 20), sky));
  panel(10, '#c9deff', [6, 16], [-8.5, 2, -1.5]);
  panel(2.2, '#ffffff', [2.5, 12], [-4, 3, 8]);
  panel(4, '#dcecff', [1.2, 14], [8, 1, -1]);
  panel(3, '#ffffff', [8, 3], [0, 9, 2]);
  return room;
}

function buildBottle(dropCount: number) {
  const steel = new MeshStandardMaterial({ color: '#d5dbe0', metalness: 1, roughness: 0.26 });
  // Warm grey cancels the blue sky it reflects. The streaks are the brushing.
  const brushed = new MeshStandardMaterial({
    color: '#fff1de', metalness: 1, roughness: 0.34,
    map: paint(8, 1024, (context) => {
      for (let y = 0; y < 1024; y += 1) {
        context.fillStyle = `hsl(0 0% ${62 + Math.random() * 30}%)`;
        context.fillRect(0, y, 8, 1);
      }
    }),
  });
  // The fine grain of powder paint.
  const grain = paint(512, 512, (context) => {
    const pixels = context.createImageData(512, 512);
    new Uint32Array(pixels.data.buffer).forEach((_, i, all) => { all[i] = 0xff000000 | (Math.random() * 0xff); });
    context.putImageData(pixels, 0, 0);
  });
  grain.wrapS = grain.wrapT = RepeatWrapping;
  grain.repeat.set(4, 4);
  const color = paint(2048, 1024, (context) => {
    context.fillStyle = NAVY;
    context.fillRect(0, 0, 2048, 1024);
    // The Ripple mark.
    Object.assign(context, { strokeStyle: '#dbe8f5', lineWidth: 9, lineCap: 'round' });
    context.beginPath();
    for (let x = -90; x <= 90; x += 3) context.lineTo(MARK_U * 2048 + x, 500 - Math.sin((x / 45) * Math.PI) * 9);
    context.stroke();
  });
  color.colorSpace = SRGBColorSpace;
  const shellMaterial = new MeshPhysicalMaterial({
    map: color, bumpMap: grain, bumpScale: 0.35, roughness: 0.5, clearcoat: 0.35, clearcoatRoughness: 0.4,
  });
  const hole = paint(1024, 1024, (context) => {
    context.fillStyle = '#fff';
    context.fillRect(0, 0, 1024, 1024);
    context.fillStyle = '#000';
    context.beginPath();
    for (let t = 0; t < 1; t += 0.005) {
      const [u, v] = windowEdge(t);
      context.lineTo(u * 1024, (1 - v) * 1024);
    }
    context.fill();
  });
  const cutMaterial = shellMaterial.clone();
  Object.assign(cutMaterial, { alphaMap: hole, alphaTest: 0.5 });

  const shell = new Mesh(new LatheGeometry(SHELL, 128), shellMaterial);
  const lid = new MeshStandardMaterial({ color: '#16294f', roughness: 0.55 });
  const cylinder = (material: MeshStandardMaterial, r: number, height: number, y: number) => {
    const mesh = new Mesh(new CylinderGeometry(r, r, height, 96), material);
    mesh.position.y = y;
    return mesh;
  };

  const inside = new Group();
  const rim = new CatmullRomCurve3(Array.from({ length: 160 }, (_, i) => onShell(...windowEdge(i / 160))), true);
  // The far wall, seen through the window. Slightly smaller, so no droplet pokes through it.
  const farWall = new Mesh(shell.geometry, new MeshBasicMaterial({ color: '#0a0f16', side: BackSide }));
  farWall.scale.set(0.96, 1, 0.96);
  inside.add(
    farWall,
    new Mesh(new LatheGeometry(LINER, 96), brushed),
    new Mesh(new TubeGeometry(rim, 320, 0.045, 8, true), steel),
  );

  const bottle = new Group();
  bottle.add(shell, inside, cylinder(steel, 1, 0.3, 8.62), cylinder(lid, 1.1, 1.18, 9.42), cylinder(lid, 1.04, 0.08, 10.03));
  bottle.add(cylinder(lid, 1.3, 0.06, 0.02));
  const rib = new Object3D();
  const ribs = new InstancedMesh(new CylinderGeometry(0.032, 0.032, 1.08, 6), lid, 72);
  for (let i = 0; i < 72; i += 1) {
    const angle = (i / 72) * TURN;
    rib.position.set(1.1 * Math.sin(angle), 9.42, 1.1 * Math.cos(angle));
    rib.updateMatrix();
    ribs.setMatrixAt(i, rib.matrix);
  }
  bottle.add(ribs);

  // Droplets. Those over the window hide while it is open.
  const water = new MeshPhysicalMaterial({ color: '#24406e', roughness: 0.04, clearcoat: 1, envMapIntensity: 1.3 });
  const spots = Array.from({ length: dropCount }, () => ({ u: Math.random(), v: 0.05 + Math.random() * 0.9, size: 0.012 + 0.06 * Math.random() ** 5 }));
  const overWindow = ({ u, v }: { u: number; v: number }) =>
    Math.abs(u - WINDOW.u) < WINDOW.width + 0.015 && Math.abs(v - WINDOW.v) < WINDOW.height + 0.015;
  const addDrops = (list: typeof spots) => {
    const mesh = new InstancedMesh(new SphereGeometry(1, 10, 8), water, list.length);
    const drop = new Object3D();
    list.forEach(({ u, v, size }, i) => {
      drop.position.copy(onShell(u, v));
      drop.rotation.set(0, u * TURN, 0);
      drop.scale.set(size, size * 1.25, size * 0.55);
      drop.updateMatrix();
      mesh.setMatrixAt(i, drop.matrix);
    });
    bottle.add(mesh);
    return mesh;
  };
  addDrops(spots.filter((spot) => !overWindow(spot)));
  const windowDrops = addDrops(spots.filter(overWindow));

  const show = (view: BottleView) => {
    inside.visible = view === 'inside';
    windowDrops.visible = view === 'outside';
    shell.material = view === 'inside' ? cutMaterial : shellMaterial;
  };
  return { bottle, show };
}

export interface BottleFrame {
  /** Degrees turned, 0 to 359. */
  angle: number;
  /** Where the vacuum gap is, as fractions of the canvas, or null while it faces away. */
  gap: { x: number; y: number } | null;
}

/** Draws the bottle on `canvas`. Throws when the browser has no WebGL. */
export function startBottle(canvas: HTMLCanvasElement, onFrame: (frame: BottleFrame) => void) {
  const small = window.innerWidth < 1024;
  const still = window.matchMedia('(prefers-reduced-motion: reduce)');
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, small ? 1.75 : 2));

  const scene = new Scene();
  const lights = new PMREMGenerator(renderer);
  scene.environment = lights.fromScene(lightRoom(), 0.02).texture;
  const { bottle, show } = buildBottle(small ? 700 : 1400);
  bottle.position.y = -4.75;
  const pose = new Group().add(bottle);
  pose.rotation.set(-0.24, 0, -0.385, 'ZXY');
  scene.add(pose);
  const camera = new PerspectiveCamera(20, 1, 1, 100);
  camera.position.z = 32;

  let turn = FRONT.outside;
  let target: number | null = null;
  let speed = 0;
  let view: BottleView = 'outside';
  let request = 0;
  let drawnAt = 0;
  let moving = false;
  let visible = true;
  const gapSpot = onShell(WINDOW.u + WINDOW.width * 0.78, WINDOW.v).multiply(new Vector3(0.93, 1, 0.93));

  // Movement follows the clock, so a 120 Hz screen turns the bottle no faster than a 60 Hz one.
  const draw = (now = performance.now()) => {
    cancelAnimationFrame(request);
    const elapsed = moving ? Math.min(now - drawnAt, 100) : 16;
    [request, drawnAt] = [0, now];
    if (target !== null) {
      turn += (target - turn) * (1 - Math.exp(-elapsed / 110));
      if (still.matches || Math.abs(target - turn) < 0.0005) [turn, target] = [target, null];
    }
    turn += speed * elapsed;
    speed = Math.abs(speed) < 0.00001 ? 0 : speed * Math.exp(-elapsed / 270);
    bottle.rotation.y = turn * TURN;
    renderer.render(scene, camera);

    const facing = Math.cos((WINDOW.u + turn) * TURN) > 0.2;
    const spot = bottle.localToWorld(gapSpot.clone()).project(camera);
    onFrame({
      angle: Math.round((((turn % 1) + 1) % 1) * 360) % 360,
      gap: view === 'inside' && facing ? { x: (spot.x + 1) / 2, y: (1 - spot.y) / 2 } : null,
    });
    moving = target !== null || speed !== 0;
    if (moving) wake();
  };
  const wake = () => {
    if (!request && visible) request = requestAnimationFrame(draw);
  };

  const resized = new ResizeObserver(() => {
    const { clientWidth, clientHeight } = canvas;
    if (!clientWidth) return;
    renderer.setSize(clientWidth, clientHeight, false);
    camera.aspect = clientWidth / clientHeight;
    camera.updateProjectionMatrix();
    draw();
  });
  resized.observe(canvas);
  const seen = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    wake();
  });
  seen.observe(canvas);
  show(view);

  return {
    /** Turns by a part of a full turn. */
    turnBy(part: number) {
      [target, speed] = [null, 0];
      turn += part;
      wake();
    },
    /** Lets go at a speed, in parts of a full turn per millisecond. */
    glide(partPerMs: number) {
      if (!still.matches) speed = partPerMs;
      wake();
    },
    setView(next: BottleView) {
      if (next === view) return;
      view = next;
      show(next);
      // The shortest way round.
      [target, speed] = [FRONT[next] + Math.round(turn - FRONT[next]), 0];
      wake();
    },
    stop() {
      cancelAnimationFrame(request);
      resized.disconnect();
      seen.disconnect();
      lights.dispose();
      renderer.dispose();
    },
  };
}
