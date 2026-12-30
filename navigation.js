// Two samples per column let the path cross a bridge or pass beneath it.
const W = 301,
  N = W * W,
  dirs = [1, -1, W, -W];
const cell = (x, z) => Math.round(z * 5 + 150) * W + Math.round(x * 5 + 150);
const pos = (i) => [((i % W) - 150) / 5, (Math.floor((i % N) / W) - 150) / 5];
export function navigation(low, high = low) {
  const grid = new Float32Array(2 * N),
    queue = new Int32Array(2 * N),
    parent = new Int32Array(2 * N);
  grid.set(low);
  grid.set(high, N);
  for (let i = 0; i < N; i++) if (low[i] === high[i]) grid[i + N] = -99;
  function index(x, z, y = 0) {
    let i = cell(Math.max(-30,Math.min(30,x)), Math.max(-30,Math.min(30,z)));
    return Math.abs(grid[i] - y) <= Math.abs(grid[i + N] - y) ? i : i + N;
  }
  let last = -1;
  function route(x, z, X, Z, h = 0, H = 0) {
    const src = index(x, z, h),
      dst = index(X, Z, H);
    if (src === dst) return [X, Z];
    if (last !== dst) {
      last = dst;
      parent.fill(-1);
      queue[0] = dst;
      parent[dst] = dst;
      for (let n = 0, end = 1; n < end; n++) {
        const i = queue[n],
          base = i % N;
        for (let d of dirs) {
          for (let j = base + d; j < 2 * N; j += N) {
            if (parent[j] === -1 && grid[j]>-5 && grid[i]>-5 && grid[i]-grid[j]<.38 && grid[j]-grid[i]<3.55) {
              parent[j] = i;
              queue[end++] = j;
            }
          }
        }
      }
    }
    if (parent[src] === -1) return [X, Z];
    let j = parent[src],
      dir = (j % N) - (src % N);
    for (
      let t = 0;
      t < 4 && j !== dst && (parent[j] % N) - (j % N) === dir;
      t++
    )
      j = parent[j];
    return pos(j);
  }
  return { stand: (x, z, y = 0) => grid[index(x, z, y)], route };
}
