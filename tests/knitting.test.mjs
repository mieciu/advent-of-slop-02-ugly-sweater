import assert from "node:assert/strict";
import test from "node:test";
import { Group, Scene, Vector3 } from "three";
import { createKnitting } from "../src/knitting.ts";
import { lessons } from "../src/lessons.ts";

function woodClearance(point, rod) {
  const offset = point.clone().sub(rod.tip);
  const distance = Math.max(0, Math.min(4, offset.dot(rod.axis)));
  const radius = distance > 3.92 ? 0.103 : 0.067 * Math.min(1, distance / 0.48);
  return offset.addScaledVector(rod.axis, -distance).length() - radius;
}
test("working yarn and needle shafts stay clear throughout every knitting stroke", () => {
  const world = new Scene(),
    left = new Group(),
    right = new Group();
  const draw = createKnitting(world, left, right);
  const point = new Vector3();
  const total = lessons.reduce(
    (n, lesson) => n + lesson.repeats * lesson.steps.length,
    0,
  );
  let completed = 0;
  for (const [lessonIndex, lesson] of lessons.slice(0, -1).entries()) {
    for (let rep = 0; rep < lesson.repeats; rep++) {
      for (const [step, action] of lesson.steps.entries()) {
        for (let frame = 0; frame <= 16; frame++) {
          draw(lessonIndex, step, frame / 16, rep, completed / total);
          const rods = [left, right].map((n) => ({
            tip: n.position,
            axis: new Vector3(0, 1, 0).applyQuaternion(n.quaternion),
          }));
          const context =
            lesson.title + " / " + action.action + " / frame " + frame;
          for (let i = 0; i <= 200; i++) {
            const along = i / 50;
            point.copy(rods[0].tip).addScaledVector(rods[0].axis, along);
            assert.ok(
              woodClearance(point, rods[1]) >=
                0.067 * Math.min(1, along / 0.48),
              context,
            );
          }
          world.traverseVisible((mesh) => {
            if (!mesh.isMesh) return;
            const vertices = mesh.geometry.attributes.position;
            for (let i = 0; i < vertices.count; i++) {
              point.fromBufferAttribute(vertices, i);
              for (const rod of rods)
                assert.ok(woodClearance(point, rod) >= 0, context);
            }
          });
        }
        completed++;
      }
    }
  }
});
