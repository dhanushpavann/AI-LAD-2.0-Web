import { build } from 'esbuild'
import fs from 'node:fs'
import { feature } from 'topojson-client'
// Convert Natural Earth coastlines to a compact, evenly spaced dot lattice.
const atlas = JSON.parse(
  fs.readFileSync('node_modules/world-atlas/land-110m.json', 'utf8'),
)
const polygons = feature(atlas, atlas.objects.land).features.flatMap((f) =>
  f.geometry.type === 'Polygon'
    ? [f.geometry.coordinates]
    : f.geometry.coordinates,
)
const rad = Math.PI / 180,
  points = []
for (let lat = -83; lat < 85; lat += 1.46) {
  const step = 1.46 / Math.cos(rad * lat)
  for (const polygon of polygons) {
    const cuts = []
    for (const ring of polygon)
      for (let i = 1; i < ring.length; i++) {
        const [x, y] = ring[i - 1],
          [u, v] = ring[i]
        if (y > lat !== v > lat) cuts.push(x + ((lat - y) * (u - x)) / (v - y))
      }
    cuts.sort((a, b) => a - b)
    for (let j = 0; j + 1 < cuts.length; j += 2)
      for (
        let lon = step * Math.ceil(cuts[j] / step);
        lon < cuts[j + 1];
        lon += step
      )
        points.push(Math.round(lon * 100), Math.round(lat * 100))
  }
}
// Keep the parser inside the standalone HTML, with no worker URL or CDN.
const worker = await build({
  entryPoints: ['src/import.worker.js'],
  bundle: true,
  write: false,
  minify: true,
  target: 'es2020',
})
const result = await build({
  entryPoints: ['src/main.jsx'],
  bundle: true,
  write: false,
  minify: true,
  target: 'es2020',
  format: 'iife',
  define: {
    'process.env.NODE_ENV': '"production"',
    __IMPORT_WORKER__: JSON.stringify(worker.outputFiles[0].text),
    __LAND__: JSON.stringify(
      Buffer.from(new Int16Array(points).buffer).toString('base64'),
    ),
  },
  legalComments: 'inline',
})
const js = result.outputFiles[0].text.replace(/<\/script/gi, '<\\/script')
const font = fs
  .readFileSync(
    'node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2',
  )
  .toString('base64')
const css = fs.readFileSync('src/style.css', 'utf8')
const favicon = fs.readFileSync('assets/favicon.svg').toString('base64')
const html =
  '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#090b11"><link rel="icon" type="image/svg+xml" sizes="any" href="data:image/svg+xml;base64,' +
  favicon +
  '"><title>AI LAD 2.0 · Security workspace</title><style>@font-face{font-family:Inter;src:url(data:font/woff2;base64,' +
  font +
  ') format("woff2");font-weight:100 900;font-display:swap}' +
  css +
  '</style></head><body><div id="root"></div><script>' +
  js +
  '</script></body></html>'
fs.writeFileSync('AI LAD 2.0.html', html)
console.log(
  'Built standalone HTML',
  Math.round(html.length / 1024),
  'KB ·',
  points.length / 2,
  'land dots',
)
