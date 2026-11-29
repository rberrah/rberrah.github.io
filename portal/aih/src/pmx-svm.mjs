/**
 * Deterministic batch-gradient fit of a two-dimensional linear soft-margin SVM.
 * Coordinates are centred and scaled internally; returned scores use that scale.
 * @param {{x:number,y:number,c:number}[]} points
 * @param {number} C
 */
export function fitLinearSvm(points, C) {
  let wx = 0;
  let wy = 0;
  let b = 0;
  const lambda = 1 / Math.max(C, 1e-6);
  for (let iteration = 0; iteration < 2400; iteration += 1) {
    let gwx = lambda * wx;
    let gwy = lambda * wy;
    let gb = 0;
    for (const point of points) {
      const x = (point.x - 5) / 5;
      const y = (point.y - 5) / 5;
      if (point.c * (wx * x + wy * y + b) < 1) {
        gwx -= (point.c * x) / points.length;
        gwy -= (point.c * y) / points.length;
        gb -= point.c / points.length;
      }
    }
    const rate = 0.12 / Math.sqrt(1 + iteration / 120);
    wx -= rate * gwx;
    wy -= rate * gwy;
    b -= rate * gb;
  }
  const score = (/** @type {{x:number,y:number}} */ point) => wx * ((point.x - 5) / 5) + wy * ((point.y - 5) / 5) + b;
  return { wx, wy, b, score };
}
