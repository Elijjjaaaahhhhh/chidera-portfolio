import re, pathlib, html
R = pathlib.Path('/home/user/chidera-portfolio')
L = pathlib.Path('/tmp/src/index.orig.html').read_text().split('\n')
blk = lambda a, b: '\n'.join(L[a-1:b])
def fix(s):
    s = re.sub(r'(src|href|data-full)="assets/', r'\1="/assets/', s)
    return s
HERO = fix(blk(48, 65)).replace('href="#work"', 'href="/work"').replace('href="#certifications"', 'href="/about#certifications"').replace('id="top"', 'id="top"')
NOW = fix(blk(69, 100))
SG = fix(blk(112, 146)); MAC = fix(blk(149, 198)); AG = fix(blk(201, 241))
ABOUT = fix(blk(246, 286)); CONTACT = fix(blk(291, 304))
for name, no in (('SG','01'), ('MAC','02'), ('AG','03')):
    s = globals()[name]
    s = re.sub(r'<p class="kick"><span>[ABC]</span>', f'<p class="kick"><span>{no}</span>', s)
    s = re.sub(r'<h3>(.*?)</h3>', r'<h1>\1</h1>', s, count=1)
    globals()[name] = s

NAV = [('/work', 'Work', '01'), ('/credpal', 'CredPal', '02'), ('/about', 'About', '03'), ('/contact', 'Contact', '04')]
PROJECTS = [
  dict(slug='supplyguard', name='SupplyGuard', no='01', tag='Forecasting · Data engineering · Power BI', num='7.6%', numlive='', img='/assets/sg-02.png',
       line='7.6% less forecast error than the best baseline, turned into a funded order.', body=SG),
  dict(slug='macro-tracker', name='Nigeria Macro Tracker', no='02', tag='Automation · Microsoft Fabric · Power BI', num='49.17', numlive='score', img='/assets/macro-01.png',
       line='Six economic signals folded into one stress score that refreshes itself every Monday.', body=MAC),
  dict(slug='amazing-grace', name='Amazing Grace Retail BI', no='03', tag='Retail BI · SQL Server · DAX', num='26%', numlive='', img='/assets/ag-01-seasonality.png',
       line='A year of thrift-store sales, where one month carried a quarter of the revenue.', body=AG),
]

def head(title, desc, path):
    full = 'Ibeh Chidera Elijah Portfolio' if path == '/' else f'{title} · Ibeh Chidera Elijah Portfolio'
    return f'''<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{full}</title>
<meta name="description" content="{html.escape(desc)}">
<meta property="og:title" content="{full}">
<meta property="og:description" content="{html.escape(desc)}">
<meta name="theme-color" content="#F3F1EC">
<script>try{{var t=localStorage.getItem("theme")||(matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light");document.documentElement.dataset.theme=t;if(sessionStorage.getItem("curtain"))document.documentElement.classList.add("arriving")}}catch(e){{}}</script>
<link rel="icon" href="/assets/favicon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,400..900&family=Instrument+Serif:ital@0;1&family=Instrument+Sans:wght@400;500;600&family=DM+Mono:wght@400;500&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/styles.css">
</head>
<body data-page="{path}">
<div class="curtain" aria-hidden="true"><span class="c-dot"></span><span class="c-title"></span></div>
<script>try{{var c=sessionStorage.getItem("curtain");if(c)document.querySelector(".c-title").textContent=c}}catch(e){{}}</script>
<a class="skip" href="#main">Skip to content</a>
<div class="grid-bg" aria-hidden="true"></div>
'''

