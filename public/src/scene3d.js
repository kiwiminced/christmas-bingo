import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ALL_NUMBERS, getBallInfo } from './config.js';

const CAGE_RADIUS = 2.28;
const INNER_BALL_RADIUS = 0.255;
const HERO_RADIUS = 1.38;

function createGlowSpriteTexture(innerColor = '#ffffff', midColor = 'rgba(255,230,150,0.45)') {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 64);
  g.addColorStop(0, innerColor);
  g.addColorStop(0.32, midColor);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function drawSnowflake(ctx, cx, cy, r, alpha = 0.22) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = `rgba(255,255,255,${alpha})`;
  ctx.lineWidth = Math.max(1.5, r * 0.11);
  ctx.lineCap = 'round';
  for (let i = 0; i < 6; i++) {
    ctx.rotate(Math.PI / 3);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -r);
    ctx.moveTo(0, -r * 0.58);
    ctx.lineTo(-r * 0.24, -r * 0.78);
    ctx.moveTo(0, -r * 0.58);
    ctx.lineTo(r * 0.24, -r * 0.78);
    ctx.stroke();
  }
  ctx.restore();
}

function createBallTexture(num, size = 1024) {
  const info = getBallInfo(num);
  const w = size;
  const h = Math.floor(size / 2);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  // Vivid festive jewel gradient background
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, info.light);
  bg.addColorStop(0.28, info.base);
  bg.addColorStop(0.76, info.base);
  bg.addColorStop(1, info.deep);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Subtle diagonal candy-glaze sheen stripes
  ctx.save();
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  for (let x = -h; x < w + h; x += h * 0.24) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + h * 0.08, 0);
    ctx.lineTo(x - h * 0.22, h);
    ctx.lineTo(x - h * 0.30, h);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Golden equatorial ribbon trim
  ctx.fillStyle = 'rgba(255, 224, 102, 0.38)';
  ctx.fillRect(0, h * 0.455, w, h * 0.09);
  ctx.fillStyle = 'rgba(255, 250, 210, 0.52)';
  ctx.fillRect(0, h * 0.49, w, h * 0.02);

  // Delicate Christmas snowflakes on the colored shell
  const flakes = [
    [0.06, 0.24, 24], [0.11, 0.75, 20], [0.43, 0.20, 22], [0.50, 0.72, 28],
    [0.57, 0.24, 22], [0.92, 0.28, 22], [0.89, 0.76, 20], [0.38, 0.78, 18],
  ];
  for (const [fx, fy, fr] of flakes) {
    drawSnowflake(ctx, fx * w, fy * h, (fr / 512) * h, 0.28);
  }

  // Front (u=0.25 -> +Z) and Back (u=0.75 -> -Z) crisp ivory medallions
  // Sized so the vivid colored Christmas ornament shell frames the medallion boldly
  const medallionR = h * 0.245;
  for (const u of [0.25, 0.75]) {
    const cx = w * u;
    const cy = h * 0.5;

    // Subtle drop shadow behind medallion
    ctx.beginPath();
    ctx.arc(cx, cy + h * 0.008, medallionR * 1.15, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
    ctx.fill();

    // Outer metallic gold halo ring
    ctx.beginPath();
    ctx.arc(cx, cy, medallionR * 1.12, 0, Math.PI * 2);
    const goldGrad = ctx.createLinearGradient(cx - medallionR, cy - medallionR, cx + medallionR, cy + medallionR);
    goldGrad.addColorStop(0, '#FFF6B8');
    goldGrad.addColorStop(0.45, '#FFB703');
    goldGrad.addColorStop(0.75, '#FFE066');
    goldGrad.addColorStop(1, '#9A5900');
    ctx.fillStyle = goldGrad;
    ctx.fill();

    // Inner soft ivory medallion disc (slightly warm so it never triggers bloom!)
    ctx.beginPath();
    ctx.arc(cx, cy, medallionR, 0, Math.PI * 2);
    const mg = ctx.createRadialGradient(cx - medallionR * 0.22, cy - medallionR * 0.22, medallionR * 0.08, cx, cy, medallionR);
    mg.addColorStop(0, '#F7F3EB');
    mg.addColorStop(0.8, '#EFE6D8');
    mg.addColorStop(1, '#E2D2BA');
    ctx.fillStyle = mg;
    ctx.fill();

    // Rich colored hairline border
    ctx.lineWidth = Math.max(3, h * 0.014);
    ctx.strokeStyle = info.deep;
    ctx.stroke();

    // Letter (B / I / N / G / O) — deep vivid color for rock-solid contrast
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = info.deep;
    ctx.font = `900 ${Math.round(h * 0.118)}px "Fredoka", "Outfit", system-ui, sans-serif`;
    ctx.fillText(info.letter, cx, cy - h * 0.105);

    // Number (1 - 75) — ultra-crisp deep ink
    const numStr = String(num);
    const numSize = numStr.length > 1 ? h * 0.215 : h * 0.24;
    ctx.fillStyle = '#0F051E';
    ctx.font = `900 ${Math.round(numSize)}px "Outfit", "Fredoka", system-ui, sans-serif`;
    ctx.fillText(numStr, cx, cy + h * 0.048);

    // Unambiguous underline bar for 6 and 9
    if (num === 6 || num === 9) {
      const barW = h * 0.13;
      const barH = Math.max(5, h * 0.02);
      ctx.fillStyle = info.deep;
      ctx.fillRect(cx - barW / 2, cy + h * 0.165, barW, barH);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

function createStarShape(outerR, innerR, points = 5) {
  const shape = new THREE.Shape();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = (i / (points * 2)) * Math.PI * 2 + Math.PI / 2;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  return shape;
}

function createBackgroundMesh() {
  const geo = new THREE.PlaneGeometry(46, 28);
  const mat = new THREE.ShaderMaterial({
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uAccent: { value: new THREE.Color(0xff2a5f) },
      uSpin: { value: 0 },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uAccent;
      uniform float uSpin;
      varying vec2 vUv;

      void main() {
        vec2 p = (vUv - 0.5) * vec2(1.6, 1.0);
        float d = length(p);

        // True linear-space deep pop-party Christmas twilight gradient
        vec3 deepTop = vec3(0.028, 0.006, 0.068);
        vec3 deepMid = vec3(0.010, 0.018, 0.062);
        vec3 deepBot = vec3(0.004, 0.042, 0.030);
        vec3 col = mix(deepBot, deepMid, smoothstep(0.0, 0.58, vUv.y));
        col = mix(col, deepTop, smoothstep(0.48, 1.0, vUv.y));

        // Rotating warm golden festival stage rays
        float ang = atan(p.y + 0.04, p.x);
        float rays = 0.5 + 0.5 * sin(ang * 14.0 - uTime * (0.22 + uSpin * 1.4));
        rays = pow(rays, 4.5) * smoothstep(1.15, 0.14, d);
        col += vec3(0.95, 0.62, 0.12) * rays * (0.045 + uSpin * 0.065);

        // Central spotlight glow responding to current ball color
        col += uAccent * smoothstep(0.9, 0.0, d) * (0.14 + uSpin * 0.10);

        // Rich festive corner bokeh blooms
        float b1 = smoothstep(0.58, 0.0, length(vUv - vec2(0.12 + sin(uTime*0.23)*0.03, 0.86)));
        float b2 = smoothstep(0.55, 0.0, length(vUv - vec2(0.88 + cos(uTime*0.19)*0.03, 0.80)));
        float b3 = smoothstep(0.62, 0.0, length(vUv - vec2(0.16, 0.14)));
        float b4 = smoothstep(0.58, 0.0, length(vUv - vec2(0.86, 0.18)));
        col += vec3(0.75, 0.04, 0.18) * b1 * 0.18;
        col += vec3(0.85, 0.42, 0.02) * b2 * 0.14;
        col += vec3(0.0, 0.52, 0.24) * b3 * 0.18;
        col += vec3(0.0, 0.34, 0.78) * b4 * 0.14;

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(0, 0.4, -12);
  return mesh;
}

export class BingoScene3D {
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.92;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(40, 16 / 9, 0.1, 80);
    this.camera.position.set(0, 0.55, 11.4);

    // Subtle environment reflections for glossy glass & gold without washing out colors
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRT.texture;
    this.scene.environmentIntensity = 0.24;
    pmrem.dispose();

    // Post-processing with high bloom threshold so only gold star, fairy lights, & sparks glow
    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloomPass = new UnrealBloomPass(new THREE.Vector2(1280, 720), 0.26, 0.42, 0.92);
    this.composer.addPass(this.bloomPass);
    this.composer.addPass(new OutputPass());

    // State
    this.clock = new THREE.Clock();
    this.elapsed = 0;
    this.mode = 'idle'; // 'idle' | 'tumble' | 'eject' | 'reveal'
    this.modeTime = 0;
    this.currentHeroNum = null;
    this.pendingNum = null;
    this.onImpact = null;
    this.impactFired = false;
    this.spinEnergy = 0;
    this.targetAccent = new THREE.Color(0xff2a5f);
    this.celebrationTimer = 0;
    this.exitingHero = null;
    this.textureCache = new Map();
    this.smallTextureCache = new Map();

    // Build stage elements
    this.bgMesh = createBackgroundMesh();
    this.scene.add(this.bgMesh);

    this.setupLights();
    this.buildStageFloor();
    this.buildBingoCage();
    this.buildInnerBalls();
    this.buildHeroSystem();
    this.buildAmbientSnow();
    this.buildSparkBurst();

    this.resize();
    this.loop = this.loop.bind(this);
    this.rafId = requestAnimationFrame(this.loop);
  }

  setupLights() {
    this.scene.add(new THREE.AmbientLight(0xfff5e4, 0.34));

    const key = new THREE.DirectionalLight(0xfff8ea, 1.05);
    key.position.set(4.5, 7, 6.5);
    this.scene.add(key);

    const rimRed = new THREE.PointLight(0xff2a5f, 18, 22, 1.5);
    rimRed.position.set(-6, 3.5, 4);
    this.scene.add(rimRed);

    const rimGreen = new THREE.PointLight(0x00e088, 16, 22, 1.5);
    rimGreen.position.set(6, -1.5, 4.5);
    this.scene.add(rimGreen);

    this.heroSpot = new THREE.PointLight(0xffe088, 3.2, 16, 1.6);
    this.heroSpot.position.set(-2.2, 3.2, 6.8);
    this.scene.add(this.heroSpot);
  }

  buildStageFloor() {
    const floorGeo = new THREE.CylinderGeometry(7.2, 8.2, 0.3, 64);
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x160a2e,
      metalness: 0.72,
      roughness: 0.28,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.position.set(0, -3.55, 0);
    this.scene.add(floor);

    const trimGeo = new THREE.TorusGeometry(6.8, 0.045, 12, 96);
    const trimMat = new THREE.MeshStandardMaterial({
      color: 0xffd166,
      emissive: 0xffa800,
      emissiveIntensity: 0.9,
      metalness: 0.85,
      roughness: 0.2,
    });
    const trim = new THREE.Mesh(trimGeo, trimMat);
    trim.rotation.x = Math.PI / 2;
    trim.position.set(0, -3.38, 0);
    this.scene.add(trim);
  }

  buildBingoCage() {
    this.machineGroup = new THREE.Group();
    this.machineGroup.position.set(0, 0.35, 0);
    this.scene.add(this.machineGroup);

    // Ornate Christmas carousel pedestal
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xffd269,
      metalness: 0.92,
      roughness: 0.18,
    });
    const rubyMat = new THREE.MeshPhysicalMaterial({
      color: 0xd90429,
      metalness: 0.35,
      roughness: 0.22,
      clearcoat: 0.9,
    });
    const emeraldMat = new THREE.MeshPhysicalMaterial({
      color: 0x008f53,
      metalness: 0.35,
      roughness: 0.22,
      clearcoat: 0.9,
    });

    const baseBottom = new THREE.Mesh(new THREE.CylinderGeometry(2.35, 2.75, 0.52, 48), rubyMat);
    baseBottom.position.y = -3.05;
    this.machineGroup.add(baseBottom);

    const baseMid = new THREE.Mesh(new THREE.CylinderGeometry(1.95, 2.25, 0.42, 48), emeraldMat);
    baseMid.position.y = -2.62;
    this.machineGroup.add(baseMid);

    const collar = new THREE.Mesh(new THREE.TorusGeometry(2.0, 0.11, 18, 64), goldMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = -2.42;
    this.machineGroup.add(collar);

    const topCollar = new THREE.Mesh(new THREE.TorusGeometry(2.42, 0.08, 16, 64), goldMat);
    topCollar.rotation.x = Math.PI / 2;
    topCollar.position.y = -2.85;
    this.machineGroup.add(topCollar);

    // 16 animated carousel fairy bulbs around pedestal
    this.pedestalBulbs = [];
    const bulbGeo = new THREE.SphereGeometry(0.105, 16, 16);
    const bulbPalette = [0xff2a5f, 0x00e68a, 0xffd166, 0x00b4ff];
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const color = bulbPalette[i % bulbPalette.length];
      const mat = new THREE.MeshStandardMaterial({
        color,
        emissive: color,
        emissiveIntensity: 1.6,
        roughness: 0.15,
      });
      const bulb = new THREE.Mesh(bulbGeo, mat);
      bulb.position.set(Math.cos(a) * 2.18, -2.56, Math.sin(a) * 2.18);
      this.machineGroup.add(bulb);
      this.pedestalBulbs.push(bulb);
    }

    // Two golden support arches cradling the glass globe
    const archGeo = new THREE.TorusGeometry(CAGE_RADIUS + 0.18, 0.075, 16, 64, Math.PI * 1.12);
    const archL = new THREE.Mesh(archGeo, goldMat);
    archL.rotation.z = Math.PI * 0.94;
    this.machineGroup.add(archL);

    // Spinning crystal sphere cage assembly
    this.cageSpinner = new THREE.Group();
    this.machineGroup.add(this.cageSpinner);

    // Translucent crystal glass snow-globe shell
    const glassGeo = new THREE.SphereGeometry(CAGE_RADIUS, 48, 36);
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.09,
      roughness: 0.05,
      metalness: 0.04,
      reflectivity: 0.85,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      envMapIntensity: 0.55,
      depthWrite: false,
      side: THREE.FrontSide,
    });
    const glassSphere = new THREE.Mesh(glassGeo, glassMat);
    this.cageSpinner.add(glassSphere);

    // Crisp gold meridian ribs
    for (let i = 0; i < 4; i++) {
      const hoop = new THREE.Mesh(new THREE.TorusGeometry(CAGE_RADIUS + 0.02, 0.036, 12, 72), goldMat);
      hoop.rotation.y = (i / 4) * Math.PI;
      this.cageSpinner.add(hoop);
    }
    const eqHoop = new THREE.Mesh(new THREE.TorusGeometry(CAGE_RADIUS + 0.025, 0.045, 14, 72), goldMat);
    eqHoop.rotation.x = Math.PI / 2;
    this.cageSpinner.add(eqHoop);

    // Festive ruby & emerald accent rings around the globe
    const topRing = new THREE.Mesh(new THREE.TorusGeometry(CAGE_RADIUS * 0.72, 0.034, 12, 64), rubyMat);
    topRing.rotation.x = Math.PI / 2;
    topRing.position.y = CAGE_RADIUS * 0.7;
    this.cageSpinner.add(topRing);

    const botRing = new THREE.Mesh(new THREE.TorusGeometry(CAGE_RADIUS * 0.72, 0.034, 12, 64), emeraldMat);
    botRing.rotation.x = Math.PI / 2;
    botRing.position.y = -CAGE_RADIUS * 0.7;
    this.cageSpinner.add(botRing);

    // Tiny glittering jewel nodes along the equator
    const nodeGeo = new THREE.OctahedronGeometry(0.085, 0);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const col = bulbPalette[i % bulbPalette.length];
      const nm = new THREE.MeshStandardMaterial({
        color: col,
        emissive: col,
        emissiveIntensity: 1.5,
        metalness: 0.4,
        roughness: 0.12,
      });
      const node = new THREE.Mesh(nodeGeo, nm);
      node.position.set(Math.cos(a) * (CAGE_RADIUS + 0.05), 0, Math.sin(a) * (CAGE_RADIUS + 0.05));
      this.cageSpinner.add(node);
    }

    // Golden portal crown & spinning 3D North Star topper
    const crownBase = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.56, 0.24, 24), goldMat);
    crownBase.position.y = CAGE_RADIUS + 0.14;
    this.machineGroup.add(crownBase);

    const starShape = createStarShape(0.46, 0.2, 5);
    const starGeo = new THREE.ExtrudeGeometry(starShape, {
      depth: 0.12,
      bevelEnabled: true,
      bevelThickness: 0.04,
      bevelSize: 0.03,
      bevelSegments: 2,
    });
    starGeo.center();
    this.starMat = new THREE.MeshStandardMaterial({
      color: 0xffe67a,
      emissive: 0xffb703,
      emissiveIntensity: 1.75,
      metalness: 0.88,
      roughness: 0.15,
    });
    this.topStar = new THREE.Mesh(starGeo, this.starMat);
    this.topStar.position.y = CAGE_RADIUS + 0.68;
    this.machineGroup.add(this.topStar);

    // Portal glow sprite at ejection point
    this.portalSprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: createGlowSpriteTexture('#ffffff', 'rgba(255,214,90,0.8)'),
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        opacity: 0,
      })
    );
    this.portalSprite.position.set(0, CAGE_RADIUS + 0.25, 0.6);
    this.portalSprite.scale.set(2.4, 2.4, 1);
    this.machineGroup.add(this.portalSprite);
  }

  buildInnerBalls() {
    this.innerBallGroup = new THREE.Group();
    this.machineGroup.add(this.innerBallGroup);

    const ballGeo = new THREE.SphereGeometry(INNER_BALL_RADIUS, 20, 16);
    const capGeo = new THREE.CylinderGeometry(0.068, 0.08, 0.075, 10);
    const goldCapMat = new THREE.MeshStandardMaterial({ color: 0xffd166, metalness: 0.9, roughness: 0.2 });

    // Pre-build 5 crisp glossy materials (column colors with white medallion dot)
    const colMats = [0, 1, 2, 3, 4].map((idx) => {
      const num = idx * 15 + 8;
      const tex = this.getSmallTexture(num);
      return new THREE.MeshPhysicalMaterial({
        map: tex,
        roughness: 0.22,
        metalness: 0.06,
        clearcoat: 0.85,
        clearcoatRoughness: 0.1,
        envMapIntensity: 0.25,
      });
    });

    this.innerBalls = ALL_NUMBERS.map((num, idx) => {
      const info = getBallInfo(num);
      const grp = new THREE.Group();
      const sphere = new THREE.Mesh(ballGeo, colMats[info.colIdx]);
      const cap = new THREE.Mesh(capGeo, goldCapMat);
      cap.position.y = INNER_BALL_RADIUS * 0.98;
      grp.add(sphere, cap);

      // Fibonacci-ish scatter inside bottom half of globe
      const r = 0.55 + Math.cbrt((idx + 1) / 75) * (CAGE_RADIUS - INNER_BALL_RADIUS - 0.72);
      const theta = idx * 2.39996;
      const y = -1.55 + ((idx % 9) / 8) * 1.45;
      grp.position.set(Math.cos(theta) * r * 0.82, y, Math.sin(theta) * r * 0.82);

      const vel = new THREE.Vector3(
        (Math.random() - 0.5) * 0.04,
        (Math.random() - 0.5) * 0.04,
        (Math.random() - 0.5) * 0.04
      );
      this.innerBallGroup.add(grp);
      return { num, mesh: grp, vel, active: true, phase: Math.random() * Math.PI * 2 };
    });
  }

  getSmallTexture(num) {
    const info = getBallInfo(num);
    if (this.smallTextureCache.has(info.colIdx)) return this.smallTextureCache.get(info.colIdx);
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    const bg = ctx.createLinearGradient(0, 0, 0, 128);
    bg.addColorStop(0, info.light);
    bg.addColorStop(0.45, info.base);
    bg.addColorStop(1, info.deep);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 256, 128);
    ctx.fillStyle = 'rgba(255,228,120,0.5)';
    ctx.fillRect(0, 58, 256, 12);
    for (const u of [0.25, 0.75]) {
      ctx.beginPath();
      ctx.arc(256 * u, 64, 34, 0, Math.PI * 2);
      ctx.fillStyle = '#fff9ee';
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#ffd166';
      ctx.stroke();
      ctx.fillStyle = info.text;
      ctx.font = '700 40px "Fredoka", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(info.letter, 256 * u, 66);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    this.smallTextureCache.set(info.colIdx, tex);
    return tex;
  }

  getHeroTexture(num, forceRebuild = false) {
    if (!forceRebuild && this.textureCache.has(num)) {
      return this.textureCache.get(num);
    }
    if (this.textureCache.has(num)) {
      this.textureCache.get(num).dispose();
    }
    const tex = createBallTexture(num, 1024);
    this.textureCache.set(num, tex);
    return tex;
  }

  createOrnamentAssembly(num) {
    const group = new THREE.Group();
    const tex = this.getHeroTexture(num);
    const sphereGeo = new THREE.SphereGeometry(HERO_RADIUS, 64, 48);
    const sphereMat = new THREE.MeshPhysicalMaterial({
      map: tex,
      roughness: 0.24,
      metalness: 0.04,
      clearcoat: 0.65,
      clearcoatRoughness: 0.14,
      reflectivity: 0.7,
      envMapIntensity: 0.2,
    });
    const sphere = new THREE.Mesh(sphereGeo, sphereMat);
    sphere.name = 'heroSphere';
    group.add(sphere);

    // Real 3D metallic gold ornament crown & hanging ring
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xffd66b,
      emissive: 0x8a5200,
      emissiveIntensity: 0.25,
      metalness: 0.94,
      roughness: 0.16,
    });
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.30, 0.39, 0.28, 24), goldMat);
    cap.position.y = HERO_RADIUS * 0.985;
    group.add(cap);

    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.045, 12, 32), goldMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = HERO_RADIUS * 0.895;
    group.add(rim);

    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.04, 14, 32), goldMat);
    ring.position.y = HERO_RADIUS * 1.19;
    group.add(ring);

    return group;
  }

  buildHeroSystem() {
    this.heroHolder = new THREE.Group();
    this.heroHolder.position.set(0, 0.72, 3.6);
    this.scene.add(this.heroHolder);

    // Expanding glow halo ring behind hero ball
    this.haloRing = new THREE.Mesh(
      new THREE.TorusGeometry(HERO_RADIUS * 1.24, 0.055, 16, 80),
      new THREE.MeshBasicMaterial({
        color: 0xffe066,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
      })
    );
    this.haloRing.position.z = -0.35;
    this.heroHolder.add(this.haloRing);

    // Radiant starburst rays behind hero ball
    const rayTex = (() => {
      const c = document.createElement('canvas');
      c.width = 512;
      c.height = 512;
      const ctx = c.getContext('2d');
      ctx.translate(256, 256);
      const count = 16;
      for (let i = 0; i < count; i++) {
        ctx.save();
        ctx.rotate((i / count) * Math.PI * 2);
        const g = ctx.createLinearGradient(0, 0, 0, -250);
        g.addColorStop(0, 'rgba(255,244,180,0.85)');
        g.addColorStop(0.55, 'rgba(255,209,102,0.22)');
        g.addColorStop(1, 'rgba(255,209,102,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(-8, 0);
        ctx.lineTo(-34, -250);
        ctx.lineTo(34, -250);
        ctx.lineTo(8, 0);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      return t;
    })();
    this.starburst = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: rayTex,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    this.starburst.position.z = -0.6;
    this.starburst.scale.set(5.8, 5.8, 1);
    this.heroHolder.add(this.starburst);
  }

  buildAmbientSnow() {
    const count = 240;
    const pos = new Float32Array(count * 3);
    this.snowData = [];
    for (let i = 0; i < count; i++) {
      const x = (Math.random() - 0.5) * 24;
      const y = (Math.random() - 0.5) * 14;
      const z = -6 + Math.random() * 14;
      pos[i * 3] = x;
      pos[i * 3 + 1] = y;
      pos[i * 3 + 2] = z;
      this.snowData.push({
        speed: 0.45 + Math.random() * 0.85,
        drift: 0.3 + Math.random() * 0.6,
        phase: Math.random() * Math.PI * 2,
      });
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({
      map: createGlowSpriteTexture('#ffffff', 'rgba(255,245,210,0.45)'),
      size: 0.24,
      transparent: true,
      opacity: 0.82,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.snow = new THREE.Points(geo, mat);
    this.scene.add(this.snow);
  }

  buildSparkBurst() {
    const count = 110;
    const pos = new Float32Array(count * 3);
    this.sparkVels = [];
    for (let i = 0; i < count; i++) {
      pos[i * 3 + 1] = -99;
      this.sparkVels.push(new THREE.Vector3());
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.sparkMat = new THREE.PointsMaterial({
      map: createGlowSpriteTexture('#fffbe0', 'rgba(255,190,60,0.75)'),
      size: 0.38,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.sparks = new THREE.Points(geo, this.sparkMat);
    this.sparkLife = 0;
    this.scene.add(this.sparks);
  }

  emitSparks(origin, colorHex = 0xffe066, speed = 4.2) {
    const arr = this.sparks.geometry.attributes.position.array;
    this.sparkMat.color.setHex(colorHex);
    for (let i = 0; i < this.sparkVels.length; i++) {
      arr[i * 3] = origin.x;
      arr[i * 3 + 1] = origin.y;
      arr[i * 3 + 2] = origin.z;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const r = (0.35 + Math.random() * 0.9) * speed;
      this.sparkVels[i].set(
        Math.sin(phi) * Math.cos(theta) * r,
        Math.cos(phi) * r,
        Math.sin(phi) * Math.sin(theta) * r
      );
    }
    this.sparks.geometry.attributes.position.needsUpdate = true;
    this.sparkLife = 1.0;
  }

  refreshHeroFonts() {
    if (this.currentHeroNum !== null && this.heroMesh) {
      const tex = this.getHeroTexture(this.currentHeroNum, true);
      const sphere = this.heroMesh.getObjectByName('heroSphere');
      if (sphere && sphere.material) {
        sphere.material.map = tex;
        sphere.material.needsUpdate = true;
      }
    }
  }

  syncRemaining(remainingNumbers) {
    const set = new Set(remainingNumbers);
    for (const b of this.innerBalls) {
      b.active = set.has(b.num);
      b.mesh.visible = b.active;
    }
  }

  setHeroMesh(num) {
    if (this.heroMesh) {
      this.heroHolder.remove(this.heroMesh);
      this.heroMesh.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) o.material.dispose();
      });
      this.heroMesh = null;
    }
    if (num === null) {
      this.currentHeroNum = null;
      return;
    }
    this.currentHeroNum = num;
    this.heroMesh = this.createOrnamentAssembly(num);
    this.heroHolder.add(this.heroMesh);
    const info = getBallInfo(num);
    this.targetAccent.setHex(info.hex);
    this.haloRing.material.color.setHex(info.hex);
    this.heroSpot.color.setHex(info.hex);
  }

  showCurrentBall(num, immediate = true) {
    if (num === null) {
      this.clearHero();
      return;
    }
    this.setHeroMesh(num);
    this.mode = 'reveal';
    this.modeTime = immediate ? 1.0 : 0;
    this.heroHolder.position.set(0, 0.72, 3.6);
    this.heroHolder.scale.setScalar(1);
    this.heroMesh.rotation.set(0, 0, 0);
  }

  clearHero() {
    this.setHeroMesh(null);
    this.mode = 'idle';
    this.modeTime = 0;
    this.targetAccent.setHex(0xff2a5f);
    this.heroSpot.color.setHex(0xffe088);
    this.haloRing.material.opacity = 0;
    this.starburst.material.opacity = 0;
  }

  animateDraw(num, onImpact) {
    // Send previous hero flying gracefully away toward the bottom tray
    if (this.heroMesh) {
      this.exitingHero = {
        mesh: this.heroMesh,
        age: 0,
        startPos: this.heroMesh.getWorldPosition(new THREE.Vector3()),
      };
      this.scene.attach(this.heroMesh);
      this.heroMesh = null;
    }
    this.pendingNum = num;
    this.onImpact = onImpact || null;
    this.impactFired = false;
    this.mode = 'tumble';
    this.modeTime = 0;
  }

  triggerCelebration() {
    this.celebrationTimer = 4.2;
    this.emitSparks(new THREE.Vector3(0, 1.4, 2.5), 0xffe066, 6.4);
  }

  resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.camera.aspect = w / h;
    // Scale camera distance gently on narrow/portrait screens so globe & hero always fit
    const aspectFit = w < h ? 1.38 : w / h < 1.35 ? 1.15 : 1.0;
    this.baseCamZ = 11.4 * aspectFit;
    this.camera.position.z = this.baseCamZ;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
    this.composer.setSize(w, h);
    this.bloomPass.setSize(w, h);
  }

  loop() {
    this.rafId = requestAnimationFrame(this.loop);
    const dt = Math.min(this.clock.getDelta(), 0.05);
    this.elapsed += dt;
    this.modeTime += dt;

    // Update exiting previous hero ball flying toward bottom tray
    if (this.exitingHero) {
      const e = this.exitingHero;
      e.age += dt;
      const t = Math.min(1, e.age / 0.42);
      const ease = t * t * (3 - 2 * t);
      e.mesh.position.set(
        THREE.MathUtils.lerp(e.startPos.x, 0, ease),
        THREE.MathUtils.lerp(e.startPos.y, -4.4, ease),
        THREE.MathUtils.lerp(e.startPos.z, 2.2, ease)
      );
      e.mesh.scale.setScalar(1 - ease * 0.78);
      e.mesh.rotation.x += dt * 4;
      if (t >= 1) {
        this.scene.remove(e.mesh);
        e.mesh.traverse((o) => {
          if (o.geometry) o.geometry.dispose();
          if (o.material) o.material.dispose();
        });
        this.exitingHero = null;
      }
    }

    // Mode state machine
    let targetSpin = 0.28;
    let machineTargetZ = 0;
    let machineTargetY = 0.35;
    let machineTargetScale = 1.0;
    let camTargetZ = this.baseCamZ;
    let portalTargetOp = 0;

    if (this.mode === 'tumble') {
      targetSpin = 4.6;
      camTargetZ = this.baseCamZ - 0.85;
      machineTargetScale = 1.08;
      if (this.modeTime > 1.0) portalTargetOp = (this.modeTime - 1.0) * 3.0;
      if (this.modeTime >= 1.32) {
        this.setHeroMesh(this.pendingNum);
        this.mode = 'eject';
        this.modeTime = 0;
        const info = getBallInfo(this.pendingNum);
        this.emitSparks(new THREE.Vector3(0, CAGE_RADIUS + 0.5, 0.7), info.hex, 4.8);
      }
    } else if (this.mode === 'eject') {
      targetSpin = 1.9;
      portalTargetOp = Math.max(0, 1 - this.modeTime * 2.2);
      const t = Math.min(1, this.modeTime / 0.58);
      // Smooth overshoot ease-out pop
      const c1 = 1.70158;
      const c3 = c1 + 1;
      const ease = 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);

      // Arc from top of dome out to front spotlight
      const px = 0;
      const py = THREE.MathUtils.lerp(CAGE_RADIUS + 0.35, 0.72, ease) + Math.sin(t * Math.PI) * 0.95;
      const pz = THREE.MathUtils.lerp(0.2, 3.6, ease);
      this.heroHolder.position.set(px, py, pz);
      this.heroHolder.scale.setScalar(THREE.MathUtils.lerp(0.24, 1.0, ease));
      if (this.heroMesh) {
        this.heroMesh.rotation.y = (1 - Math.min(1, t * 1.15)) * Math.PI * 2;
        this.heroMesh.rotation.x = Math.sin(t * Math.PI) * -0.25;
      }

      if (t >= 0.85 && !this.impactFired) {
        this.impactFired = true;
        const info = getBallInfo(this.currentHeroNum);
        this.emitSparks(new THREE.Vector3(0, 0.72, 3.6), info.hex, 5.2);
        if (this.onImpact) this.onImpact(this.currentHeroNum);
      }
      if (t >= 1) {
        this.mode = 'reveal';
        this.modeTime = 0;
      }
    } else if (this.mode === 'reveal') {
      machineTargetZ = -1.95;
      machineTargetY = 0.0;
      machineTargetScale = 0.86;
      targetSpin = 0.36;
      if (this.heroMesh) {
        // Gentle proud sway so front medallion ALWAYS faces the venue audience clearly
        this.heroHolder.position.set(0, 0.72 + Math.sin(this.elapsed * 1.9) * 0.09, 3.6);
        this.heroHolder.scale.setScalar(1 + Math.sin(this.elapsed * 2.2) * 0.015);
        this.heroMesh.rotation.y = Math.sin(this.elapsed * 1.05) * 0.24; // ±13.7°
        this.heroMesh.rotation.x = Math.sin(this.elapsed * 0.85) * 0.06;
        this.heroMesh.rotation.z = Math.sin(this.elapsed * 0.72) * 0.04;
      }
    } else {
      // Idle showcase
      machineTargetY = 0.35 + Math.sin(this.elapsed * 1.1) * 0.06;
    }

    if (this.celebrationTimer > 0) {
      this.celebrationTimer -= dt;
      targetSpin = Math.max(targetSpin, 2.2);
    }

    // Smoothly interpolate cage & camera transforms
    this.spinEnergy = THREE.MathUtils.lerp(this.spinEnergy, targetSpin, dt * 4.2);
    this.machineGroup.position.z = THREE.MathUtils.lerp(this.machineGroup.position.z, machineTargetZ, dt * 4);
    this.machineGroup.position.y = THREE.MathUtils.lerp(this.machineGroup.position.y, machineTargetY, dt * 4);
    const ms = THREE.MathUtils.lerp(this.machineGroup.scale.x, machineTargetScale, dt * 4);
    this.machineGroup.scale.setScalar(ms);
    this.camera.position.z = THREE.MathUtils.lerp(this.camera.position.z, camTargetZ, dt * 3.5);

    this.cageSpinner.rotation.y += dt * this.spinEnergy * 0.85;
    this.cageSpinner.rotation.x = Math.sin(this.elapsed * (0.7 + this.spinEnergy * 0.35)) * (0.08 + this.spinEnergy * 0.03);
    this.topStar.rotation.y += dt * (1.1 + this.spinEnergy * 0.9);
    this.starMat.emissiveIntensity = 1.55 + Math.sin(this.elapsed * 4.5) * 0.35 + this.spinEnergy * 0.14;
    this.portalSprite.material.opacity = THREE.MathUtils.lerp(this.portalSprite.material.opacity, portalTargetOp, dt * 10);

    // Carousel pedestal chasing fairy lights
    const chaseSpeed = this.mode === 'tumble' ? 14 : this.celebrationTimer > 0 ? 11 : 3.2;
    this.pedestalBulbs.forEach((bulb, i) => {
      const wave = 0.5 + 0.5 * Math.sin(this.elapsed * chaseSpeed - i * 0.78);
      bulb.material.emissiveIntensity = 0.45 + wave * 2.1;
      const sc = 0.9 + wave * 0.25;
      bulb.scale.setScalar(sc);
    });

    // Simulate inner tumbling ornament balls inside spherical dome
    const maxR = CAGE_RADIUS - INNER_BALL_RADIUS - 0.16;
    const turbulence = this.mode === 'tumble' ? 0.068 : 0.008;
    const swirl = this.mode === 'tumble' ? 0.085 : 0.012;
    for (const b of this.innerBalls) {
      if (!b.active) continue;
      const p = b.mesh.position;
      const v = b.vel;
      // Gravity & vortex swirl
      v.y -= this.mode === 'tumble' ? 0.0012 : 0.0028;
      v.x += (-p.z * swirl + Math.sin(this.elapsed * 3.1 + b.phase) * turbulence) * 0.22;
      v.z += (p.x * swirl + Math.cos(this.elapsed * 2.8 + b.phase) * turbulence) * 0.22;
      if (this.mode === 'tumble') {
        v.y += Math.sin(this.elapsed * 6.5 + b.phase * 2) * 0.0075;
      }
      v.multiplyScalar(0.96);
      p.add(v);

      const len = p.length();
      if (len > maxR) {
        p.multiplyScalar(maxR / len);
        const normal = p.clone().normalize();
        const dot = v.dot(normal);
        if (dot > 0) v.addScaledVector(normal, -1.65 * dot);
      }
      b.mesh.rotation.x += v.z * 1.4;
      b.mesh.rotation.y += dt * (0.6 + this.spinEnergy * 0.6);
    }

    // Hero halo & starburst reveal pulse
    const showHalo = this.mode === 'reveal' && this.currentHeroNum !== null;
    this.haloRing.material.opacity = THREE.MathUtils.lerp(
      this.haloRing.material.opacity,
      showHalo ? 0.72 + Math.sin(this.elapsed * 3.2) * 0.18 : 0,
      dt * 4.5
    );
    const haloScale = showHalo ? 1.0 + Math.sin(this.elapsed * 2.4) * 0.05 : 0.7;
    this.haloRing.scale.setScalar(THREE.MathUtils.lerp(this.haloRing.scale.x, haloScale, dt * 5));

    this.starburst.material.opacity = THREE.MathUtils.lerp(
      this.starburst.material.opacity,
      showHalo ? 0.38 : 0,
      dt * 3.5
    );
    this.starburst.material.rotation += dt * 0.22;

    // Ambient snowfall
    const snowArr = this.snow.geometry.attributes.position.array;
    for (let i = 0; i < this.snowData.length; i++) {
      const sd = this.snowData[i];
      snowArr[i * 3 + 1] -= sd.speed * dt;
      snowArr[i * 3] += Math.sin(this.elapsed * sd.drift + sd.phase) * dt * 0.28;
      if (snowArr[i * 3 + 1] < -7) {
        snowArr[i * 3 + 1] = 7.5;
        snowArr[i * 3] = (Math.random() - 0.5) * 24;
      }
    }
    this.snow.geometry.attributes.position.needsUpdate = true;

    // Spark burst update
    if (this.sparkLife > 0) {
      this.sparkLife = Math.max(0, this.sparkLife - dt * 0.92);
      const spArr = this.sparks.geometry.attributes.position.array;
      for (let i = 0; i < this.sparkVels.length; i++) {
        const vel = this.sparkVels[i];
        vel.y -= dt * 3.4;
        vel.multiplyScalar(0.97);
        spArr[i * 3] += vel.x * dt;
        spArr[i * 3 + 1] += vel.y * dt;
        spArr[i * 3 + 2] += vel.z * dt;
      }
      this.sparks.geometry.attributes.position.needsUpdate = true;
      this.sparkMat.opacity = this.sparkLife;
    }

    // Update dynamic stage shader backdrop
    this.bgMesh.material.uniforms.uTime.value = this.elapsed;
    this.bgMesh.material.uniforms.uSpin.value = Math.min(1, this.spinEnergy / 4.2);
    this.bgMesh.material.uniforms.uAccent.value.lerp(this.targetAccent, dt * 3.2);

    this.composer.render();
  }
}
