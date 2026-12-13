import { useEffect, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { ContactShadows } from '@react-three/drei';
import {
  ACESFilmicToneMapping,
  BackSide,
  DataTexture,
  NearestFilter,
  NoColorSpace,
  RGBAFormat,
  SRGBColorSpace,
  Vector3,
} from 'three';
import { ARCHETYPES, getArchetype, type ArchetypeId } from '../engine/archetypes.ts';
import type { CharacterMood, DiegeticSignals, GamePhase } from '../engine/types.ts';
import { DiegeticProps } from './DiegeticProps.tsx';
import { RivalPuppet } from './RivalPuppet.tsx';

interface CartoonStageProps {
  phase?: GamePhase;
  showDebug?: boolean;
  previewMood?: CharacterMood;
  activeArchetypeId?: ArchetypeId;
  activeMood?: CharacterMood;
  diegeticSignals?: Partial<DiegeticSignals>;
}

const cameraStates: Record<GamePhase, { position: Vector3; target: Vector3 }> = {
  LOBBY: { position: new Vector3(0, 5.7, 12.8), target: new Vector3(0, 1.25, 0) },
  SETUP: { position: new Vector3(0, 5.7, 12.8), target: new Vector3(0, 1.25, 0) },
  COMMIT: { position: new Vector3(0, 3.7, 7.4), target: new Vector3(0, 1.58, 0) },
  REVEAL: { position: new Vector3(6.6, 4.5, 8.7), target: new Vector3(0, 1.2, 0) },
  BANTER: { position: new Vector3(0, 5.7, 12.8), target: new Vector3(0, 1.25, 0) },
  XRAY: { position: new Vector3(0, 11.5, 15.5), target: new Vector3(0, 0.9, 0) },
};

const debugPositions: [number, number, number][] = [
  [-4.8, 0.45, 0],
  [-2.4, 0.45, 0],
  [0, 0.45, 0],
  [2.4, 0.45, 0],
  [4.8, 0.45, 0],
];

export function CartoonStage({
  phase = 'LOBBY',
  showDebug = false,
  previewMood = 'IDLE',
  activeArchetypeId = 'rivet',
  activeMood = 'IDLE',
  diegeticSignals,
}: CartoonStageProps) {
  const [gradientMap, setGradientMap] = useState<DataTexture | null>(null);

  useEffect(() => {
    const texture = createThreeBandGradient();
    setGradientMap(texture);
    return () => texture.dispose();
  }, []);

  if (!gradientMap) return null;

  return (
    <Canvas
      className="cartoon-stage-canvas"
      shadows="percentage"
      dpr={[1, 1.5]}
      camera={{ position: [0, 5.7, 12.8], fov: 42, near: 0.1, far: 90 }}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
      onCreated={({ gl }) => {
        gl.outputColorSpace = SRGBColorSpace;
        gl.toneMapping = ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.12;
      }}
    >
      <color attach="background" args={['#d8aa83']} />
      <fog attach="fog" args={['#d8aa83', 18, 48]} />
      <ambientLight intensity={1.15} color="#ffe2c0" />
      <hemisphereLight args={['#fff2dc', '#875748', 1.35]} />
      <directionalLight
        castShadow
        position={[-5, 11, 7]}
        intensity={3.1}
        color="#fff0d9"
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-left={-13}
        shadow-camera-right={13}
        shadow-camera-top={13}
        shadow-camera-bottom={-13}
        shadow-camera-far={35}
        shadow-bias={-0.00025}
        shadow-radius={7}
      />
      <pointLight position={[6, 5, -5]} intensity={20} distance={20} color="#f69c7b" />

      <Backdrop gradientMap={gradientMap} />
      <mesh position={[0, -0.13, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[100, 100]} />
        <meshToonMaterial color="#c38a69" gradientMap={gradientMap} />
      </mesh>
      <mesh position={[0, 0.08, 0]} receiveShadow castShadow>
        <cylinderGeometry args={[6.15, 6.45, 0.34, 64]} />
        <meshToonMaterial color="#d39a71" gradientMap={gradientMap} />
      </mesh>
      <mesh position={[0, 0.26, 0]} receiveShadow>
        <cylinderGeometry args={[5.35, 5.35, 0.06, 64]} />
        <meshToonMaterial color="#b7795e" gradientMap={gradientMap} />
      </mesh>
      <mesh position={[0, 3.8, -3.2]} rotation={[0, 0, 0]}>
        <torusGeometry args={[3.55, 0.11, 10, 56]} />
        <meshToonMaterial color="#f2c983" gradientMap={gradientMap} />
      </mesh>

      <CameraRig phase={phase} />
      <RivalLineup
        debug={showDebug}
        previewMood={previewMood}
        activeArchetypeId={activeArchetypeId}
        activeMood={activeMood}
        gradientMap={gradientMap}
      />
      <DiegeticProps signals={diegeticSignals} gradientMap={gradientMap} />
      <ContactShadows
        position={[0, 0.29, 0]}
        scale={15}
        opacity={0.3}
        blur={2.7}
        far={5}
        color="#593f36"
        resolution={512}
      />
    </Canvas>
  );
}

function Backdrop({ gradientMap }: { gradientMap: DataTexture }) {
  return (
    <group>
      <mesh>
        <sphereGeometry args={[42, 48, 32]} />
        <meshToonMaterial
          color="#d79478"
          gradientMap={gradientMap}
          side={BackSide}
          depthWrite={false}
        />
      </mesh>
      <mesh position={[0, 1.55, -3.4]}>
        <sphereGeometry args={[0.52, 20, 14]} />
        <meshToonMaterial color="#f1c57f" gradientMap={gradientMap} />
      </mesh>
      <mesh position={[-7.6, 2.9, -4.1]} scale={[0.7, 1.25, 0.7]}>
        <sphereGeometry args={[1, 20, 14]} />
        <meshToonMaterial color="#bb8c82" gradientMap={gradientMap} />
      </mesh>
      <mesh position={[7.6, 2.7, -4.1]} scale={[0.8, 1.1, 0.8]}>
        <sphereGeometry args={[1, 20, 14]} />
        <meshToonMaterial color="#c79b75" gradientMap={gradientMap} />
      </mesh>
    </group>
  );
}

function RivalLineup({
  debug,
  previewMood,
  activeArchetypeId,
  activeMood,
  gradientMap,
}: {
  debug: boolean;
  previewMood: CharacterMood;
  activeArchetypeId: ArchetypeId;
  activeMood: CharacterMood;
  gradientMap: DataTexture;
}) {
  const activeArchetype = getArchetype(activeArchetypeId);
  if (!debug && !activeArchetype) {
    throw new Error(`Unknown rival archetype "${activeArchetypeId}"`);
  }
  const rivals = debug ? ARCHETYPES : [activeArchetype!];
  return (
    <group>
      {rivals.map((archetype, index) => (
        <RivalPuppet
          key={archetype.id}
          archetype={archetype}
          mood={debug ? previewMood : activeMood}
          gradientMap={gradientMap}
          position={debug ? debugPositions[index] : [0, 0.45, 0]}
          scale={debug ? 0.79 : 1.1}
        />
      ))}
    </group>
  );
}

function CameraRig({ phase }: { phase: GamePhase }) {
  const previousPhase = useRef(phase);
  const revealProgress = useRef(1);
  const currentTarget = useRef(new Vector3(0, 1.25, 0));
  const desiredPosition = useRef(new Vector3());
  const pivot = useRef(new Vector3());
  const offset = useRef(new Vector3());
  const up = useRef(new Vector3(0, 1, 0));

  useFrame(({ camera }, delta) => {
    if (phase !== previousPhase.current) {
      previousPhase.current = phase;
      revealProgress.current = phase === 'REVEAL' ? 0 : 1;
    }

    const state = cameraStates[phase];
    desiredPosition.current.copy(state.position);
    pivot.current.copy(state.target);

    if (phase === 'REVEAL') {
      revealProgress.current = Math.min(1, revealProgress.current + delta / 1.05);
      const whipAngle = (1 - revealProgress.current) * 2.25;
      offset.current
        .copy(desiredPosition.current)
        .sub(pivot.current)
        .applyAxisAngle(up.current, whipAngle);
      desiredPosition.current.copy(pivot.current).add(offset.current);
    }

    const speed = phase === 'REVEAL' ? 7.5 : phase === 'COMMIT' ? 2.4 : 1.8;
    const blend = 1 - Math.exp(-speed * delta);
    camera.position.lerp(desiredPosition.current, blend);
    currentTarget.current.lerp(state.target, blend);
    camera.lookAt(currentTarget.current);
  });

  return null;
}

function createThreeBandGradient(): DataTexture {
  const shades = new Uint8Array([
    54, 54, 54, 255,
    142, 142, 142, 255,
    255, 255, 255, 255,
  ]);
  const texture = new DataTexture(shades, 3, 1, RGBAFormat);
  texture.magFilter = NearestFilter;
  texture.minFilter = NearestFilter;
  texture.generateMipmaps = false;
  texture.colorSpace = NoColorSpace;
  texture.needsUpdate = true;
  return texture;
}
