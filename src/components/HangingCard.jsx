import * as THREE from "three";
import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";
import {
  Physics, RigidBody, CuboidCollider, BallCollider,
  useRopeJoint, useSphericalJoint, interactionGroups,
} from "@react-three/rapier";
import "./HangingCard.css";

/* world units: the camera shows 5.77 units of height, mapped onto the section's height */
const CW = 1.6, CH = 2.25, T = 0.03;     // card width / height / thickness
const HW = 1.78, HH = 2.45, HT = 0.085;  // outer surrounding crystal holder dimensions
const HOLE = 1.18;                       // slot in the holder's top tab above card centre
const SW = 0.24;                         // strap width
const ANCHOR_Y = 3.8;                    // strap is fixed above the top edge of the section
const SEG_LEN = 0.78;                    // 3 rope segments (2.34 units) -> hangs comfortably lower over col 04
const SCROLL_FORCE = 0.005;              // how hard scrolling flings the card
const GRAVITY = -22;
const FONT = 'Inter, "Helvetica Neue", Arial, sans-serif';
const NONE = interactionGroups(1, []);   // nothing collides with anything

/* ---------------- textures (drawn with canvas, no image files needed) ---------------- */
const BARS = [3,2,5,2,2,3,5,2,3,3,2,5,2,3,2,2,5,3,2,3,5,2,2,3,2,5,3,2,3,2,2,5,3,2,4,2];
function holeAt(x) {
  x.save(); x.fillStyle = "#12040a"; x.beginPath(); x.arc(512, 66, 28, 0, 7); x.fill();
  x.strokeStyle = "rgba(255,255,255,.4)"; x.lineWidth = 4; x.beginPath(); x.arc(512, 66, 31, 0, 7); x.stroke(); x.restore();
}
function rr(x, px, py, w, h, r) {
  x.beginPath(); x.moveTo(px + r, py); x.lineTo(px + w - r, py); x.quadraticCurveTo(px + w, py, px + w, py + r);
  x.lineTo(px + w, py + h - r); x.quadraticCurveTo(px + w, py + h, px + w - r, py + h);
  x.lineTo(px + r, py + h); x.quadraticCurveTo(px, py + h, px, py + h - r);
  x.lineTo(px, py + r); x.quadraticCurveTo(px, py, px + r, py); x.closePath();
}
function makeFront({ label, sub }) {
  const c = document.createElement("canvas"); c.width = 1024; c.height = 1440; const x = c.getContext("2d");
  const g = x.createLinearGradient(0, 0, 1024, 1440); g.addColorStop(0, "#fffdf6"); g.addColorStop(1, "#f6ecd6");
  x.fillStyle = g; x.fillRect(0, 0, 1024, 1440);
  // header band
  const h = x.createLinearGradient(0, 0, 1024, 260); h.addColorStop(0, "#d01a36"); h.addColorStop(1, "#98102a");
  x.fillStyle = h; x.beginPath(); x.moveTo(0, 0); x.lineTo(1024, 0); x.lineTo(1024, 235); x.quadraticCurveTo(512, 300, 0, 225); x.closePath(); x.fill();
  x.strokeStyle = "#FFC83A"; x.lineWidth = 14; x.lineCap = "round"; x.beginPath(); x.moveTo(50, 250); x.quadraticCurveTo(512, 320, 974, 258); x.stroke();
  holeAt(x);
  x.textAlign = "center";
  x.fillStyle = "#fff"; x.font = `italic 900 96px ${FONT}`; x.letterSpacing = "-3px"; x.fillText("MSCARDS", 512, 190);
  // photo field
  const px = 332, py = 340, pw = 360, ph = 440;
  x.save(); x.shadowColor = "rgba(74,10,28,.25)"; x.shadowBlur = 24; x.shadowOffsetY = 8;
  x.fillStyle = "#fff"; rr(x, px - 12, py - 12, pw + 24, ph + 24, 26); x.fill(); x.restore();
  const pg = x.createLinearGradient(0, py, 0, py + ph); pg.addColorStop(0, "#e9edf2"); pg.addColorStop(1, "#cdd4dc");
  x.fillStyle = pg; rr(x, px, py, pw, ph, 16); x.fill();
  x.save(); rr(x, px, py, pw, ph, 16); x.clip();
  x.fillStyle = "#9aa4b0"; x.beginPath(); x.arc(px + pw / 2, py + 175, 84, 0, Math.PI * 2); x.fill();
  x.beginPath(); x.ellipse(px + pw / 2, py + ph + 40, 175, 205, 0, Math.PI, 0); x.fill();
  x.restore();
  x.strokeStyle = "#B5122B"; x.lineWidth = 6; rr(x, px - 12, py - 12, pw + 24, ph + 24, 26); x.stroke();
  // name block
  x.fillStyle = "#4a0a1c"; x.font = `900 84px ${FONT}`; x.letterSpacing = "1px"; x.fillText(label, 512, 905);
  x.fillStyle = "#B5122B"; x.font = `700 38px ${FONT}`; x.letterSpacing = "7px"; x.fillText(sub, 512, 962);
  // detail rows
  x.textAlign = "left"; x.letterSpacing = "1px";
  const rows = [["ID NO.", "MS-0001"], ["CLASS / DEPT", "XXXX"], ["VALID UPTO", "00 / 0000"]];
  rows.forEach(([k, v], i) => {
    const y = 1034 + i * 58;
    x.fillStyle = "#7a5a5f"; x.font = `700 26px ${FONT}`; x.fillText(k, 190, y);
    x.fillStyle = "#2a0610"; x.font = `800 32px ${FONT}`; x.fillText(": " + v, 470, y);
  });
  // barcode
  let bx = 214; BARS.forEach((w, i) => { if (i % 2 === 0) { x.fillStyle = "#2a0610"; x.fillRect(bx, 1195, w * 2.6, 54); } bx += w * 2.6; });
  // footer wave
  x.fillStyle = "#FFC83A"; x.beginPath(); x.moveTo(0, 1330); x.quadraticCurveTo(380, 1270, 1024, 1320); x.lineTo(1024, 1440); x.lineTo(0, 1440); x.closePath(); x.fill();
  x.fillStyle = "#B5122B"; x.beginPath(); x.moveTo(0, 1365); x.quadraticCurveTo(420, 1310, 1024, 1355); x.lineTo(1024, 1440); x.lineTo(0, 1440); x.closePath(); x.fill();
  return c;
}
function makeBack() {
  const c = document.createElement("canvas"); c.width = 1024; c.height = 1440; const x = c.getContext("2d");
  const g = x.createLinearGradient(0, 0, 1024, 1440); g.addColorStop(0, "#fffdf6"); g.addColorStop(1, "#f6ecd6");
  x.fillStyle = g; x.fillRect(0, 0, 1024, 1440);
  const h = x.createLinearGradient(0, 0, 1024, 200); h.addColorStop(0, "#d01a36"); h.addColorStop(1, "#98102a");
  x.fillStyle = h; x.beginPath(); x.moveTo(0, 0); x.lineTo(1024, 0); x.lineTo(1024, 175); x.quadraticCurveTo(512, 235, 0, 168); x.closePath(); x.fill();
  x.strokeStyle = "#FFC83A"; x.lineWidth = 12; x.lineCap = "round"; x.beginPath(); x.moveTo(50, 190); x.quadraticCurveTo(512, 255, 974, 196); x.stroke();
  holeAt(x);
  x.textAlign = "center";
  x.fillStyle = "#fff"; x.font = `italic 900 70px ${FONT}`; x.letterSpacing = "-2px"; x.fillText("MSCARDS", 512, 172);
  // return address
  x.fillStyle = "#7a5a5f"; x.font = `700 32px ${FONT}`; x.letterSpacing = "5px"; x.fillText("IF FOUND, PLEASE RETURN TO", 512, 400);
  x.strokeStyle = "#FFC83A"; x.lineWidth = 8; x.beginPath(); x.moveTo(392, 436); x.lineTo(632, 436); x.stroke();
  x.fillStyle = "#B5122B"; x.font = `900 78px ${FONT}`; x.letterSpacing = "0px"; x.fillText("MANI SAI", 512, 560);
  x.fillText("ID SOLUTIONS", 512, 648);
  x.fillStyle = "#2a0610"; x.font = `700 46px ${FONT}`; x.letterSpacing = "0px";
  x.fillText("3rd Floor, Beside SBI Bank,", 512, 770);
  x.fillText("Chikkadpally,", 512, 836);
  x.fillText("Hyderabad 500020", 512, 902);
  // signature line
  x.strokeStyle = "#4a0a1c"; x.lineWidth = 3; x.beginPath(); x.moveTo(250, 1090); x.lineTo(774, 1090); x.stroke();
  x.fillStyle = "#7a5a5f"; x.font = `600 28px ${FONT}`; x.letterSpacing = "4px"; x.fillText("AUTHORISED SIGNATURE", 512, 1138);
  x.fillStyle = "#FFC83A"; x.beginPath(); x.moveTo(0, 1330); x.quadraticCurveTo(380, 1270, 1024, 1320); x.lineTo(1024, 1440); x.lineTo(0, 1440); x.closePath(); x.fill();
  x.fillStyle = "#B5122B"; x.beginPath(); x.moveTo(0, 1365); x.quadraticCurveTo(420, 1310, 1024, 1355); x.lineTo(1024, 1440); x.lineTo(0, 1440); x.closePath(); x.fill();
  return c;
}
function makeStrap() {
  const c = document.createElement("canvas"); c.width = 128; c.height = 1024; const x = c.getContext("2d");
  x.fillStyle = "#FFC83A"; x.fillRect(0, 0, 128, 1024);
  x.strokeStyle = "rgba(170,110,0,.22)"; x.lineWidth = 2;
  for (let i = -128; i < 1100; i += 9) { x.beginPath(); x.moveTo(0, i); x.lineTo(128, i + 128); x.stroke(); }
  x.fillStyle = "rgba(122,18,48,.18)"; x.fillRect(0, 0, 7, 1024); x.fillRect(121, 0, 7, 1024);
  x.save(); x.translate(64, 0); x.rotate(Math.PI / 2); x.fillStyle = "#B5122B"; x.font = `italic 900 46px ${FONT}`;
  x.textBaseline = "middle"; x.letterSpacing = "2px";
  for (let p = 20; p < 1024; p += 340) x.fillText("MSCARDS", p, 0);
  x.restore();
  return c;
}
const tex = (canvas, repeat) => {
  const t = new THREE.CanvasTexture(canvas); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (repeat) t.wrapT = THREE.RepeatWrapping; return t;
};
function roundedShape(w, h, r) {
  const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0, false);
  s.lineTo(x + w, y + h - r); s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2, false);
  s.lineTo(x + r, y + h); s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI, false);
  s.lineTo(x, y + r); s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5, false);
  return s;
}
function holderShellShape(w, h, r) {
  const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0, false);
  s.lineTo(x + w, y + h - r);
  s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2, false);
  // raised top ear for lanyard clip slot
  s.lineTo(0.28, y + h);
  s.quadraticCurveTo(0.2, y + h + 0.14, 0.1, y + h + 0.14);
  s.lineTo(-0.1, y + h + 0.14);
  s.quadraticCurveTo(-0.2, y + h + 0.14, -0.28, y + h);
  s.lineTo(x + r, y + h);
  s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI, false);
  s.lineTo(x, y + r);
  s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5, false);
  return s;
}

