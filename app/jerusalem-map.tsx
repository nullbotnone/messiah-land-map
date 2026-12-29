'use client';

import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { buildJerusalemScene, disposeJerusalem } from './jerusalem-scene';
import { cityGround, jerusalemSites, landformLabels, PLATFORM, SOURCES, type JerusalemSite } from './jerusalem-data';
import { toTraditional } from './zh-hant';

type Lang = 'hans' | 'hant' | 'en';
type Viewer = {
  focus: (site?: JerusalemSite) => void;
  focusPoint: (x: number, z: number) => void;
  zoom: (factor: number) => void;
  north: () => void;
  top: () => void;
  setShadows: (enabled: boolean) => void;
};
type Layers = { housing: boolean; walls: boolean; roads: boolean; labels: boolean; shadows: boolean };

// Camera offsets in metres, relative to each site's anchor. Face the
// sanctuary from the east and look down into the smaller excavations.
const siteViews: Record<string, [number, number, number, number]> = {
  temple: [214, 134, 93, 11],
  'royal-stoa': [-125, 112, 254, 4],
  robinson: [-44, 31, 64, 8],
  wilson: [-35, 26, -73, 9],
  antonia: [87, 84, 126, 24],
  palace: [236, 318, -274, 16],
  bethesda: [59, 102, 89, 4],
  siloam: [69, 85, -62, 3],
  podium: [-5, 4.4, 4.8, 0.6],
  upper: [27, 42, 16, 5],
  lower: [240, 225, 192, 8],
  gihon: [55, 47, 50, 4],
  'kidron-tombs': [-75, 34, 25, 7],
  golgotha: [-80, 76, 48, 7],
  gethsemane: [121, 98, 96, 5],
  olives: [470, 289, 90, 0],
  bezetha: [-45, 192, 188, 5],
  zion: [160, 180, 120, 7],
  hinnom: [-72, 140, 230, 5],
};
const overviewNames: Record<string, [string, string]> = {
  temple: ['圣殿', 'Temple'],
  palace: ['希律王宫', 'Herod’s Palace'],
  siloam: ['西罗亚池', 'Siloam'],
  bethesda: ['毕士大池', 'Bethesda'],
  golgotha: ['各各他', 'Golgotha'],
  gethsemane: ['客西马尼', 'Gethsemane'],
  upper: ['上城', 'Upper City'],
  lower: ['下城', 'Lower City'],
};

/** The city view is unmounted when the reader goes back to the regional map, so
 * the chosen site is kept here rather than lost with the WebGL context. */
let lastSelected = 'temple';

/** Ground under a site — the esplanade itself for anything standing on it. */
const siteGround = (site: { x: number; z: number; onPlatform?: boolean }) =>
  site.onPlatform ? PLATFORM.top : cityGround(site.x, site.z);

