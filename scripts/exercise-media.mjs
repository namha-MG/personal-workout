import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { writeFile } from 'node:fs/promises';

// Joint order: head, shoulder, hip, near elbow/hand/knee/foot, far elbow/hand/knee/foot.
const stand = [[155,42],[154,61],[151,103],[171,81],[188,85],[153,131],[150,156],[143,82],[160,90],[145,130],[142,156]];
const squat = [[178,67],[169,83],[134,121],[184,91],[200,83],[164,129],[150,156],[167,96],[190,90],[156,129],[142,156]];
const reach = [[192,48],[184,68],[161,106],[207,77],[230,75],[139,128],[121,156],[201,69],[229,68],[131,124],[113,156]];
const wall = [[219,64],[205,80],[171,117],[206,100],[230,75],[145,135],[121,156],[201,90],[229,68],[138,130],[113,156]];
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
const gobletStand = stand.map((point, index) => ({3:[162,79],4:[169,66],7:[155,79],8:[166,65]})[index] ?? point);
const gobletSquat = squat.map((point, index) => ({3:[175,99],4:[187,83],7:[169,100],8:[184,82]})[index] ?? point);
const poses = {
  squat: [stand, squat], pushup: [reach, wall], bridge: [lying, elevated],
  deadbug: [deadbug, deadbugA, deadbug, deadbugB], march: [stand, marchA, stand, marchB],
  bird: [kneel, birdA, kneel, birdB], goblet: [gobletStand, gobletSquat],
  row: [row, rowUp], press: [press, pressDown]
};

const width = 320;
const height = 180;
const palette = { bg: '151a23', floor: '232b37', grid: '252e39', far: '7887a1', near: 'd5fa55', skin: 'f3dabd', prop: 'b8aaff' };
const input = process.argv[2] ?? 'ffmpeg';
const folder = new URL('../public/assets/', import.meta.url);

function scene(id, pose) {
  const shapes = [];
  const line = (a, b, color, weight) => shapes.push({ a, b, color, weight });
  const circle = (a, color, radius) => line(a, a, color, radius * 2);
  for (let x = 28; x <= 292; x += 22) {
    for (let y = 24; y <= 134; y += 22) circle([x, y], 'grid', 1);
  }
  line([28, 159], [292, 159], 'floor', 2);
  if (id === 'pushup') line([234, 40], [234, 157], 'prop', 4);
  if (id === 'row') {
    line([72, 125], [117, 125], 'prop', 5);
    line([77, 127], [77, 157], 'prop', 3);
    line([110, 127], [110, 157], 'prop', 3);
  }
  if (['bridge', 'deadbug', 'bird', 'press'].includes(id)) line([59, 157], [232, 157], 'prop', 4);
  for (const [a, b] of [[1, 7], [7, 8], [2, 9], [9, 10]]) line(pose[a], pose[b], 'far', 7);
  line(pose[1], pose[2], 'near', 13);
  for (const [a, b] of [[1, 3], [3, 4], [2, 5], [5, 6]]) line(pose[a], pose[b], 'near', 8);
  circle(pose[0], 'skin', 10);
  const dumbbell = ([x, y]) => {
    line([x - 8, y], [x + 8, y], 'prop', 4);
    line([x - 8, y - 4], [x - 8, y + 4], 'prop', 4);
    line([x + 8, y - 4], [x + 8, y + 4], 'prop', 4);
  };
  if (id === 'goblet' || id === 'row') dumbbell(pose[4]);
  if (id === 'press') {
    dumbbell(pose[4]);
    dumbbell(pose[8]);
  }
  return shapes;
}

function poster(shapes) {
  const content = shapes.map(({ a, b, color, weight }) => a === b
    ? `<circle cx="${a[0]}" cy="${a[1]}" r="${weight / 2}" fill="#${palette[color]}"/>`
    : `<path d="M${a.join(' ')} L${b.join(' ')}" stroke="#${palette[color]}" stroke-width="${weight}" stroke-linecap="round"/>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><rect width="100%" height="100%" fill="#${palette.bg}"/>${content}</svg>`;
}

const rgb = Object.fromEntries(Object.entries(palette).map(([key, value]) => [key, Buffer.from(value, 'hex')]));
function raster(shapes) {
  const pixels = Buffer.alloc(width * height * 3, rgb.bg);
  for (const { a, b, color, weight } of shapes) {
    const r = weight / 2;
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const length = dx * dx + dy * dy;
    for (let y = Math.max(0, Math.floor(Math.min(a[1], b[1]) - r)); y <= Math.min(height - 1, Math.ceil(Math.max(a[1], b[1]) + r)); y++) {
      for (let x = Math.max(0, Math.floor(Math.min(a[0], b[0]) - r)); x <= Math.min(width - 1, Math.ceil(Math.max(a[0], b[0]) + r)); x++) {
        const t = length ? Math.min(1, Math.max(0, ((x - a[0]) * dx + (y - a[1]) * dy) / length)) : 0;
        if ((x - a[0] - dx * t) ** 2 + (y - a[1] - dy * t) ** 2 <= r * r) rgb[color].copy(pixels, (y * width + x) * 3);
      }
    }
  }
  return pixels;
}

for (const [id, frames] of Object.entries(poses)) {
  await writeFile(new URL(`${id}.svg`, folder), poster(scene(id, frames[1])));
  const process = spawn(input, ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${width}x${height}`, '-r', '24', '-i', '-', '-c:v', 'libx264', '-vf', 'scale=640:360:flags=lanczos', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', `public/assets/${id}.mp4`], { stdio: ['pipe', 'inherit', 'inherit'] });
  const done = once(process, 'close');
  for (let segment = 0; segment < frames.length; segment++) {
    const source = frames[segment];
    const destination = frames[(segment + 1) % frames.length];
    const count = frames.length === 2 ? 48 : 30;
    for (let frame = 0; frame < count; frame++) {
      const t = (1 - Math.cos(Math.PI * frame / count)) / 2;
      const pose = source.map(([x, y], i) => [x + (destination[i][0] - x) * t, y + (destination[i][1] - y) * t]);
      if (!process.stdin.write(raster(scene(id, pose)))) await once(process.stdin, 'drain');
    }
  }
  process.stdin.end();
  const [code] = await done;
  if (code !== 0) throw new Error(`Could not encode ${id} (FFmpeg exit ${code})`);
  console.log(`Generated ${id}`);
}
