import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type { Group, Mesh, Texture } from 'three';
import type { CharacterMood } from '../engine/types.ts';
import type { RivalArchetype } from '../engine/archetypes.ts';

type Position3 = [number, number, number];

interface RivalPuppetProps {
  archetype: RivalArchetype;
  mood: CharacterMood;
  gradientMap: Texture;
  position: Position3;
  scale?: number;
}

export function RivalPuppet({
  archetype,
  mood,
  gradientMap,
  position,
  scale = 1,
}: RivalPuppetProps) {
  const rootRef = useRef<Group>(null);
  const bodyRef = useRef<Mesh>(null);
  const headRef = useRef<Group>(null);
  const sweatRefs = useRef<(Mesh | null)[]>([]);
  const steamRefs = useRef<(Mesh | null)[]>([]);
  const phaseOffset = archetype.id.length * 0.37;

  useFrame(({ clock }) => {
    const root = rootRef.current;
    const body = bodyRef.current;
    const head = headRef.current;
    if (!root || !body || !head) return;

    const time = clock.elapsedTime;
    const breath = Math.sin(time * 2.1 + phaseOffset) * 0.035;
    let lift = 0;
    let jitterX = 0;
    let tilt = 0;
    let spin = 0;

    body.scale.set(1, 1, 1);
    head.position.set(0, 1.92, 0);
    head.rotation.set(0, 0, 0);

    switch (mood) {
      case 'IDLE':
        body.scale.set(1 - breath, 1 + breath * 1.4, 1 - breath);
        lift = Math.max(0, breath) * 0.08;
        break;
      case 'NERVOUS':
        jitterX = Math.sin(time * 27 + phaseOffset) * 0.045;
        tilt = Math.sin(time * 23 + phaseOffset) * 0.055;
        body.scale.set(1.025, 0.98, 1.025);
        head.position.y = 1.92 + Math.sin(time * 18 + phaseOffset) * 0.025;
        break;
      case 'SMUG':
        body.scale.set(1.12, 1.04, 1.08);
        head.rotation.z = -0.13;
        break;
      case 'SHOCKED': {
        const pop = Math.max(0, Math.sin(time * 4.5 + phaseOffset));
        lift = pop * 0.42;
        spin = Math.sin(time * 4.5 + phaseOffset) * 0.2;
        body.scale.set(1 - pop * 0.08, 1 + pop * 0.13, 1 - pop * 0.08);
        break;
      }
      case 'FURIOUS':
        jitterX = Math.sin(time * 34 + phaseOffset) * 0.055;
        tilt = Math.sin(time * 31 + phaseOffset) * 0.075;
        body.scale.set(1.06, 1.1, 1.06);
        head.rotation.z = Math.sin(time * 29 + phaseOffset) * 0.08;
        break;
    }

    root.position.set(position[0] + jitterX, position[1] + lift, position[2]);
    root.rotation.set(0, spin, tilt);

    sweatRefs.current.forEach((droplet, index) => {
      if (!droplet) return;
      droplet.visible = mood === 'NERVOUS';
      if (mood === 'NERVOUS') {
        const cycle = (time * 1.1 + index * 0.48) % 1;
        droplet.position.y = 2.15 + cycle * 0.48;
        droplet.position.x = 0.64 + Math.sin(cycle * Math.PI) * 0.12;
        droplet.scale.setScalar(0.035 + Math.sin(cycle * Math.PI) * 0.035);
      }
    });

    steamRefs.current.forEach((puff, index) => {
      if (!puff) return;
      puff.visible = mood === 'FURIOUS';
      if (mood === 'FURIOUS') {
        const cycle = (time * 0.9 + index * 0.5) % 1;
        puff.position.set(
          (index === 0 ? -1 : 1) * (0.3 + cycle * 0.18),
          2.36 + cycle * 0.58,
          0.03,
        );
        puff.scale.setScalar(0.06 + (1 - cycle) * 0.07);
      }
    });
  });

  return (
    <group ref={rootRef} position={position} scale={scale}>
      <mesh position={[0, 0.17, 0.1]} castShadow>
        <sphereGeometry args={[0.31, 16, 12]} />
        <meshToonMaterial color={archetype.palette.secondary} gradientMap={gradientMap} />
      </mesh>
      <mesh position={[0, 0.16, 0.1]} scale={[0.22, 0.19, 0.34]} castShadow>
        <sphereGeometry args={[1, 16, 12]} />
        <meshToonMaterial color={archetype.palette.primary} gradientMap={gradientMap} />
      </mesh>

      <mesh ref={bodyRef} position={[0, 0.96, 0]} scale={[0.68, 0.9, 0.54]} castShadow>
        <sphereGeometry args={[1, 24, 18]} />
        <meshToonMaterial color={archetype.palette.primary} gradientMap={gradientMap} />
      </mesh>

      <mesh position={[-0.59, 1.02, 0.02]} scale={[0.2, 0.48, 0.2]} rotation={[0, 0, -0.5]} castShadow>
        <sphereGeometry args={[1, 16, 12]} />
        <meshToonMaterial color={archetype.palette.primary} gradientMap={gradientMap} />
      </mesh>
      <mesh position={[0.59, 1.02, 0.02]} scale={[0.2, 0.48, 0.2]} rotation={[0, 0, 0.5]} castShadow>
        <sphereGeometry args={[1, 16, 12]} />
        <meshToonMaterial color={archetype.palette.primary} gradientMap={gradientMap} />
      </mesh>

      <group ref={headRef} position={[0, 1.92, 0]}>
        <mesh scale={[0.64, 0.62, 0.58]} castShadow>
          <sphereGeometry args={[1, 24, 18]} />
          <meshToonMaterial color={archetype.palette.primary} gradientMap={gradientMap} />
        </mesh>
        {[-1, 1].map((side) => (
          <group key={side} position={[side * 0.22, 0.07, 0.5]}>
            <mesh>
              <sphereGeometry args={[0.14, 16, 12]} />
              <meshToonMaterial color="#fff4dc" gradientMap={gradientMap} />
            </mesh>
            <mesh position={[0.015, -0.005, 0.105]} scale={0.55}>
              <sphereGeometry args={[0.1, 12, 10]} />
              <meshToonMaterial color={archetype.palette.ink} gradientMap={gradientMap} />
            </mesh>
            <mesh position={[0.035, 0.04, 0.17]} scale={0.2}>
              <sphereGeometry args={[0.1, 10, 8]} />
              <meshBasicMaterial color="#ffffff" />
            </mesh>
          </group>
        ))}
        <mesh position={[0, -0.12, 0.61]} scale={[0.16, 0.12, 0.12]}>
          <sphereGeometry args={[1, 14, 10]} />
          <meshToonMaterial color={archetype.palette.accent} gradientMap={gradientMap} />
        </mesh>
        <mesh position={[0, -0.3, 0.53]} scale={[0.17, 0.035, 0.035]}>
          <sphereGeometry args={[1, 14, 10]} />
          <meshToonMaterial color={archetype.palette.ink} gradientMap={gradientMap} />
        </mesh>

        <Accessory archetype={archetype} gradientMap={gradientMap} />
      </group>

      {archetype.id === 'rivet' && (
        <group position={[-0.58, 0.83, -0.32]} rotation={[0.2, 0, -0.56]}>
          <mesh scale={[0.26, 0.66, 0.24]} castShadow>
            <sphereGeometry args={[1, 18, 14]} />
            <meshToonMaterial color={archetype.palette.secondary} gradientMap={gradientMap} />
          </mesh>
          <mesh position={[0, 0.22, 0.05]} scale={[0.22, 0.11, 0.22]}>
            <sphereGeometry args={[1, 14, 10]} />
            <meshToonMaterial color={archetype.palette.accent} gradientMap={gradientMap} />
          </mesh>
        </group>
      )}

      {archetype.id === 'marbles' && (
        <group position={[0, 0.98, -0.31]}>
          <mesh scale={[0.76, 0.77, 0.34]} castShadow>
            <sphereGeometry args={[1, 24, 16]} />
            <meshToonMaterial color={archetype.palette.secondary} gradientMap={gradientMap} />
          </mesh>
          <mesh position={[0, 0.06, -0.1]} rotation={[0, Math.PI / 2, 0]}>
            <torusGeometry args={[0.47, 0.035, 8, 24]} />
            <meshToonMaterial color={archetype.palette.accent} gradientMap={gradientMap} />
          </mesh>
        </group>
      )}

      {archetype.id === 'pogo' && (
        <group position={[0, 0.13, 0.04]}>
          {[-1, 1].map((side) => (
            <mesh key={side} position={[side * 0.33, 0, 0]} scale={[0.24, 0.15, 0.34]} castShadow>
              <sphereGeometry args={[1, 16, 12]} />
              <meshToonMaterial color={archetype.palette.secondary} gradientMap={gradientMap} />
            </mesh>
          ))}
        </group>
      )}

      {archetype.id === 'puddle' && (
        <group position={[0.73, 1.46, 0.1]}>
          <mesh scale={[0.2, 0.16, 0.22]}>
            <sphereGeometry args={[1, 14, 10]} />
            <meshToonMaterial color={archetype.palette.accent} gradientMap={gradientMap} />
          </mesh>
          <mesh position={[0, 0.15, 0.13]} rotation={[0, 0, -0.35]}>
            <coneGeometry args={[0.08, 0.2, 10]} />
            <meshToonMaterial color={archetype.palette.ink} gradientMap={gradientMap} />
          </mesh>
        </group>
      )}

      {([0, 1] as const).map((index) => (
        <mesh
          key={`sweat-${index}`}
          ref={(mesh) => { sweatRefs.current[index] = mesh; }}
          position={[0.65, 2.2, 0.12]}
          visible={false}
        >
          <sphereGeometry args={[1, 12, 10]} />
          <meshToonMaterial color="#9ee6e8" gradientMap={gradientMap} />
        </mesh>
      ))}
      {([0, 1] as const).map((index) => (
        <mesh
          key={`steam-${index}`}
          ref={(mesh) => { steamRefs.current[index] = mesh; }}
          position={[0, 2.5, 0]}
          visible={false}
        >
          <sphereGeometry args={[1, 12, 10]} />
          <meshToonMaterial color="#f4e3d1" gradientMap={gradientMap} transparent opacity={0.78} />
        </mesh>
      ))}
    </group>
  );
}

