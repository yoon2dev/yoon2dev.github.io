// 몬스터가 걷는 길. "출발점에서 몇 스터드 왔나"(거리 숫자 하나)를 땅 위의 위치로 바꾼다.
// 원본 src/shared/Path.luau 와 같은 계산. 방장과 손님이 같은 계산을 쓰므로 거리 숫자만 보내면 된다.
import { PATH } from './config.js';

const starts = [];
const lens = [];
let total = 0;
for (let i = 0; i < PATH.length - 1; i++) {
  starts[i] = total;
  const dx = PATH[i + 1][0] - PATH[i][0];
  const dz = PATH[i + 1][1] - PATH[i][1];
  lens[i] = Math.hypot(dx, dz);
  total += lens[i];
}
export const pathLength = total;

// 거리 d 에서의 [x, z, dx, dz] (dx,dz 는 걷는 방향)
export function pathAt(d) {
  d = Math.min(Math.max(d, 0), total);
  let seg = PATH.length - 2;
  for (let i = 0; i < PATH.length - 1; i++) {
    if (d < starts[i] + lens[i]) { seg = i; break; }
  }
  const a = PATH[seg], b = PATH[seg + 1];
  const ux = (b[0] - a[0]) / lens[seg], uz = (b[1] - a[1]) / lens[seg];
  const t = d - starts[seg];
  return [a[0] + ux * t, a[1] + uz * t, ux, uz];
}

// 점 (x, z) 에서 길까지 가장 가까운 거리 (장식이 길을 막지 않게)
export function distToPath(x, z) {
  let best = Infinity;
  for (let i = 0; i < PATH.length - 1; i++) {
    const [ax, az] = PATH[i], [bx, bz] = PATH[i + 1];
    const abx = bx - ax, abz = bz - az;
    const t = Math.min(Math.max(((x - ax) * abx + (z - az) * abz) / (abx * abx + abz * abz), 0), 1);
    best = Math.min(best, Math.hypot(x - (ax + abx * t), z - (az + abz * t)));
  }
  return best;
}