/* ---------------- the physics rig: strap + clip + card + surrounding crystal holder ---------------- */
function Rig({ anchorFrac, pulse }) {
  const fixed = useRef(), j1 = useRef(), j2 = useRef(), j3 = useRef(), card = useRef();
  const clip = useRef();
  const { viewport } = useThree();
  const [dragged, drag] = useState(false);
  const [hovered, hover] = useState(false);
  const vec = useMemo(() => new THREE.Vector3(), []);
  const dir = useMemo(() => new THREE.Vector3(), []);
  const ang = useMemo(() => new THREE.Vector3(), []);
  const rot = useMemo(() => new THREE.Vector3(), []);
  const curve = useMemo(() => new THREE.CatmullRomCurve3([0, 1, 2, 3].map(() => new THREE.Vector3())), []);
  const lastY = useRef(typeof window !== "undefined" ? window.scrollY : 0);
  const ax = (anchorFrac - 0.5) * viewport.width;

  const [frontTex, backTex, strapTex] = useMemo(
    () => [tex(makeFront({ label: "SAMPLE NAME", sub: "STUDENT / STAFF" })), tex(makeBack()), tex(makeStrap(), true)], []);
  useEffect(() => {
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => {
      frontTex.image = makeFront({ label: "SAMPLE NAME", sub: "STUDENT / STAFF" }); frontTex.needsUpdate = true;
      strapTex.image = makeStrap(); strapTex.needsUpdate = true;
    });
  }, [frontTex, strapTex]);

  const shape = useMemo(() => roundedShape(CW, CH, 0.09), []);
  const faceGeo = useMemo(() => {
    const g = new THREE.ShapeGeometry(shape, 14), p = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + CW / 2) / CW, (p.getY(i) + CH / 2) / CH);
    return g;
  }, [shape]);
  const edgeGeo = useMemo(() => {
    const g = new THREE.ExtrudeGeometry(shape, { depth: T, bevelEnabled: false, curveSegments: 14 });
    g.translate(0, 0, -T / 2); return g;
  }, [shape]);

  // surrounding rigid crystal ID card holder frame (outer rim + front/back clear sleeve faces)
  const holderRimGeo = useMemo(() => {
    const outer = holderShellShape(HW, HH, 0.13);
    const innerHole = roundedShape(CW - 0.03, CH - 0.03, 0.07);
    const slot = new THREE.Path();
    slot.moveTo(-0.08, HH / 2 + 0.025);
    slot.lineTo(0.08, HH / 2 + 0.025);
    slot.absarc(0.08, HH / 2 + 0.055, 0.03, -Math.PI / 2, Math.PI / 2, false);
    slot.lineTo(-0.08, HH / 2 + 0.085);
    slot.absarc(-0.08, HH / 2 + 0.055, 0.03, Math.PI / 2, Math.PI * 1.5, false);
    outer.holes.push(innerHole, slot);
    const g = new THREE.ExtrudeGeometry(outer, {
      depth: HT, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 2, curveSegments: 14,
    });
    g.translate(0, 0, -HT / 2);
    return g;
  }, []);
  const holderPaneGeo = useMemo(() => new THREE.ShapeGeometry(roundedShape(HW - 0.04, HH - 0.04, 0.1), 14), []);

  const SEG = 40;
  const ribbonGeo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array((SEG + 1) * 6), 3));
    g.setAttribute("uv", new THREE.BufferAttribute(new Float32Array((SEG + 1) * 4), 2));
    const idx = []; for (let i = 0; i < SEG; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    g.setIndex(idx); return g;
  }, []);

  useRopeJoint(fixed, j1, [[0, 0, 0], [0, 0, 0], SEG_LEN]);
  useRopeJoint(j1, j2, [[0, 0, 0], [0, 0, 0], SEG_LEN]);
  useRopeJoint(j2, j3, [[0, 0, 0], [0, 0, 0], SEG_LEN]);
  useSphericalJoint(j3, card, [[0, 0, 0], [0, HOLE, 0]]);

  useEffect(() => { fixed.current?.setTranslation({ x: ax, y: ANCHOR_Y, z: 0 }, true); }, [ax]);
  useEffect(() => {
    if (!pulse || !card.current) return;
    card.current.applyImpulse({ x: 0.9, y: 0.14, z: 0 }, true);
    card.current.applyTorqueImpulse({ x: 0, y: 0.45, z: 0 }, true);
  }, [pulse]);
  useEffect(() => { document.body.style.cursor = hovered ? (dragged ? "grabbing" : "grab") : ""; return () => { document.body.style.cursor = ""; }; }, [hovered, dragged]);

  useFrame((state, delta) => {
    const c = card.current; if (!c || !fixed.current) return;
    const dt = Math.min(delta, 0.1);
    const sy = window.scrollY, ds = THREE.MathUtils.clamp(sy - lastY.current, -90, 90); lastY.current = sy;
    if (!dragged && ds !== 0) {
      c.applyImpulse({ x: ds * SCROLL_FORCE * 0.85, y: Math.abs(ds) * SCROLL_FORCE * 0.25, z: 0 }, true);
      c.applyTorqueImpulse({ x: 0, y: ds * SCROLL_FORCE * 0.4, z: 0 }, true);
    }
    // continuous smooth pendulum swing along the lanyard arc (works on all OS settings)
    if (!dragged) {
      const t = state.clock.elapsedTime;
      const phase = t * 1.85;
      const targetX = ax + Math.sin(phase) * 0.62;
      const targetVx = Math.cos(phase) * 0.62 * 1.85;
      const lv = c.linvel();
      const px = c.translation().x;
      [c, j1.current, j2.current, j3.current].forEach((b) => b?.wakeUp());
      const blend = Math.min(1, dt * 3.2);
      const nextVx = lv.x + ((targetX - px) * 2.8 + targetVx - lv.x) * blend;
      c.setLinvel({ x: nextVx, y: lv.y, z: lv.z }, true);
    }
    if (dragged) {
      vec.set(state.pointer.x, state.pointer.y, 0.5).unproject(state.camera);
      dir.copy(vec).sub(state.camera.position).normalize();
      vec.add(dir.multiplyScalar(state.camera.position.length()));
      [card, j1, j2, j3, fixed].forEach((r) => r.current?.wakeUp());
      c.setNextKinematicTranslation({ x: vec.x - dragged.x, y: vec.y - dragged.y, z: 0 });
    }
    const a = fixed.current.translation(), p1 = j1.current.translation(), p2 = j2.current.translation(), p3 = j3.current.translation();
    curve.points[0].set(a.x, a.y, a.z); curve.points[1].set(p1.x, p1.y, p1.z); curve.points[2].set(p2.x, p2.y, p2.z); curve.points[3].set(p3.x, p3.y, p3.z);
    const len = curve.getLength(), tEnd = Math.max(0.3, 1 - 0.42 / len);
    const pos = ribbonGeo.attributes.position, uv = ribbonGeo.attributes.uv;
    let acc = 0, prev = null, last = null;
    for (let i = 0; i <= SEG; i++) {
      const t = (i / SEG) * tEnd, p = curve.getPoint(t), tn = curve.getTangent(t);
      const nx = -tn.y, ny = tn.x, nl = Math.hypot(nx, ny) || 1, ox = (nx / nl) * SW / 2, oy = (ny / nl) * SW / 2;
      if (prev) acc += p.distanceTo(prev); prev = p;
      pos.setXYZ(i * 2, p.x + ox, p.y + oy, p.z); pos.setXYZ(i * 2 + 1, p.x - ox, p.y - oy, p.z);
      uv.setXY(i * 2, 0, acc / (8 * SW)); uv.setXY(i * 2 + 1, 1, acc / (8 * SW));
      last = p;
    }
    pos.needsUpdate = true; uv.needsUpdate = true; ribbonGeo.computeBoundingSphere();
    clip.current.position.set(p3.x, p3.y, p3.z);
    clip.current.rotation.z = Math.atan2(p3.x - last.x, -(p3.y - last.y));
    ang.copy(c.angvel()); rot.copy(c.rotation());
    const breezeYaw = !dragged ? Math.sin(state.clock.elapsedTime * 1.15) * 0.24 : 0;
    c.setAngvel({ x: ang.x, y: ang.y + (breezeYaw - rot.y) * 0.5, z: ang.z }, true);
  });

  const seg = { canSleep: false, colliders: false, angularDamping: 0.3, linearDamping: 0.05, type: "dynamic" };
  return (
    <>
      <RigidBody ref={fixed} type="fixed" position={[ax, ANCHOR_Y, 0]} />
      <RigidBody ref={j1} position={[ax, ANCHOR_Y - SEG_LEN, 0]} {...seg}><BallCollider args={[0.18]} collisionGroups={NONE} /></RigidBody>
      <RigidBody ref={j2} position={[ax, ANCHOR_Y - SEG_LEN * 2, 0]} {...seg}><BallCollider args={[0.18]} collisionGroups={NONE} /></RigidBody>
      <RigidBody ref={j3} position={[ax, ANCHOR_Y - SEG_LEN * 3, 0]} {...seg}><BallCollider args={[0.18]} collisionGroups={NONE} /></RigidBody>
      <RigidBody ref={card} position={[ax, ANCHOR_Y - SEG_LEN * 3 - HOLE, 0]} {...seg}
        angularDamping={0.45} linearDamping={0.1} type={dragged ? "kinematicPosition" : "dynamic"}>
        <CuboidCollider args={[HW / 2, HH / 2, 0.04]} density={0.5} collisionGroups={NONE} />
        <group
          onPointerOver={() => hover(true)} onPointerOut={() => hover(false)}
          onPointerUp={(e) => { e.target.releasePointerCapture(e.pointerId); drag(false); }}
          onPointerDown={(e) => { e.target.setPointerCapture(e.pointerId); drag(new THREE.Vector3().copy(e.point).sub(vec.copy(card.current.translation()))); }}>
          {/* inner printed PVC ID card */}
          <mesh geometry={edgeGeo}><meshStandardMaterial color="#e9dfc8" roughness={0.5} /></mesh>
          <mesh geometry={faceGeo} position-z={T / 2 + 0.0008}>
            <meshPhysicalMaterial map={frontTex} roughness={0.4} metalness={0} clearcoat={1} clearcoatRoughness={0.12} />
          </mesh>
          <mesh geometry={faceGeo} position-z={-(T / 2 + 0.0008)} rotation-y={Math.PI}>
            <meshPhysicalMaterial map={backTex} roughness={0.45} metalness={0} clearcoat={0.8} clearcoatRoughness={0.2} />
          </mesh>

          {/* surrounding crystal-clear plastic ID card holder frame */}
          <mesh geometry={holderRimGeo}>
            <meshPhysicalMaterial
              color="#eef5f9"
              transparent
              opacity={0.42}
              roughness={0.12}
              metalness={0.05}
              clearcoat={1}
              clearcoatRoughness={0.06}
              envMapIntensity={1.6}
            />
          </mesh>
          <mesh geometry={holderPaneGeo} position-z={HT / 2 + 0.002}>
            <meshPhysicalMaterial
              color="#ffffff"
              transparent
              opacity={0.12}
              roughness={0.08}
              metalness={0}
              clearcoat={1}
              clearcoatRoughness={0.05}
              depthWrite={false}
              envMapIntensity={1.8}
            />
          </mesh>
          <mesh geometry={holderPaneGeo} position-z={-(HT / 2 + 0.002)} rotation-y={Math.PI}>
            <meshPhysicalMaterial
              color="#ffffff"
              transparent
              opacity={0.14}
              roughness={0.08}
              metalness={0}
              clearcoat={1}
              clearcoatRoughness={0.05}
              depthWrite={false}
              envMapIntensity={1.8}
            />
          </mesh>
        </group>
      </RigidBody>
      <mesh geometry={ribbonGeo} frustumCulled={false}>
        <meshStandardMaterial map={strapTex} roughness={0.75} side={THREE.DoubleSide} />
      </mesh>
      {/* silver swivel clip: ring + swivel + hook through the holder slot */}
      <group ref={clip}>
        <mesh position={[0, 0.4, 0]} scale={[1, 1.25, 1]}><torusGeometry args={[0.13, 0.019, 14, 40]} /><meshStandardMaterial color="#d8dde0" metalness={1} roughness={0.22} /></mesh>
        <mesh position={[0, 0.24, 0]}><cylinderGeometry args={[0.04, 0.04, 0.16, 16]} /><meshStandardMaterial color="#cfd5d8" metalness={1} roughness={0.25} /></mesh>
        <mesh position={[0, 0.1, 0]}><cylinderGeometry args={[0.024, 0.024, 0.16, 12]} /><meshStandardMaterial color="#cfd5d8" metalness={1} roughness={0.25} /></mesh>
        <mesh position={[0, 0.02, 0]} rotation={[0, 0, Math.PI]}><torusGeometry args={[0.05, 0.016, 12, 24, Math.PI * 1.55]} /><meshStandardMaterial color="#e3e8ea" metalness={1} roughness={0.2} /></mesh>
      </group>
    </>
  );
}