export default function JerusalemMap({ lang, onReturn }: { lang: Lang; onReturn: () => void }) {
  const t = (zh: string, en: string) => lang === 'en' ? en : lang === 'hant' ? toTraditional(zh) : zh;
  const host = useRef<HTMLDivElement>(null);
  const labelRefs = useRef(new Map<string, HTMLElement>());
  const viewer = useRef<Viewer | null>(null);
  const layersRef = useRef<ReturnType<typeof buildJerusalemScene> | null>(null);
  const selectedRef = useRef(lastSelected);
  const [selected, setSelected] = useState(lastSelected);
  const [selectedLandform, setSelectedLandform] = useState<string | null>(null);
  const [layers, setLayers] = useState<Layers>({ housing: true, walls: true, roads: true, labels: true, shadows: true });
  const [failed, setFailed] = useState(false);
  const active = jerusalemSites.find((s) => s.id === selected)!;

  useEffect(() => {
    const element = host.current;
    if (!element) return;
    const el = element;
    let renderer: THREE.WebGLRenderer;
    // Preserve depth precision for centimetre-scale relief in both the
    // street close-ups and the kilometre-wide overview.
    try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, logarithmicDepthBuffer: true }); }
    catch {
      // Renderer availability is determined by this external browser API.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setFailed(true);
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor('#081619', 1);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1;
    renderer.shadowMap.enabled = false;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    el.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    const fog = new THREE.Fog('#736e5d', 1750, 3950);
    scene.fog = fog;
    scene.add(new THREE.HemisphereLight('#f4f6ff', '#ae9885', 1.03));
    const sun = new THREE.DirectionalLight('#fff1d7', 2.15);
    renderer.shadowMap.autoUpdate = false;
    const placeSun = (x: number, z: number, extent: number) => {
      sun.target.position.set(x, cityGround(x, z), z);
      sun.position.copy(sun.target.position).add(new THREE.Vector3(910, 830, -395));
      Object.assign(sun.shadow.camera, { left: -extent, right: extent, top: extent, bottom: -extent, near: 100, far: 2900 });
      sun.shadow.camera.updateProjectionMatrix();
      sun.shadow.normalBias = Math.min(0.42, extent / 1500);
      sun.shadow.bias = -0.000018;
      renderer.shadowMap.needsUpdate = true;
    };
    const shadowSize = Math.min(el.clientWidth < 760 ? 2048 : 4096, renderer.capabilities.maxTextureSize);
    sun.shadow.mapSize.set(shadowSize, shadowSize);
    scene.add(sun, sun.target);
    const city = buildJerusalemScene();
    city.root.traverse((object) => {
      if (object instanceof THREE.Mesh) { object.castShadow = !object.receiveShadow; object.receiveShadow = true; }
    });
    layersRef.current = city;
    scene.add(city.root);
    const camera = new THREE.PerspectiveCamera(42, 1, 0.35, 10000);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.09;
    controls.minDistance = 5;
    controls.maxDistance = 5100;
    controls.maxPolarAngle = Math.PI / 2 - 0.06;
    controls.enablePan = true;
    controls.mouseButtons = { LEFT: THREE.MOUSE.ROTATE, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.PAN };
    const framing = () => Math.max(1, 1.04 * el.clientHeight / el.clientWidth);
    let overview = true;
    const defaultView = () => {
      overview = true;
      controls.target.set(-260, 126, 307);
      const scale = Math.max(1, 1.22 * el.clientHeight / el.clientWidth);
      camera.position.set(805, 1130, 1120).multiplyScalar(scale).add(controls.target);
      placeSun(-240, 230, 1010);
      controls.update();
    };
    defaultView();
    let animation = 0;
    let awakeUntil = 0;
    const position = new THREE.Vector3();
    const wake = () => {
      awakeUntil = performance.now() + 1200;
      if (!animation) animation = requestAnimationFrame(render);
    };
    function render() {
      animation = 0;
      controls.update();
      const current = jerusalemSites.find((s) => s.id === selectedRef.current)!;
      const distance = camera.position.distanceTo(controls.target);
      const far = distance > 800;
      const radius = sun.shadow.camera.right;
      if (renderer.shadowMap.enabled && (distance > radius * 2 || controls.target.distanceTo(sun.target.position) > radius * 0.65)) {
        placeSun(controls.target.x, controls.target.z, Math.max(150, distance, Math.abs(controls.target.y - cityGround(controls.target.x, controls.target.z)) * 2));
      }
      const close = distance < 480;
      fog.near = Math.max(1750, distance - 120);
      fog.far = fog.near + 2400;
      el.parentElement?.classList.toggle('city-close', close);
      renderer.render(scene, camera);
      const taken: { x: number; y: number; w: number; h: number }[] = [];
      for (const site of [...jerusalemSites, ...landformLabels].sort((a, b) => Number(b.id === current.id) - Number(a.id === current.id))) {
        const button = labelRefs.current.get(site.id);
        if (!button) continue;
        const active = site.id === current.id;
        if (close || (far && !active && !overviewNames[site.id]) || (site.id === 'podium' && !city.roads.visible)) {
          button.style.visibility = 'hidden';
          continue;
        }
        const lift = site.id === 'temple' ? 65 : site.id === 'palace' ? 45 : site.id === 'antonia' ? 50 : 16;
        position.set(site.x, siteGround(site) + lift, site.z).project(camera);
        const x = (position.x + 1) / 2 * el.clientWidth;
        const y = (1 - position.y) / 2 * el.clientHeight - 30;
        const w = button.offsetWidth || 120, h = 30;
        const collision = taken.some((b) => Math.abs(x - b.x) < (w + b.w) / 2 + 6 && Math.abs(y - b.y) < (h + b.h) / 2 + 6);
        const heading = x - w / 2 < 230 && y < 148;
        const toolbar = x + w / 2 > el.clientWidth - 65 && y < 285;
        const visible = position.z > -1 && position.z < 1 && x > w / 2 + 6 && x < el.clientWidth - w / 2 - 6
          && y > 42 && y < el.clientHeight - 100 && !heading && !toolbar && !collision;
        button.style.left = `${x}px`; button.style.top = `${y}px`;
        button.style.visibility = visible ? 'visible' : 'hidden';
        if (visible) taken.push({ x, y, w, h });
      }
      const compass = el.parentElement?.querySelector<HTMLElement>('.city-north-arrow');
      if (compass) compass.style.transform = `rotate(${-controls.getAzimuthalAngle()}rad)`;
      if (!animation && performance.now() < awakeUntil) animation = requestAnimationFrame(render);
    }
    let shadowsEnabled = false;
    viewer.current = {
      focus(site) {
        if (!site) defaultView();
        else {
          overview = false;
          const [dx, dy, dz, lift] = siteViews[site.id] ?? [170, 160, 200, 8];
          const x = site.id === 'temple' ? 44 : site.x;
          controls.target.set(x, siteGround(site) + lift, site.z);
          camera.position.set(dx, dy, dz).multiplyScalar(framing()).add(controls.target);
          placeSun(site.x, site.z, Math.max(55, Math.hypot(dx, dy, dz) * 1.25));
          controls.update();
        }
        wake();
      },
      focusPoint(x, z) {
        overview = false; placeSun(x, z, 1100);
        const y = cityGround(x, z);
        controls.target.set(x, y, z);
        camera.position.set(x - 480, y + 550, z + 710);
        controls.update();
        wake();
      },
      zoom(factor) {
        if (factor !== 1) overview = false;
        const delta = camera.position.clone().sub(controls.target);
        delta.setLength(Math.max(controls.minDistance, Math.min(controls.maxDistance, delta.length() / factor)));
        camera.position.copy(controls.target).add(delta); controls.update(); wake();
      },
      north() {
        overview = false;
        const distance = camera.position.distanceTo(controls.target);
        const polar = controls.getPolarAngle();
        camera.position.copy(controls.target).add(new THREE.Vector3(0, Math.cos(polar) * distance, Math.sin(polar) * distance));
        controls.update(); wake();
      },
      top() {
        overview = false;
        const distance = camera.position.distanceTo(controls.target);
        camera.position.copy(controls.target).add(new THREE.Vector3(0, distance, 1));
        controls.update(); wake();
      },
      setShadows(enabled) {
        renderer.shadowMap.needsUpdate = true;
        if (shadowsEnabled === enabled) return;
        shadowsEnabled = enabled;
        renderer.shadowMap.enabled = enabled;
        renderer.shadowMap.needsUpdate = true;
        sun.castShadow = enabled;
        scene.traverse((object) => {
          if (object instanceof THREE.Mesh) {
            if (Array.isArray(object.material)) {
              object.material.forEach((m) => { m.needsUpdate = true; });
            } else if (object.material) {
              object.material.needsUpdate = true;
            }
          }
        });
        wake();
      },
    };
    const resize = new ResizeObserver(() => {
      if (!el.clientWidth || !el.clientHeight) return;
      if (overview) defaultView();
      renderer.setSize(el.clientWidth, el.clientHeight);
      camera.aspect = el.clientWidth / el.clientHeight; camera.updateProjectionMatrix(); wake();
    });
    resize.observe(el);
    controls.addEventListener('change', wake);
    controls.addEventListener('start', () => { overview = false; });
    const raycaster = new THREE.Raycaster();
    let down = { x: 0, y: 0 };
    const pointerDown = (e: PointerEvent) => { down = { x: e.clientX, y: e.clientY }; wake(); };
    const pointerUp = (e: PointerEvent) => {
      if (e.button !== 0 || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 5) return;
      const rect = renderer.domElement.getBoundingClientRect();
      raycaster.setFromCamera(new THREE.Vector2((e.clientX - rect.left) / rect.width * 2 - 1, 1 - (e.clientY - rect.top) / rect.height * 2), camera);
      // Test the complete scene, so terrain and housing can occlude a landmark.
      const hit = raycaster.intersectObjects(city.root.children, true)[0];
      let obj: THREE.Object3D | null = hit?.object ?? null;
      while (obj) {
        if (obj.userData.siteId) { setSelectedLandform(null); setSelected(obj.userData.siteId); break; }
        obj = obj.parent;
      }
      wake();
    };
    const contextLost = (e: Event) => { e.preventDefault(); setFailed(true); };
    renderer.domElement.addEventListener('pointerdown', pointerDown);
    renderer.domElement.addEventListener('pointerup', pointerUp);
    renderer.domElement.addEventListener('webglcontextlost', contextLost);
    const key = (e: KeyboardEvent) => {
      if (e.target !== el) return;
      const offset = camera.position.clone().sub(controls.target);
      if (e.key === '+' || e.key === '=') viewer.current?.zoom(1.25);
      else if (e.key === '-') viewer.current?.zoom(0.8);
      else if (e.key === '0') viewer.current?.focus();
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        offset.applyAxisAngle(new THREE.Vector3(0, 1, 0), e.key === 'ArrowLeft' ? -0.12 : 0.12);
        camera.position.copy(controls.target).add(offset);
      } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        const spherical = new THREE.Spherical().setFromVector3(offset);
        spherical.phi = THREE.MathUtils.clamp(spherical.phi + (e.key === 'ArrowUp' ? -0.1 : 0.1), 0.01, controls.maxPolarAngle);
        camera.position.copy(controls.target).add(new THREE.Vector3().setFromSpherical(spherical));
      } else return;
      e.preventDefault(); controls.update(); wake();
    };
    el.addEventListener('keydown', key);
    wake();
    return () => {
      resize.disconnect(); cancelAnimationFrame(animation);
      controls.removeEventListener('change', wake); controls.dispose();
      el.removeEventListener('keydown', key);
      renderer.domElement.removeEventListener('pointerdown', pointerDown);
      renderer.domElement.removeEventListener('pointerup', pointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', contextLost);
      disposeJerusalem(city.root);
      sun.shadow.dispose();
      renderer.dispose(); renderer.forceContextLoss(); renderer.domElement.remove();
      viewer.current = null; layersRef.current = null;
    };
  }, []);

  useEffect(() => {
    selectedRef.current = selected;
    lastSelected = selected;
    const list = host.current?.closest('.city-map')?.querySelector<HTMLElement>('.city-site-list');
    const item = list?.querySelector<HTMLElement>('.active');
    if (list && item && list.scrollHeight > list.clientHeight) {
      const offset = item.getBoundingClientRect().top - list.getBoundingClientRect().top;
      if (offset < 0 || offset + item.offsetHeight > list.clientHeight) list.scrollTop += offset - list.clientHeight / 2;
    }
    // A small zoom of 1 redraws the highlight and labels without moving the view.
    viewer.current?.zoom(1);
  }, [selected, lang]);
  useEffect(() => {
    const city = layersRef.current;
    if (!city) return;
    city.housing.visible = layers.housing; city.walls.visible = layers.walls; city.roads.visible = layers.roads;
    viewer.current?.setShadows(layers.shadows);
    viewer.current?.zoom(1);
  }, [layers]);

  const choose = (site: JerusalemSite) => {
    setSelected(site.id);
    setSelectedLandform(null);
    if (site.id === 'podium' && !layers.roads) setLayers(v => ({ ...v, roads: true }));
    viewer.current?.focus(site);
    const canvas = host.current;
    if (canvas && !failed && canvas.getBoundingClientRect().top < -80) canvas.scrollIntoView({ block: 'start' });
  };
  const chooseLandform = (label: (typeof landformLabels)[number]) => {
    setSelectedLandform(label.id);
    viewer.current?.focusPoint(label.x, label.z);
  };
  return (
    <div className="city-map" data-no-convert>
      <div className="city-viewer">
        <div className="city-heading">
          <span>JERUSALEM · c. AD 30</span>
          <h2>{t('耶路撒冷', 'Jerusalem')} <em>3D</em></h2>
          <p className="city-overview-caption">{t('两座山脊之间，一座圣城', 'A sacred city between the ridges')}</p>
          <p className="city-site-caption">{t(active.name, active.en)}</p>
        </div>
        <div className="city-canvas-host" ref={host} tabIndex={0} role="region" aria-label={t('耶路撒冷三维地图 · 拖动旋转，右键平移，滚轮缩放，方向键旋转，加减号缩放', 'Jerusalem 3D map · drag to orbit, right-drag to pan, scroll to zoom, arrows to orbit, plus and minus to zoom')}>
          {!failed && <div className="city-labels" hidden={!layers.labels}>
            {jerusalemSites.map((site) => <button key={site.id} ref={(el) => { if (el) labelRefs.current.set(site.id, el); else labelRefs.current.delete(site.id); }} className={`city-label ${selected === site.id ? 'active' : ''}`} aria-label={t(site.name, site.en)} onClick={() => choose(site)}>{overviewNames[site.id] ? t(...overviewNames[site.id]) : t(site.name, site.en)}</button>)}
            {landformLabels.map((label) => <button key={label.id} type="button" ref={(el) => { if (el) labelRefs.current.set(label.id, el); else labelRefs.current.delete(label.id); }} className={`city-label city-landform-label ${selectedLandform === label.id ? 'active' : ''}`} onClick={() => chooseLandform(label)} aria-pressed={selectedLandform === label.id} aria-label={t(`聚焦${label.name}`, `Focus on ${label.en}`)} title={t(`聚焦${label.name}`, `Focus on ${label.en}`)}>{t(label.name, label.en)}</button>)}
          </div>}
        </div>
        {failed && <div className="city-fallback" role="status"><p>{t('浏览器暂时无法显示 3D 地图，仍可在右侧浏览地点与重建资料。', '3D rendering is unavailable in this browser. The site guide and reconstruction sources remain accessible.')}</p><button onClick={onReturn}>{t('返回以色列地图', 'Return to Israel map')}</button></div>}
        <div className="city-tools" aria-label={t('城市视图控制', 'City view controls')}>
          <button onClick={() => viewer.current?.north()} aria-label={t('正北朝上', 'Face north')} title={t('正北朝上', 'Face north')}><span className="city-north-arrow">↑</span></button>
          <button onClick={() => viewer.current?.zoom(1.25)} aria-label={t('放大', 'Zoom in')} title={t('放大', 'Zoom in')}>＋</button>
          <button onClick={() => viewer.current?.zoom(0.8)} aria-label={t('缩小', 'Zoom out')} title={t('缩小', 'Zoom out')}>−</button>
          <button onClick={() => viewer.current?.focus()} aria-label={t('全城总览', 'Full city view')} title={t('全城总览', 'Full city view')}>⌂</button>
          <button onClick={() => viewer.current?.top()} aria-label={t('俯瞰视角', 'Top-down view')} title={t('俯瞰视角', 'Top-down view')}>⊡</button>
          <button
            className={layers.shadows ? 'on' : ''}
            onClick={() => setLayers((v) => ({ ...v, shadows: !v.shadows }))}
            aria-pressed={layers.shadows}
            aria-label={t('切换阴影效果', 'Toggle shadow effect')}
            title={t(layers.shadows ? '关闭阴影' : '开启阴影', layers.shadows ? 'Turn off shadow' : 'Turn on shadow')}
          >
            ◐
          </button>
        </div>
        <div className="city-terrain-key">
          <b>{t('橄榄山 810 → 汲沦谷 660 → 圣殿山 740 → 中央谷 720 → 上城 775（米）', 'Olives 810 → Kidron 660 → Temple Mount 740 → Central Valley 720 → Upper City 775 (m)')}</b>
          <span>{t('古地形估算 · 单位为米 · 高差未额外放大', 'Approximate ancient elevations · metres above sea level · true vertical scale')}</span>
        </div>
        <p className="city-gesture">{t('拖动旋转 · 右键拖动平移 · 滚轮缩放 · 双指缩放和平移', 'Drag to orbit · right-drag to pan · scroll to zoom · two fingers to zoom and pan')}</p>
      </div>
      <aside className="city-sidebar" aria-label={t('耶路撒冷地点与资料', 'Jerusalem sites and sources')}>
        <button className="city-return" onClick={onReturn}>← {t('返回以色列地图', 'Return to Israel map')}</button>
        <div className="city-era">{t('公元 30 年左右 · 第二圣殿时期', 'c. AD 30 · Second Temple period')}</div>
        <div className="city-site-list" aria-label={t('城市地点', 'City sites')}>
          {jerusalemSites.map((site, i) => <button key={site.id} className={selected === site.id ? 'active' : ''} aria-pressed={selected === site.id} onClick={() => choose(site)}><small>{String(i + 1).padStart(2, '0')}</small>{t(site.name, site.en)}<span>↗</span></button>)}
        </div>
        <div className="city-layers" aria-label={t('城市图层', 'City layers')}>
          {([
            ['housing', t('住宅', 'Houses')],
            ['walls', t('城墙', 'Walls')],
            ['roads', t('阶梯朝圣街道', 'Stepped street')],
            ['labels', t('标注', 'Labels')],
          ] as const).map(([key, label]) => (
            <button
              key={key}
              aria-pressed={layers[key]}
              className={layers[key] ? 'on' : ''}
              onClick={() => setLayers((v) => ({ ...v, [key]: !v[key] }))}
            >
              <i />{label}
            </button>
          ))}
        </div>
        <article className="city-detail" aria-live="polite">
          <span>{t(active.certainty, active.enCertainty)}</span>
          <h3>{t(active.name, active.en)}</h3>
          <p>{t(active.description, active.enDescription)}</p>
          <small className="city-reference">{active.reference}</small>
          <button className="city-focus" onClick={() => choose(active)}>{t('近看此处', 'Explore this site')} ↗</button>
          <div className="city-source-links">{active.sources.map((key) => <a key={key} href={SOURCES[key].url} target="_blank" rel="noreferrer">{SOURCES[key].title} ↗</a>)}</div>
        </article>
        <details className="city-method">
          <summary>{t('重建依据与不确定性', 'Reconstruction and uncertainty')}</summary>
          <p>{t('参考约瑟夫斯、《米示拿·中门》、历年发掘报告与以色列博物馆模型。博物馆模型表现公元 66 年；本图以约公元 30 年为准，不显示亚基帕一世后来开始修建的第三道城墙。', 'Informed by Josephus, Mishnah Middot, excavation reports and the Israel Museum model. The museum depicts AD 66; this reconstruction targets c. AD 30 and omits the third wall begun later under Agrippa I.')}</p>
          <p>{t('位置参考现存遗址、文献与传统。以现代 SRTM 高程为基础，估算古代谷底、池岸与街道的高度。圣殿山平台依现存挡土墙的实际轮廓（南 280、北 315、西 485、东 470 米）建模，殿宇与庭院按文献尺寸换算（1 肘 = 0.5 米），立面、住宅分布、城门位置与园林为示意。', 'Positions combine surviving remains, texts and later traditions. Ancient valley floors, pool banks and street levels are estimated from modern SRTM terrain. The esplanade follows the surviving retaining walls (280 m south, 315 north, 485 west, 470 east); the sanctuary and courts are converted from the literary dimensions at one cubit = 0.5 m. Facades, housing patterns, city gate locations and gardens are illustrative.')}</p>
          <div className="city-wall-key"><i />{t('第一道城墙 · 近似复原', 'First wall · approximate')}<i className="inferred" />{t('第二道城墙 · 推定走向', 'Second wall · inferred course')}</div>
          {Object.values(SOURCES).map((source) => <a key={source.url} href={source.url} target="_blank" rel="noreferrer">{source.title} ↗</a>)}
        </details>
      </aside>
    </div>
  );
}
