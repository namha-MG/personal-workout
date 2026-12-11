import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { writeFile } from 'node:fs/promises';

// Joint order: head, shoulder, hip, near elbow/hand/knee/foot, far elbow/hand/knee/foot.
const stand = [[155,42],[154,61],[151,103],[171,81],[188,85],[153,131],[150,156],[143,82],[160,90],[145,130],[142,156]];
const squat = [[178,67],[169,83],[134,121],[184,91],[200,83],[164,129],[150,156],[167,96],[190,90],[156,129],[142,156]];
const reach = [[192,48],[184,68],[161,106],[207,77],[230,75],[139,128],[121,156],[201,69],[229,68],[131,124],[113,156]];
const wall = [[219,64],[205,80],[171,117],[206,100],[230,75],[145,135],[121,156],[201,90],[229,68],[138,130],[113,156]];
const inclineStart = [[184,66],[172,82],[142,116],[192,94],[215,104],[124,136],[106,156],[189,92],[211,101],[118,133],[99,156]];
const inclineDown = [[212,82],[197,98],[154,123],[192,118],[215,104],[129,140],[106,156],[189,113],[211,101],[123,139],[99,156]];
const lungeLeft = [[159,69],[158,87],[156,124],[171,106],[174,123],[184,124],[184,156],[143,108],[143,122],[141,151],[115,154]];
const lungeRight = [[159,69],[158,87],[156,124],[170,106],[173,123],[141,151],[116,154],[143,108],[143,122],[181,124],[181,156]];
const lying = [[94,144],[114,144],[157,146],[134,150],[148,152],[187,113],[209,155],[129,147],[140,150],[183,108],[203,155]];
const elevated = [[94,144],[114,144],[152,116],[134,150],[148,152],[188,108],[209,155],[129,147],[140,150],[183,105],[203,155]];
const deadbug = [[94,144],[114,144],[157,146],[116,120],[117,96],[163,111],[191,110],[109,121],[108,98],[154,108],[185,105]];
const deadbugA = [[94,144],[114,144],[157,146],[93,130],[71,117],[163,111],[191,110],[109,121],[108,98],[188,139],[216,130]];
const deadbugB = [[94,144],[114,144],[157,146],[116,120],[117,96],[185,140],[218,130],[89,132],[67,121],[154,108],[185,105]];
const kneel = [[108,98],[127,112],[174,111],[125,133],[125,154],[172,148],[196,153],[134,132],[136,154],[180,145],[203,150]];
const birdA = [[108,98],[127,112],[174,111],[105,114],[79,111],[199,112],[222,111],[134,132],[136,154],[180,145],[203,150]];
const birdB = [[108,98],[127,112],[174,111],[125,133],[125,154],[172,148],[196,153],[102,113],[76,110],[199,109],[224,108]];
const row = [[112,70],[131,85],[174,96],[136,116],[141,146],[182,126],[197,156],[117,102],[105,120],[170,122],[181,156]];
const rowUp = [[112,70],[131,85],[174,96],[151,73],[153,105],[182,126],[197,156],[117,102],[105,120],[170,122],[181,156]];
const press = [[94,144],[114,144],[157,146],[116,117],[118,87],[187,113],[209,155],[106,120],[105,90],[183,108],[203,155]];
const pressDown = [[94,144],[114,144],[157,146],[132,150],[133,123],[187,113],[209,155],[102,150],[102,125],[183,108],[203,155]];
const marchA = [[155,42],[154,61],[151,103],[161,84],[179,71],[183,111],[178,139],[142,78],[133,94],[145,130],[142,156]];
const marchB = [[155,42],[154,61],[151,103],[144,81],[136,96],[153,131],[150,156],[161,83],[180,72],[180,108],[174,134]];
const chairSeated = [[151,75],[148,94],[130,118],[167,98],[184,92],[164,122],[162,156],[160,98],[178,94],[157,120],[154,156]];
const chairStanding = [[162,42],[161,61],[158,103],[178,68],[194,67],[161,130],[162,156],[173,72],[190,73],[154,130],[154,156]];
const calfStanding = [[153,42],[154,61],[152,102],[173,87],[197,100],[151,128],[150,156],[171,84],[195,97],[144,128],[143,156]];
const calfRaised = [[154,35],[155,54],[153,95],[176,84],[197,100],[153,121],[153,147],[172,81],[195,97],[146,121],[146,147]];
const strideA = [[155,44],[153,62],[151,103],[143,83],[130,97],[169,128],[181,156],[169,82],[184,83],[135,131],[124,155]];
const strideB = [[155,44],[153,62],[151,103],[170,81],[183,85],[138,129],[126,155],[140,82],[131,96],[167,126],[179,156]];
const strideMidA = [[155,40],[153,59],[150,100],[150,80],[159,94],[149,128],[148,156],[153,79],[159,87],[164,122],[149,142]];
const strideMidB = [[155,40],[153,59],[150,100],[153,79],[159,87],[165,121],[150,142],[150,80],[159,94],[148,128],[147,156]];
const gobletStand = stand.map((point, index) => ({3:[162,79],4:[169,66],7:[155,79],8:[166,65]})[index] ?? point);
const gobletSquat = squat.map((point, index) => ({3:[175,99],4:[187,83],7:[169,100],8:[184,82]})[index] ?? point);
const poses = {
  incline: [inclineStart, inclineDown], lunge: [stand, lungeLeft, stand, lungeRight],
  chair: [chairSeated, chairStanding], calf: [calfStanding, calfRaised],
  walk: [strideA, strideMidA, strideB, strideMidB],
  squat: [stand, squat], pushup: [reach, wall], bridge: [lying, elevated],
  deadbug: [deadbug, deadbugA, deadbug, deadbugB], march: [stand, marchA, stand, marchB],
  bird: [kneel, birdA, kneel, birdB], goblet: [gobletStand, gobletSquat],
  row: [row, rowUp], press: [press, pressDown]
};

