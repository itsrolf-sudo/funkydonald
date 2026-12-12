import * as T from "three";

export function jointOverlay(character) {
  const bones = [];
  character.traverse(node => { if (node.isBone) bones.push(node); });
  const positions = new T.Float32BufferAttribute(new Float32Array(bones.length * 3), 3);
  positions.setUsage(T.DynamicDrawUsage);
  const joints = new T.BufferGeometry().setAttribute("position", positions);
  const links = new T.BufferGeometry().setAttribute("position", positions);
  const indices = [];
  bones.forEach((bone, i) => {
    const parent = bones.indexOf(bone.parent);
    if (parent >= 0) indices.push(parent, i);
  });
  links.setIndex(indices);
  const scene = new T.Scene();
  const lines = new T.LineSegments(links, new T.LineBasicMaterial({ color: 0x18b9ed, depthTest: false }));
  const dots = new T.Points(joints, new T.PointsMaterial({
    color: 0xffdf74, size: 5, sizeAttenuation: false, depthTest: false,
  }));
  dots.renderOrder = 1;
  dots.frustumCulled = lines.frustumCulled = false;
  scene.add(lines, dots);
  let visible = false;
  return {
    toggle() { visible = !visible; },
    render(renderer, camera) {
      if (!visible) return;
      bones.forEach((bone, i) => {
        const m = bone.matrixWorld.elements;
        positions.setXYZ(i, m[12], m[13], m[14]);
      });
      positions.needsUpdate = true;
      const autoClear = renderer.autoClear;
      renderer.autoClear = false;
      renderer.render(scene, camera);
      renderer.autoClear = autoClear;
    },
  };
}