def topbar(path):
    links = ''.join(f'<a href="{h}" data-label="{n}"{" class=\"on\" aria-current=\"page\"" if path.startswith(h) else ""}>{n}</a>' for h, n, _ in NAV)
    menu = ''.join(f'<li><a href="{h}" data-label="{n}"><small>{no}</small>{n}</a></li>' for h, n, no in NAV)
    return f'''<header class="top" id="topbar">
  <a class="mark" href="/" data-label="Home" aria-label="Chidera Elijah Ibeh, home">
    <span class="mono" aria-hidden="true"><b>c</b><b class="i">i<i class="stem"></i></b><i class="dot"></i></span>
    <span class="who">Chidera Elijah Ibeh</span>
  </a>
  <div class="ticker" aria-live="off">
    <i class="pulse"></i>
    <span class="tick-win"><span class="tick-reel" id="tick-reel">
      <span>BI Analyst at CredPal · Lagos <b id="clock">--:--</b></span>
      <span>NG stress index <b data-live="score">49.17</b> · <span data-live="month">December 2026</span></span>
      <span>Microsoft Certified <b>DP-600 · DP-700 · AI-300</b></span>
      <span>Open to BI and analytics engineering roles</span>
    </span></span>
  </div>
  <nav aria-label="Main" id="nav">{links}<i class="nav-ind" aria-hidden="true"></i></nav>
  <button class="theme" id="theme" type="button" aria-label="Switch to dark mode"><i class="orb"></i></button>
  <a class="cv" href="/assets/chidera-ibeh-cv.pdf" download>CV <span aria-hidden="true">↓</span></a>
  <button class="menu-btn" id="menu-btn" type="button" aria-expanded="false" aria-controls="menu"><span class="mb-open">Menu</span><span class="mb-close">Close</span><i></i></button>
  <i class="progress" id="progress" aria-hidden="true"></i>
</header>
<div class="menu" id="menu" hidden>
  <ol>{menu}</ol>
  <div class="menu-foot"><a href="mailto:elichidera@gmail.com">elichidera@gmail.com</a><a href="/assets/chidera-ibeh-cv.pdf" download>CV ↓</a></div>
</div>
'''

def nextlink(href, label, kicker='Next'):
    return f'''<a class="next-page wrap" href="{href}" data-label="{label}">
  <small>{kicker}</small><span class="np-t">{label}</span><span class="np-a" aria-hidden="true">→</span>
</a>
'''

FOOT = '''<footer class="site-foot">
  <div class="wrap sf-grid">
    <div class="sf-cta">
      <p class="label">Say hello</p>
      <a class="sf-mail" href="mailto:elichidera@gmail.com">elichidera@gmail.com</a>
    </div>
    <ul class="sf-nav">
      <li><a href="/" data-label="Home">Home</a></li><li><a href="/work" data-label="Work">Work</a></li><li><a href="/credpal" data-label="CredPal">CredPal</a></li><li><a href="/about" data-label="About">About</a></li><li><a href="/contact" data-label="Contact">Contact</a></li>
    </ul>
    <ul class="sf-nav">
      <li><a href="https://www.linkedin.com/in/elijah-ibeh" target="_blank" rel="noopener">LinkedIn ↗</a></li><li><a href="https://github.com/Elijjjaaaahhhhh" target="_blank" rel="noopener">GitHub ↗</a></li><li><a href="/assets/chidera-ibeh-cv.pdf" download>CV ↓</a></li>
    </ul>
  </div>
  <div class="foot wrap">
    <p>© 2026 Chidera Elijah Ibeh · Lagos, Nigeria</p>
    <p>Every chart is drawn from the projects' own data · Updated December 2026</p>
  </div>
</footer>
<dialog class="lightbox" id="lightbox">
  <button class="lb-close" type="button" aria-label="Close">Close ×</button>
  <img id="lb-img" alt="">
  <p id="lb-cap"></p>
</dialog>
<div class="tip" id="tip" role="status" aria-live="polite"></div>
<img class="peek" id="peek" alt="" aria-hidden="true">
<script src="/data.js"></script>
<script src="/app.js"></script>
</body>
</html>
'''

def rows():
    out = []
    for p in PROJECTS:
        num = f'<span data-live="{p["numlive"]}">{p["num"]}</span>' if p['numlive'] else p['num']
        out.append(f'''    <li><a class="row" href="/work/{p["slug"]}" data-label="{p["name"]}" data-img="{p["img"]}">
      <span class="r-no">{p["no"]}</span><span class="r-name">{p["name"]}<small>{p["tag"]}</small></span><span class="r-num">{num}</span><span class="r-go" aria-hidden="true">→</span>
    </a></li>''')
    return '\n'.join(out)

def page(path, title, desc, body):
    return head(title, desc, path) + topbar(path) + f'<main id="main">\n{body}\n</main>\n' + FOOT

def phead(no, eyebrow, h1, lede):
    return f'''<header class="page-head wrap">
  <p class="eyebrow"><span>{no}</span>{eyebrow}</p>
  <h1>{h1}</h1>
  {f'<p class="lede">{lede}</p>' if lede else ''}
</header>'''