const cues = {
  incline: ['Giữ thân thẳng, hạ ngực về phía bàn.', 'Đẩy lên có kiểm soát.'],
  lunge: ['Bước lùi và gập hai gối trong biên độ vừa sức.', 'Dồn lực qua chân trước để đứng lên.', 'Đổi chân, giữ thân thẳng.', 'Đứng lên và trở về vị trí đầu.'],
  chair: ['Nghiêng nhẹ về trước, đứng lên bằng hai chân.', 'Đẩy hông ra sau và ngồi xuống chậm.'],
  calf: ['Bám nhẹ điểm tựa, nhón hai gót.', 'Hạ gót từ từ về sàn.'],
  walk: ['Bước tự nhiên và thả lỏng vai.', 'Giữ bước ngắn, đặt chân nhẹ.', 'Vung tay đối diện chân bước.', 'Giữ nhịp còn nói được trọn câu.'],
  squat: ['Đẩy hông ra sau, giữ gót chạm sàn.', 'Đứng thẳng lên từ từ.'],
  pushup: ['Gập khuỷu, đưa ngực gần tường.', 'Đẩy ra, giữ thân thẳng.'],
  bridge: ['Siết mông và nâng hông.', 'Hạ hông xuống có kiểm soát.'],
  deadbug: ['Duỗi tay và chân đối diện.', 'Thu tay và chân về.', 'Đổi bên, giữ lưng dưới ổn định.', 'Thu tay và chân về.'],
  march: ['Nâng một gối và vung tay đối diện.', 'Đặt chân xuống nhẹ nhàng.', 'Nâng gối bên kia.', 'Trở về tư thế đứng.'],
  bird: ['Duỗi tay và chân đối diện.', 'Thu tay và chân về.', 'Đổi bên, giữ hông hướng xuống.', 'Về tư thế chống tay và gối.'],
  goblet: ['Giữ tạ sát ngực, hạ hông.', 'Đứng lên có kiểm soát.'],
  row: ['Kéo khuỷu về phía hông.', 'Hạ tạ xuống từ từ.'],
  press: ['Hạ tạ đến khi tay trên chạm sàn.', 'Đẩy tạ lên, giữ cổ tay thẳng.']
};

const width = 384;
const height = 216;
const pixelScale = 3;
const rasterWidth = width * pixelScale;
const rasterHeight = height * pixelScale;
const fps = 24;
const palette = { bg: 'f3f5ee', floor: '9daaa1', far: '795d96', near: '087164', torso: '193e37', skin: '304640', joint: 'f3f5ee', prop: '525e78' };
const ffmpeg = process.argv[2] ?? 'ffmpeg';
const requested = new Set(process.argv.slice(3));
const folder = new URL('../public/assets/', import.meta.url);

