// L’ordre des départs est conservé dans les sauvegardes.
export const cables = [
  { x: -8, z: 12, u: -14, v: -13 },
  { x: 9, z: -14, u: 9, v: 13 },
];
export const rails = [
  ...cables,
  ...cables.map(({ x, z, u, v }) => ({ x: u, z: v, u: x, v: z })),
];

// Fin de la transition entre les positions de départ et le câble.
export const boardingEnd = 0.23;

export function validRide(ride, state) {
  if (!state.pos || state.fight || state.spin || [9, 10].includes(state.step))
    return false;
  if (
    !Number.isInteger(ride?.id) ||
    !Number.isFinite(ride.t) ||
    ride.t < 0 ||
    (ride.t === 0 && ride.attached !== true) ||
    ride.t >= 1
  )
    return false;
  const rail = rails[ride.id];
  return (
    !!rail && Math.hypot(rail.x - state.pos[0], rail.z - state.pos[2]) < 1.9
  );
}
