import assert from "node:assert/strict";
import test from "node:test";
import { cabinetSeats, cabinetTable, facingAngle, floorTransform, orientPoint, projectDioramaPoint } from "../components/palace/palace-diorama-geometry";

test("elevated surfaces use the same projection as their supports without lateral drift", () => {
  for (const z of [0, 2.1, cabinetTable.height, 124, 157]) {
    const matrix = floorTransform(z).slice(7, -1).split(" ").map(Number);
    for (const [x, y] of [[0, 0], [150, 106], [260, 106], [150, 170]]) {
      const point = projectDioramaPoint(x, y, z);
      assert.ok(Math.abs(matrix[0] * x + matrix[2] * y + matrix[4] - point.x) < .000001);
      assert.ok(Math.abs(matrix[1] * x + matrix[3] * y + matrix[5] - point.y) < .000001);
      assert.equal(point.x, projectDioramaPoint(x, y).x);
      assert.ok(Math.abs(projectDioramaPoint(x, y).y - point.y - z) < .000001);
    }
  }
});

test("all cabinet seats face inward and stand outside the table footprint", () => {
  assert.equal(cabinetSeats.length, 12);
  for (const seat of cabinetSeats) {
    const forward = orientPoint(0, 1, 0, seat.x, seat.y, seat.angle);
    const dx = cabinetTable.x - seat.x, dy = cabinetTable.y - seat.y;
    const length = Math.hypot(dx, dy);
    assert.ok(Math.abs((forward.x - seat.x) * dx / length + (forward.y - seat.y) * dy / length - 1) < .000001);
    for (const [x, y] of [[-11, -13], [11, -13], [-11, 12], [11, 12]]) {
      const corner = orientPoint(x, y, 0, seat.x, seat.y, seat.angle);
      const ellipse = ((corner.x - cabinetTable.x) / cabinetTable.rx) ** 2 + ((corner.y - cabinetTable.y) / cabinetTable.ry) ** 2;
      assert.ok(ellipse > 1, "chair footprint stays clear of the table");
    }
  }
});

test("facing directions rotate in model space rather than mirroring the projected image", () => {
  for (const [x, y] of [[20, 100], [280, 100], [150, 20], [150, 190]]) {
    const angle = facingAngle(x, y, 150, 106);
    const front = orientPoint(0, 10, 0, x, y, angle);
    const back = orientPoint(0, -10, 0, x, y, angle);
    assert.ok(Math.hypot(front.x - 150, front.y - 106) < Math.hypot(back.x - 150, back.y - 106));
  }
});