interface AccessoryProps {
  archetype: RivalArchetype;
  gradientMap: Texture;
}

function Accessory({ archetype, gradientMap }: AccessoryProps) {
  switch (archetype.id) {
    case 'rivet':
      return (
        <group position={[0, 0.35, 0.28]}>
          <mesh scale={[0.43, 0.26, 0.09]}>
            <sphereGeometry args={[1, 16, 12]} />
            <meshToonMaterial color={archetype.palette.secondary} gradientMap={gradientMap} />
          </mesh>
          <mesh position={[0, -0.08, 0.1]} scale={0.13}>
            <sphereGeometry args={[1, 12, 10]} />
            <meshToonMaterial color={archetype.palette.accent} gradientMap={gradientMap} />
          </mesh>
        </group>
      );
    case 'marbles':
      return (
        <group position={[0, -0.02, 0.53]}>
          {[-1, 1].map((side) => (
            <mesh key={side} position={[side * 0.22, 0, 0]}>
              <torusGeometry args={[0.145, 0.027, 8, 20]} />
              <meshToonMaterial color={archetype.palette.accent} gradientMap={gradientMap} />
            </mesh>
          ))}
          <mesh position={[0, 0, 0]}>
            <boxGeometry args={[0.18, 0.035, 0.035]} />
            <meshToonMaterial color={archetype.palette.accent} gradientMap={gradientMap} />
          </mesh>
          <mesh position={[0, 0.59, -0.02]} rotation={[0, 0, -0.3]}>
            <coneGeometry args={[0.24, 0.56, 12]} />
            <meshToonMaterial color={archetype.palette.accent} gradientMap={gradientMap} />
          </mesh>
        </group>
      );
    case 'zip':
      return (
        <group>
          {[-1, 0, 1].map((index) => (
            <mesh key={index} position={[index * 0.2, 0.57 + (index === 0 ? 0.1 : 0), 0.01]} rotation={[0, 0, index * -0.22]}>
              <coneGeometry args={[0.14, 0.52, 8]} />
              <meshToonMaterial color={index === 0 ? archetype.palette.accent : archetype.palette.secondary} gradientMap={gradientMap} />
            </mesh>
          ))}
          <group position={[0.77, -0.55, 0.12]} rotation={[0, 0, -0.6]}>
            <mesh position={[0, 0.3, 0]} scale={[0.16, 0.22, 0.08]}>
              <sphereGeometry args={[1, 14, 10]} />
              <meshToonMaterial color={archetype.palette.accent} gradientMap={gradientMap} />
            </mesh>
            <mesh position={[0, -0.11, 0]} scale={[0.035, 0.32, 0.035]}>
              <cylinderGeometry args={[1, 1, 1, 8]} />
              <meshToonMaterial color="#ded9c8" gradientMap={gradientMap} />
            </mesh>
          </group>
        </group>
      );
    case 'pogo':
      return (
        <group>
          {[-1, 1].map((side) => (
            <group key={side} position={[side * 0.56, -0.02, 0]}>
              {[-1, 0, 1].map((index) => (
                <mesh key={index} position={[side * 0.1, index * 0.15, 0]} rotation={[0, 0, side * -0.38]}>
                  <sphereGeometry args={[0.15, 14, 10]} />
                  <meshToonMaterial color={archetype.palette.accent} gradientMap={gradientMap} />
                </mesh>
              ))}
            </group>
          ))}
          <mesh position={[0.8, -0.55, 0.12]}>
            <torusGeometry args={[0.16, 0.025, 8, 20]} />
            <meshToonMaterial color={archetype.palette.accent} gradientMap={gradientMap} />
          </mesh>
          <mesh position={[0.8, -0.79, 0.12]} scale={[0.025, 0.24, 0.025]}>
            <cylinderGeometry args={[1, 1, 1, 8]} />
            <meshToonMaterial color={archetype.palette.secondary} gradientMap={gradientMap} />
          </mesh>
        </group>
      );
    case 'puddle':
      return (
        <group>
          <mesh position={[0, 0.59, 0]} rotation={[0.12, 0, -0.08]} scale={[1, 0.18, 0.65]}>
            <sphereGeometry args={[0.53, 20, 12]} />
            <meshToonMaterial color={archetype.palette.accent} gradientMap={gradientMap} />
          </mesh>
          <mesh position={[0.78, -0.61, 0.1]} rotation={[0, 0, -0.08]}>
            <cylinderGeometry args={[0.12, 0.13, 0.42, 12]} />
            <meshToonMaterial color={archetype.palette.secondary} gradientMap={gradientMap} />
          </mesh>
          <mesh position={[0.78, -0.39, 0.1]}>
            <cylinderGeometry args={[0.13, 0.13, 0.06, 12]} />
            <meshToonMaterial color={archetype.palette.accent} gradientMap={gradientMap} />
          </mesh>
        </group>
      );
  }
}

