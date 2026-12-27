"use client";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Component, useEffect, useMemo, useRef, useState } from "react";
import * as T from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
function Env() { const { gl, scene } = useThree(); useEffect(() => { const p = new T.PMREMGenerator(gl), t = p.fromScene(new RoomEnvironment(), 0.04).texture; scene.environment = t; scene.environmentIntensity = 0.55; return () => { t.dispose(); p.dispose(); }; }, [gl, scene]); return null; }
/* The rolling bands of the ACI mark, as moving ground. */
function Band({ z, y, color, amp, k }: { z: number; y: number; color: string; amp: number; k: number }) {
  const m = useRef<T.Mesh>(null), g = useMemo(() => new T.PlaneGeometry(34, 3.4, 90, 8), []);
  useFrame(({ clock }) => { const p = g.attributes.position, t = clock.elapsedTime * 0.32; for (let i = 0; i < p.count; i++) { const x = p.getX(i), v = p.getY(i); p.setZ(i, Math.sin(x * 0.42 + t + k) * amp + Math.sin(x * 0.93 - t * 0.7 + k * 2) * amp * 0.38 + Math.cos(v * 1.3 + k) * 0.28); } p.needsUpdate = true; g.computeVertexNormals(); });
  return <mesh ref={m} geometry={g} position={[0, y, z]} rotation={[-1.12, 0, 0]}><meshStandardMaterial color={color} roughness={0.42} metalness={0.05} side={T.DoubleSide} /></mesh>;
}
const box = (w: number, h: number, d: number, r = 0.06) => new RoundedBoxGeometry(w, h, d, 4, r);
const mat = (c: string, o = {}) => <meshPhysicalMaterial color={c} roughness={0.28} clearcoat={0.7} clearcoatRoughness={0.25} {...o} />;
function Float({ at, s = 1, k, tilt = [0, 0, 0], children }: { at: [number, number, number]; s?: number; k: number; tilt?: [number, number, number]; children: React.ReactNode }) {
  const g = useRef<T.Group>(null), spin = useRef(0), [hot, set] = useState(false);
  useFrame(({ clock }, d) => { const t = clock.elapsedTime, o = g.current!; spin.current += ((hot ? 1 : 0) - spin.current) * Math.min(1, d * 5); o.position.y = at[1] + Math.sin(t * 0.8 + k) * 0.16; o.rotation.set(tilt[0] + Math.sin(t * 0.5 + k) * 0.09, tilt[1] + Math.sin(t * 0.42 + k * 2) * 0.24 + spin.current * 0.9, tilt[2] + Math.cos(t * 0.6 + k) * 0.05); o.scale.setScalar(s * (1 + spin.current * 0.13)); });
  return <group ref={g} position={at} onPointerOver={() => set(true)} onPointerOut={() => set(false)}>{children}</group>;
}
function Book() { const g = useMemo(() => [box(1.7, 0.16, 1.25), box(1.6, 0.24, 1.16, 0.03), box(0.13, 0.46, 1.25)], []); return <><mesh geometry={g[0]} position={[0, 0.19, 0]}>{mat("#00a65d")}</mesh><mesh geometry={g[0]} position={[0, -0.19, 0]}>{mat("#00a65d")}</mesh><mesh geometry={g[1]} position={[0.02, 0, 0]}>{mat("#ffffff", { clearcoat: 0 })}</mesh><mesh geometry={g[2]} position={[-0.83, 0, 0]}>{mat("#00733f")}</mesh></>; }
function PlayTile() { const g = useMemo(() => { const s = new T.Shape(); s.moveTo(-0.26, -0.36); s.lineTo(0.4, 0); s.lineTo(-0.26, 0.36); s.closePath(); return [box(2.1, 1.35, 0.2, 0.09), new T.ExtrudeGeometry(s, { depth: 0.1, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 3 })] as const; }, []); return <><mesh geometry={g[0]}>{mat("#2a5fb8")}</mesh><mesh geometry={g[1]} position={[0, 0, 0.12]}>{mat("#ffffff")}</mesh></>; }
function Cap() { const g = useMemo(() => [box(1.7, 0.1, 1.7, 0.03), new T.CylinderGeometry(0.58, 0.64, 0.5, 40), new T.CylinderGeometry(0.02, 0.02, 0.62, 8), new T.SphereGeometry(0.1, 16, 12)], []); return <><mesh geometry={g[0]} position={[0, 0.3, 0]} rotation={[0, Math.PI / 4, 0]}>{mat("#f4f7fb")}</mesh><mesh geometry={g[1]}>{mat("#dce6f3")}</mesh><mesh geometry={g[2]} position={[0.92, 0.02, 0.2]}>{mat("#ffc24d")}</mesh><mesh geometry={g[3]} position={[0.92, -0.32, 0.2]}>{mat("#ffc24d")}</mesh></>; }
function Chart() { const g = useMemo(() => [0.7, 1.05, 1.5].map((h) => box(0.36, h, 0.36, 0.05)), []); return <>{g.map((x, i) => <mesh key={i} geometry={x} position={[(i - 1) * 0.5, [0.35, 0.525, 0.75][i] - 0.7, 0]}>{mat(["#9cc0f0", "#5c93e0", "#00c46f"][i])}</mesh>)}</>; }
function Cert() { const g = useMemo(() => [box(1.75, 1.25, 0.07, 0.03), new T.CylinderGeometry(0.21, 0.21, 0.07, 40), box(1.0, 0.09, 0.02, 0.008), box(0.68, 0.06, 0.02, 0.008)], []); return <><mesh geometry={g[0]}>{mat("#ffffff")}</mesh><mesh geometry={g[2]} position={[-0.1, 0.32, 0.05]}>{mat("#0b2347")}</mesh><mesh geometry={g[3]} position={[-0.26, 0.1, 0.05]}>{mat("#9fb0c5")}</mesh><mesh geometry={g[3]} position={[-0.26, -0.04, 0.05]}>{mat("#9fb0c5")}</mesh><mesh geometry={g[1]} position={[0.54, -0.3, 0.06]} rotation={[Math.PI / 2, 0, 0]}>{mat("#00a65d")}</mesh></>; }
function World() {
  const r = useRef<T.Group>(null), { size } = useThree(), narrow = size.width < 700;
  useFrame(({ pointer }, d) => { const g = r.current!, k = Math.min(1, d * 2.2); g.rotation.y += (pointer.x * 0.13 - g.rotation.y) * k; g.rotation.x += (-pointer.y * 0.05 - g.rotation.x) * k; });
  const f = narrow ? 0.4 : 1, s = narrow ? 0.72 : 1;
  return <group ref={r}><Float at={[-5.3 * f, 1.35, 0]} k={0} s={s} tilt={[0.5, 0.5, 0.1]}><Book /></Float><Float at={[-2.6 * f - (narrow ? 0.1 : 0), narrow ? 3.1 : 2.55, -1.2]} k={1.3} s={s} tilt={[0.02, 0.4, 0]}><PlayTile /></Float><Float at={[0.2, narrow ? 1.5 : 1.55, 0.4]} k={2.6} s={s * 1.06} tilt={[0.36, 0.2, -0.08]}><Cap /></Float><Float at={[2.95 * f, narrow ? 3.0 : 2.5, -1]} k={3.7} s={s} tilt={[0.15, -0.5, 0]}><Chart /></Float><Float at={[5.5 * f, 1.3, 0]} k={5} s={s} tilt={[-0.05, -0.5, 0.05]}><Cert /></Float>
    <Band z={-5} y={-0.4} color="#174a86" amp={0.72} k={0} /><Band z={-3} y={-1.15} color="#00a65d" amp={0.55} k={1.5} /><Band z={-1.2} y={-1.85} color="#f1f6fb" amp={0.44} k={2.9} /><Band z={0.6} y={-2.6} color="#00733f" amp={0.4} k={4.4} /><Band z={2.3} y={-3.5} color="#0d2c58" amp={0.3} k={5.7} /></group>;
}
class Guard extends Component<{ children: React.ReactNode }> { state = { bad: false }; static getDerivedStateFromError() { return { bad: true }; } render() { return this.state.bad ? null : this.props.children; } }
export default function Scene({ run }: { run: boolean }) { return <Guard><Canvas frameloop={run ? "always" : "demand"} dpr={[1, 1.75]} camera={{ position: [0, 1.5, 9.6], fov: 42 }} gl={{ alpha: true, antialias: true }}><Env /><directionalLight position={[-5, 8, 6]} intensity={2.3} /><directionalLight position={[6, 3, 2]} intensity={0.7} color="#9cc0f0" /><World /></Canvas></Guard>; }
