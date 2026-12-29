import { readFile, writeFile } from 'node:fs/promises'
import { headline, summary } from './src/homeIntro.js'

const shell = await readFile('dist/index.html', 'utf8')
const origin = 'https://hirehub-aryan.onrender.com/'
const title = 'HireHub | Search tech jobs and hire developers'
const description = 'Explore tech jobs by skill and location, practice interviews and track applications. Recruiters can post roles and review candidates on HireHub.'
const image = origin + 'hirehub-share.png'
const head = `<title>${title}</title>
  <link rel="canonical" href="${origin}">
  <meta name="description" content="${description}">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="HireHub">
  <meta property="og:url" content="${origin}">
  <meta property="og:title" content="${title}">
  <meta property="og:description" content="${description}">
  <meta property="og:image" content="${image}">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="HireHub — Search tech jobs and hire developers">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${title}">
  <meta name="twitter:description" content="${description}">
  <meta name="twitter:image" content="${image}">`

const intro = `<div id="root">
  <main style="max-width:52rem;margin:auto;padding:10vh 6%;text-align:center;font:18px/1.6 system-ui;color:#101828">
    <strong style="color:#4338ca;font-size:24px">HireHub</strong>
    <h1 style="font-size:clamp(34px,6vw,60px);font-weight:800;letter-spacing:-.04em;line-height:1.1;margin:32px 0 20px">${headline}</h1>
    <p>${summary}</p>
    <p style="margin:28px 0"><a style="color:#4338ca;text-decoration:underline" href="/jobs">Browse tech jobs</a> · <a style="color:#4338ca;text-decoration:underline" href="/create-job">Post a job</a></p>
    <p>Practice interviews with role-specific questions. Recruiters can review applicants and send live status updates.</p>
    <noscript>Enable JavaScript for search, sign-in and applications.</noscript>
  </main>
</div>`

// Keep deep links free of the homepage canonical URL and introduction.
const home = shell.replace(/<meta name="description"[^>]*>\s*<title>HireHub<\/title>/, head)
  .replace('<div id="root"></div>', intro)
if (!home.includes(head) || !home.includes(intro)) throw Error('Unexpected Vite HTML template')
await writeFile('dist/app.html', shell)
await writeFile('dist/index.html', home)