function Lights() {
  return (
    <>
      <ambientLight intensity={Math.PI * 0.55} />
      <directionalLight position={[1.5, 2.5, 6]} intensity={1.1} />
      <Environment resolution={256}>
        <group rotation={[-Math.PI / 3, 0, 1]}>
          <Lightformer form="circle" intensity={4} rotation-x={Math.PI / 2} position={[0, 5, -9]} scale={2} />
          <Lightformer form="circle" intensity={2} rotation-y={Math.PI / 2} position={[-5, 1, -1]} scale={2} />
          <Lightformer form="circle" intensity={2} rotation-y={Math.PI / 2} position={[-5, -1, -1]} scale={2} />
          <Lightformer form="circle" intensity={2} rotation-y={-Math.PI / 2} position={[10, 1, 0]} scale={8} />
        </group>
      </Environment>
    </>
  );
}

/**
 * Place this INSIDE a section that has `position: relative; overflow: hidden`.
 * It fills the section, hangs from the section's top edge, and listens for pointer events on the section.
 *   anchorFrac: 0..1 horizontal position of the hanging point (0.74 = right side)
 */
export default function HangingCard({ anchorFrac = 0.74 }) {
  const layer = useRef(null);
  const [host, setHost] = useState(null);
  const [active, setActive] = useState(false);
  const [pulse, setPulse] = useState(0);
  const seen = useRef(false);

  useEffect(() => {
    const el = layer.current.parentElement; setHost(el);
    const io = new IntersectionObserver(([e]) => {
      setActive(e.isIntersecting);
      if (e.isIntersecting && e.intersectionRatio > 0.25 && !seen.current) { seen.current = true; setTimeout(() => setPulse(1), 250); }
    }, { threshold: [0, 0.25] });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div className="hc-layer" ref={layer} aria-hidden="true">
      {host && (
        <Canvas eventSource={host} eventPrefix="client" camera={{ position: [0, 0, 13], fov: 25 }}
          dpr={[1, 1.75]} frameloop={active ? "always" : "never"} gl={{ alpha: true, antialias: true, toneMapping: THREE.NoToneMapping }}>
          <Lights />
          <Physics interpolate gravity={[0, GRAVITY, 0]} timeStep={1 / 60} paused={!active}>
            <Rig anchorFrac={anchorFrac} pulse={pulse} />
          </Physics>
        </Canvas>
      )}
    </div>
  );
}