function figure(id, pose) {
  const shapes = [];
  const line = (a, b, color, weight) => shapes.push({ a, b, color, weight });
  const circle = (a, color, radius) => line(a, a, color, radius * 2);
  if (id === 'pushup') line([234, 40], [234, 157], 'prop', 4);
  if (id === 'incline') {
    line([209, 108], [254, 108], 'prop', 5);
    line([219, 111], [219, 158], 'prop', 3);
    line([250, 111], [250, 158], 'prop', 3);
  }
  if (id === 'row') {
    line([72, 125], [117, 125], 'prop', 5);
    line([77, 127], [77, 157], 'prop', 3);
    line([110, 127], [110, 157], 'prop', 3);
  }
  if (id === 'chair') {
    line([103, 88], [104, 126], 'prop', 4);
    line([104, 126], [145, 126], 'prop', 5);
    line([107, 128], [107, 158], 'prop', 3);
    line([141, 128], [141, 158], 'prop', 3);
  }
  if (id === 'calf') {
    line([192, 103], [228, 103], 'prop', 4);
    line([216, 105], [216, 158], 'prop', 4);
  }
  if (['bridge', 'deadbug', 'bird', 'press'].includes(id)) line([59, 157], [232, 157], 'prop', 4);
  function limbs(elbow, hand, knee, foot, color, size) {
    line(pose[1], pose[elbow], color, size);
    line(pose[elbow], pose[hand], color, size - 1);
    line(pose[2], pose[knee], color, size + 2);
    line(pose[knee], pose[foot], color, size);
    circle(pose[elbow], 'joint', 2.1);
    circle(pose[knee], 'joint', 2.4);
    circle(pose[hand], color, size / 1.9);
    const [x, y] = pose[foot];
    const direction = id === 'row' || id === 'bird' ? -1 : 1;
    const toe = id === 'calf' ? [calfStanding[foot][0] + 8, 157] : [x + 7 * direction, y];
    line([x - 1, y], toe, color, size - 2);
  }
  limbs(7, 8, 9, 10, 'far', 7);
  line(pose[0], pose[1], 'skin', 6);
  line(pose[1], pose[2], 'torso', 15);
  limbs(3, 4, 5, 6, 'near', 9);
  circle(pose[0], 'skin', 11);
  const [headX, headY] = pose[0];
  const facing = ['bird', 'row'].includes(id) ? -1 : 1;
  circle([headX + 4.5 * facing, headY - 1], 'joint', 1.5);
  const dumbbell = ([x, y]) => {
    line([x - 9, y], [x + 9, y], 'prop', 4);
    line([x - 9, y - 5], [x - 9, y + 5], 'prop', 6);
    line([x + 9, y - 5], [x + 9, y + 5], 'prop', 6);
  };
  if (id === 'goblet' || id === 'row') dumbbell(pose[4]);
  if (id === 'press') {
    dumbbell(pose[4]);
    dumbbell(pose[8]);
  }
  return shapes;
}

function frameScene(id, posesForExercise) {
  const allShapes = posesForExercise.flatMap(pose => figure(id, pose));
  const left = Math.min(...allShapes.map(({ a, b, weight }) => Math.min(a[0], b[0]) - weight / 2));
  const right = Math.max(...allShapes.map(({ a, b, weight }) => Math.max(a[0], b[0]) + weight / 2));
  const top = Math.min(...allShapes.map(({ a, b, weight }) => Math.min(a[1], b[1]) - weight / 2));
  const scale = Math.min((width - 42) / (right - left), (height - 46) / (161 - top));
  const transform = ([x, y]) => [width / 2 + (x - (left + right) / 2) * scale, height - 34 + (y - 161) * scale];
  const ground = { a: [18, height - 33], b: [width - 18, height - 33], color: 'floor', weight: 1.2 };
  return pose => [ground, ...figure(id, pose).map(({ a, b, color, weight }) => ({
    a: transform(a), b: a === b ? null : transform(b), color, weight: weight * scale
  }))];
}

