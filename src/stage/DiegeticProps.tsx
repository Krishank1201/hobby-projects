import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { BufferGeometry, Group, Mesh, MeshToonMaterial, type Texture } from 'three';
import type { DiegeticSignals } from '../engine/types.ts';

interface DiegeticPropsProps {
  signals?: Partial<DiegeticSignals>;
  gradientMap: Texture;
}

const particleCount = 18;

export function DiegeticProps({ signals, gradientMap }: DiegeticPropsProps) {
  const balanceRef = useRef<Group>(null);
  const platformRef = useRef<Group>(null);
  const particles = useRef<(Mesh<BufferGeometry, MeshToonMaterial> | null)[]>([]);
  const balanceTilt = clamp01(signals?.balanceTilt ?? 0.5);
  const lootLevel = clamp01(signals?.lootLevel ?? 0);
  const platformShrink = clamp01(signals?.platformShrink ?? 0);
  const payoffReveal = clamp01(signals?.payoffReveal ?? 0);
  const tokenCount = Math.round(lootLevel * 8);

  useFrame((state, delta) => {
    if (balanceRef.current) {
      const target = (balanceTilt - 0.5) * 0.8;
      balanceRef.current.rotation.z += (target - balanceRef.current.rotation.z) * (1 - Math.exp(-5 * delta));
    }
    if (platformRef.current) {
      const target = 1 - platformShrink * 0.42;
      const current = platformRef.current.scale.x;
      const next = current + (target - current) * (1 - Math.exp(-4 * delta));
      platformRef.current.scale.set(next, 1, next);
    }

    particles.current.forEach((particle, index) => {
      if (!particle) return;
      particle.visible = payoffReveal > 0.01;
      if (payoffReveal <= 0.01) return;
      const phase = (state.clock.elapsedTime * 0.55 + index / particleCount) % 1;
      const angle = (index / particleCount) * Math.PI * 2;
      const radius = 0.4 + phase * (0.7 + payoffReveal);
      particle.position.set(
        Math.cos(angle) * radius,
        0.55 + phase * (0.9 + payoffReveal * 0.9),
        Math.sin(angle) * radius,
      );
      particle.scale.setScalar((0.045 + (1 - phase) * 0.06) * payoffReveal);
      particle.material.opacity = Math.max(0, 0.9 * payoffReveal * (1 - phase * 0.45));
    });
  });

  return (
    <group>
      <group ref={platformRef} position={[0, 0.255, 0]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <ringGeometry args={[5.8, 6.05, 64]} />
          <meshToonMaterial color="#e8bd80" gradientMap={gradientMap} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0.01]}>
          <ringGeometry args={[5.35, 5.42, 64]} />
          <meshToonMaterial color="#fff0d5" gradientMap={gradientMap} />
        </mesh>
      </group>

      <group position={[-5.5, 0, 1.3]}>
        <mesh position={[0, 0.12, 0]} castShadow>
          <cylinderGeometry args={[0.75, 0.86, 0.24, 24]} />
          <meshToonMaterial color="#b77450" gradientMap={gradientMap} />
        </mesh>
        <mesh position={[0, 0.62, 0]} castShadow>
          <cylinderGeometry args={[0.12, 0.2, 0.82, 16]} />
          <meshToonMaterial color="#e4b46e" gradientMap={gradientMap} />
        </mesh>
        <mesh position={[0, 1.04, 0]} castShadow>
          <sphereGeometry args={[0.24, 16, 12]} />
          <meshToonMaterial color="#f6d990" gradientMap={gradientMap} />
        </mesh>
        <group ref={balanceRef} position={[0, 1.08, 0]}>
          <mesh castShadow>
            <boxGeometry args={[2.35, 0.12, 0.16]} />
            <meshToonMaterial color="#e4b46e" gradientMap={gradientMap} />
          </mesh>
          {[-1, 1].map((side) => (
            <group key={side} position={[side * 1.02, -0.38, 0]}>
              <mesh position={[0, 0.17, 0]}>
                <cylinderGeometry args={[0.025, 0.025, 0.62, 8]} />
                <meshToonMaterial color="#ffe7b0" gradientMap={gradientMap} />
              </mesh>
              <mesh position={[0, -0.15, 0]}>
                <cylinderGeometry args={[0.45, 0.35, 0.08, 20]} />
                <meshToonMaterial color="#d89160" gradientMap={gradientMap} />
              </mesh>
            </group>
          ))}
        </group>
      </group>

      <group position={[5.3, 0, 1.3]}>
        <mesh position={[0, 0.05, 0]}>
          <cylinderGeometry args={[0.68, 0.74, 0.1, 24]} />
          <meshToonMaterial color="#b77450" gradientMap={gradientMap} />
        </mesh>
        {Array.from({ length: tokenCount }, (_, index) => (
          <mesh key={index} position={[0, 0.13 + index * 0.13, 0]} castShadow>
            <cylinderGeometry args={[0.38, 0.38, 0.11, 24]} />
            <meshToonMaterial
              color={index % 2 === 0 ? '#e7bf70' : '#f1d892'}
              gradientMap={gradientMap}
            />
          </mesh>
        ))}
      </group>

      {Array.from({ length: particleCount }, (_, index) => (
        <mesh
          key={index}
          ref={(mesh) => { particles.current[index] = mesh as Mesh<BufferGeometry, MeshToonMaterial> | null; }}
          position={[0, 0, 0]}
          visible={false}
        >
          <sphereGeometry args={[1, 10, 8]} />
          <meshToonMaterial
            color={index % 3 === 0 ? '#ffe095' : '#fff1c8'}
            gradientMap={gradientMap}
            transparent
            opacity={0}
          />
        </mesh>
      ))}
    </group>
  );
}

function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(1, Math.max(0, value));
}
