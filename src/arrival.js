import * as T from "three";

export function arrivalMotion(walker, model, materials) {
  // Animate only the visual rig. Its patrol and collision root stay grounded.
  const restScale = model.scale.clone(),
    restY = model.position.y;
  // Normalized time, width, height. Compression follows each touchdown.
  const poses = [
    [0, 0.25, 0.08],
    [0.075, 1.12, 0.48],
    [0.16, 0.83, 1.31],
    [0.29, 1.04, 0.99],
    [0.44, 0.94, 1.12],
    [0.5, 1.23, 0.66],
    [0.58, 0.91, 1.15],
    [0.68, 1, 1],
    [0.75, 1.11, 0.84],
    [0.82, 0.96, 1.07],
    [0.9, 1.04, 0.94],
    [1, 1, 1],
  ];
  function arc(t, start, end) {
    const u = T.MathUtils.clamp((t - start) / (end - start), 0, 1);
    return 4 * u * (1 - u);
  }
  return function popIn(t) {
    let i = 1;
    while (t > poses[i][0]) i++;
    const a = poses[i - 1],
      b = poses[i];
    const blend = T.MathUtils.smoothstep(t, a[0], b[0]);
    const width = T.MathUtils.lerp(a[1], b[1], blend);
    model.scale
      .set(width, T.MathUtils.lerp(a[2], b[2], blend), width)
      .multiply(restScale);
    model.position.y =
      restY +
      (0.96 * arc(t, 0.1, 0.44) +
        0.34 * arc(t, 0.54, 0.72) +
        0.105 * arc(t, 0.78, 0.89)) /
        walker.scale.y;
    for (const material of materials)
      material.opacity = T.MathUtils.smoothstep(t, 0, 0.09);
  };
}