pages = {}
# HOME
pages['index.html'] = page('/', 'Home', 'Chidera Elijah Ibeh is a business intelligence analyst in Lagos who builds the whole path from raw data to the decision: SQL, pipelines, models and Power BI.', f'''{HERO}

<section class="home-work wrap">
  <header class="sec-head">
    <span class="sec-no">01</span>
    <h2>Selected <em>work</em></h2>
    <p>Three projects, each with its own page. Pick one to go inside.</p>
  </header>
  <ol class="rows">
{rows()}
  </ol>
  <a class="all-work" href="/work" data-label="Work">All the work, side by side →</a>
</section>

<section class="home-now">
  <a class="wrap hn-in" href="/credpal" data-label="CredPal">
    <span class="sec-no">02 · Now</span>
    <span class="hn-h">BI Analyst at <em>CredPal</em></span>
    <span class="hn-stats"><span><b>Gate&nbsp;1</b>credit model upgrade</span><span><b>100K+</b>users in my dashboard</span><span><b class="red">79%</b>faster cohort query</span></span>
    <span class="hn-go">Inside the role <i aria-hidden="true">→</i></span>
  </a>
</section>

{nextlink('/about', 'About me', '03 · Next')}''')

# WORK INDEX
cards = '\n'.join(f'''  <a class="card" href="/work/{p["slug"]}" data-label="{p["name"]}">
    <span class="c-img"><img src="{p["img"]}" alt="" loading="lazy"></span>
    <span class="c-meta"><span class="c-no">{p["no"]}</span><span class="c-tag">{p["tag"]}</span></span>
    <span class="c-num">{f'<span data-live="{p["numlive"]}">{p["num"]}</span>' if p["numlive"] else p["num"]}</span>
    <span class="c-name">{p["name"]}</span>
    <span class="c-line">{p["line"]}</span>
    <span class="c-go">Open the case <i aria-hidden="true">→</i></span>
  </a>''' for p in PROJECTS)
pages['work.html'] = page('/work', 'Work', 'Three BI projects by Chidera Elijah Ibeh: SupplyGuard forecasting, the Nigeria Macro Tracker and Amazing Grace retail BI.', f'''{phead('01', 'Work · three projects', 'Selected <em>work</em>', 'One habit across all three: start with the decision someone needs to make, then build backwards until the data can carry it.')}
<section class="cards wrap">
{cards}
</section>
{nextlink('/credpal', 'CredPal', '02 · Next')}''')

# PROJECT PAGES
for i, p in enumerate(PROJECTS):
    prv, nxt = PROJECTS[i - 1], PROJECTS[(i + 1) % 3]
    body = f'''<nav class="crumbs wrap" aria-label="Breadcrumb"><a href="/work" data-label="Work">Work</a><span>/</span><b>{p["no"]} {p["name"]}</b></nav>
<div class="work case-page">
{p["body"]}
</div>
<nav class="pager wrap" aria-label="More projects">
  <a class="pg-prev" href="/work/{prv["slug"]}" data-label="{prv["name"]}"><small>← Previous</small><b>{prv["name"]}</b></a>
  <a class="pg-next" href="/work/{nxt["slug"]}" data-label="{nxt["name"]}"><small>Next project</small><b>{nxt["name"]}</b><span class="np-a" aria-hidden="true">→</span></a>
</nav>'''
    pages[f'work/{p["slug"]}.html'] = page(f'/work/{p["slug"]}', p['name'], p['line'], body)

# CREDPAL
now = NOW.replace('<span class="sec-no">01</span>', '<span class="sec-no">02</span>').replace('<h2>Now: BI Analyst at <em>CredPal</em></h2>', '<h1>Now: BI Analyst at <em>CredPal</em></h1>')
pages['credpal.html'] = page('/credpal', 'CredPal', 'What Chidera Elijah Ibeh does as a BI Analyst at CredPal: credit decisioning, dashboards, reconciliation and research.', f'''<section class="now now-page">
{now}
</section>
{nextlink('/about', 'About me', '03 · Next')}''')

# ABOUT
about = ABOUT.replace('<span class="sec-no">03</span>', '<span class="sec-no">03</span>').replace('<h2>About <em>me</em></h2>', '<h1>About <em>me</em></h1>')
pages['about.html'] = page('/about', 'About', 'About Chidera Elijah Ibeh: background, tools, timeline and certifications.', f'''<section class="about">
{about}
</section>
{nextlink('/contact', 'Contact', '04 · Next')}''')

# CONTACT
contact = CONTACT.replace('<h2>', '<h1>').replace('</h2>', '</h1>').replace(' <li><a href="/assets/chidera-ibeh-cv.pdf" download>CV ↓</a></li>', ' <li><a href="/assets/chidera-ibeh-cv.pdf" download>CV ↓</a></li>')
pages['contact.html'] = page('/contact', 'Contact', 'Contact Chidera Elijah Ibeh about BI and analytics engineering roles.', f'''<section class="contact contact-page">
{contact}
</section>''')

for f, s in pages.items():
    out = R / f; out.parent.mkdir(parents=True, exist_ok=True); out.write_text(s)
print('\n'.join(pages))