function poster(shapes) {
  const content = shapes.map(({ a, b, color, weight }) => !b
    ? `<circle cx="${a[0]}" cy="${a[1]}" r="${weight / 2}" fill="#${palette[color]}"/>`
    : `<path d="M${a.join(' ')} L${b.join(' ')}" stroke="#${palette[color]}" stroke-width="${weight}" stroke-linecap="round"/>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><rect width="100%" height="100%" fill="#${palette.bg}"/>${content}</svg>`;
}

const rgb = Object.fromEntries(Object.entries(palette).map(([key, value]) => [key, Buffer.from(value, 'hex')]));
function raster(shapes) {
  const pixels = Buffer.alloc(rasterWidth * rasterHeight * 3, rgb.bg);
  for (const { a, b, color, weight } of shapes) {
    const r = weight * pixelScale / 2;
    const ax = a[0] * pixelScale;
    const ay = a[1] * pixelScale;
    const bx = (b ?? a)[0] * pixelScale;
    const by = (b ?? a)[1] * pixelScale;
    const dx = bx - ax;
    const dy = by - ay;
    const length = dx * dx + dy * dy;
    const outer = r + 0.5;
    const inner = Math.max(0, r - 0.5);
    const [red, green, blue] = rgb[color];
    for (let y = Math.max(0, Math.floor(Math.min(ay, by) - outer)); y <= Math.min(rasterHeight - 1, Math.ceil(Math.max(ay, by) + outer)); y++) {
      for (let x = Math.max(0, Math.floor(Math.min(ax, bx) - outer)); x <= Math.min(rasterWidth - 1, Math.ceil(Math.max(ax, bx) + outer)); x++) {
        const t = length ? Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / length)) : 0;
        const distance = (x - ax - dx * t) ** 2 + (y - ay - dy * t) ** 2;
        if (distance >= outer ** 2) continue;
        const opacity = distance <= inner ** 2 ? 1 : outer - Math.sqrt(distance);
        const at = (y * rasterWidth + x) * 3;
        pixels[at] += (red - pixels[at]) * opacity;
        pixels[at + 1] += (green - pixels[at + 1]) * opacity;
        pixels[at + 2] += (blue - pixels[at + 2]) * opacity;
      }
    }
  }
  return pixels;
}

function timestamp(frames) {
  const ms = Math.round(frames * 1000 / fps);
  return `00:${String(Math.floor(ms / 1000)).padStart(2, '0')}.${String(ms % 1000).padStart(3, '0')}`;
}

for (const [id, frames] of Object.entries(poses)) {
  if (requested.size && !requested.has(id)) continue;
  const scene = frameScene(id, frames);
  await writeFile(new URL(`${id}.svg`, folder), poster(scene(frames[1])));
  const move = frames.length === 2 ? 44 : 32;
  const hold = 16;
  const section = move + hold;
  const captions = cues[id].map((caption, i) => `${timestamp(i * section)} --> ${timestamp((i + 1) * section)} line:91%\n${caption}`).join('\n\n');
  await writeFile(new URL(`${id}.vtt`, folder), `WEBVTT\n\n${captions}\n`);
  const encoder = spawn(ffmpeg, [
    '-hide_banner', '-loglevel', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24',
    '-s', `${rasterWidth}x${rasterHeight}`, '-r', String(fps), '-i', '-', '-c:v', 'libx264',
    '-preset', 'fast', '-crf', '18', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', `public/assets/${id}.mp4`
  ], { stdio: ['pipe', 'inherit', 'inherit'] });
  const done = once(encoder, 'close');
  for (let segment = 0; segment < frames.length; segment++) {
    const source = frames[segment];
    const destination = frames[(segment + 1) % frames.length];
    for (let frame = 0; frame < move; frame++) {
      const t = (1 - Math.cos(Math.PI * frame / move)) / 2;
      const pose = source.map(([x, y], i) => [x + (destination[i][0] - x) * t, y + (destination[i][1] - y) * t]);
      if (!encoder.stdin.write(raster(scene(pose)))) await once(encoder.stdin, 'drain');
    }
    const endpoint = raster(scene(destination));
    for (let frame = 0; frame < hold; frame++) {
      if (!encoder.stdin.write(endpoint)) await once(encoder.stdin, 'drain');
    }
  }
  encoder.stdin.end();
  const [code] = await done;
  if (code !== 0) throw new Error(`Could not encode ${id} (FFmpeg exit ${code})`);
  console.log(`Generated ${id}`);
}
