/*
 * ─────────────────────────────────────────────────────────────
 *  EDIT THIS FILE to make the site yours.
 * ─────────────────────────────────────────────────────────────
 *
 *  Menu item types:
 *    { label, items: [...] }          → submenu
 *    { label, text: `<p>html</p>` }   → scrollable text page
 *    { label, href: "https://..." }   → opens a link (new tab)
 *    { label, music: [songs] }        → song list + Now Playing screen
 *    { label, game: "brick" }         → Brick game
 *    { label, settings: true }        → Settings
 *
 *  This file powers both the desktop site (/) and the iPod site (/ipod/).
 *
 *  Optional on any item:
 *    icon: "folder" | "document" | "user" | "code" | "mail" | "music" | …
 *          — which desktop icon to draw (see js/icons.js). A sensible
 *          default is picked from the item type when omitted.
 *    art:  "img/whatever.jpg" — a picture for the item: the iPod shows it in
 *          its right-hand panel, the desktop uses it as the folder thumbnail.
 *
 *  Songs: { title, artist, album, duration: "3:24", art?, audio? }
 *    - audio is optional (path to an mp3). Without it, playback is simulated.
 */

window.SITE = {
  name: "Prabu",          // title bar + browser tab
  logo: null,             // e.g. "img/logo.png" — null uses an auto-generated monogram
  fullName: "Prabu Ramanababu",
  tagline: "CS & Business @ Northeastern",

  menu: [
    {
      label: "About",
      icon: "user",
      text: `
        <h2>Hi, I'm Prabu 👋</h2>
        <p>I study <b>Computer Science and Business Administration</b> (Finance concentration) at <b>Northeastern University</b> in Boston, in the John Martinson Honors Program. Class of 2029.</p>
        <p>I like building things end to end: a market-making bot trading real money on Kalshi, a manga translation pipeline, a maritime evidence engine, and a daily coding puzzle game.</p>
        <p>I also founded <b>Loom&amp;Sand</b>, a lifestyle brand making towels, totes and cushions with artisans in Tamil Nadu, India, and I'm on the Software Engineering track of <b>TAMID</b> at Northeastern.</p>
        <p><b>Open to co-op: January – June 2027.</b> Say hi through Mail or LinkedIn.</p>
        <p>Outside of code: EDM music production, rock climbing, hiking, tennis, pickleball, acting, vintage fashion and prediction markets.</p>
      `,
    },
    {
      label: "Projects",
      items: [
        {
          label: "Kalshi Bot",
          text: `
            <h2>Kalshi RFQ Market Maker</h2>
            <p>A market maker trading real capital on Kalshi, a CFTC-regulated exchange. It quotes both sides of multi-leg combo requests at about 5,000 requests a minute, live 24/7 on a Linux server with Prometheus and Grafana monitoring.</p>
            <p>Correlated markets move together, so multiplying leg prices badly misprices a parlay. The bot uses a Gaussian copula fitted on 43,000+ settled windows across 21 markets, with 100,000-path Monte Carlo pricing.</p>
            <p>An async, event-driven engine (WebSockets and signed REST) prices, quotes and runs a last-look check on every acceptance, confirming in about 50 ms against Kalshi's 3-second window.</p>
            <p>Layered risk controls (per-trade, exposure and per-window caps, daily-loss and drawdown pauses, an equity floor and a kill switch) and automatic reconciliation with the exchange's records keep it safe.</p>
            <p>It was validated with historical replay, shadow quoting and paper trading, which caught an overstated edge and a side-mapping bug before going live. CI runs lint, 67 unit tests and a replay regression on every push.</p>
            <p><b>Stack:</b> Python, asyncio, NumPy, SQLite, Docker, Prometheus, Grafana</p>
            <p><a href="https://github.com/prpr00007/kalshi-rfq-bot-writeup" target="_blank" rel="noopener">Read the write-up →</a></p>
          `,
        },
        {
          label: "Scriptiq",
          text: `
            <h2>Scriptiq</h2>
            <p>A full-stack tool for translating manga into English. It finds the speech bubbles, reads the Japanese, translates with a vision LLM that sees the whole page, and typesets the English back into the art.</p>
            <p>The model works out who is speaking in each bubble and keeps a memory of each series: characters, glossary and running jokes, so names and voices stay consistent.</p>
            <p>OpenCV grows each narrow Japanese text box out to the real bubble outline, so the English fits the bubble instead of a thin column.</p>
            <p>A React editor lets you fix every step, and whole chapters translate and download as a zip.</p>
            <p>93% text-extraction accuracy across 1,000+ pages, tested with 2 translation teams.</p>
            <p><b>Stack:</b> Python, FastAPI, OpenCV, EasyOCR, manga-ocr, Claude, React, Docker</p>
            <p><a href="https://github.com/prpr00007/scriptiq-writeup" target="_blank" rel="noopener">Read the write-up →</a></p>
          `,
        },
        {
          label: "Varrow",
          text: `
            <h2>Varrow</h2>
            <p><b>In progress</b> · Nov 2026 – Present</p>
            <p>When an undersea cable is damaged, investigators can usually work out which ship was there. The case tends to fall apart one step later, when the crew offers an innocent explanation: bad weather, engine trouble, a faulty transponder or GPS jamming.</p>
            <p>Varrow tests those explanations. Given a vessel and a time window, it finds the notable events in its track (slowdowns and AIS gaps) and checks each explanation against data that doesn't come from the suspect ship: nearby vessels, receiver coverage, aircraft reporting GPS interference, and weather reanalysis.</p>
            <p>The output weighs each explanation, says plainly what public data can't decide, and ships with a manifest so anyone can reproduce every number from the raw inputs. It weighs evidence; it doesn't decide guilt.</p>
            <p>So far: a recorder for the live Finnish AIS stream, a fetcher that pulls single days out of the Danish Maritime Authority's 15–20 GB monthly archives using HTTP range requests, clean flagged tracks, and a slowdown detector.</p>
            <p><b>Stack:</b> Python, Parquet, Docker, public AIS and weather data</p>
          `,
        },
        {
          label: "ArbCheck",
          text: `
            <h2>ArbCheck</h2>
            <p><b>TAMID team project</b> · Fall 2026</p>
            <p>A real-time scanner for price gaps between Kalshi and Polymarket on the same event, and whether each gap survives fees, order-book depth and resolution risk. Scanner only: no orders and no real money.</p>
            <p>Built with a three-person team. I wrote the live WebSocket feeds for both exchanges (Kalshi's signed connection with sequence-gap resync, and Polymarket's with drift detection), moved the opportunity engine onto those live books, built the first Kalshi poller, and set up the server deploy.</p>
            <p><b>Stack:</b> Python, WebSockets, asyncio, pytest, systemd</p>
            <p><a href="https://github.com/thaddiusrozbicki/arbcheck" target="_blank" rel="noopener">View on GitHub →</a></p>
          `,
        },
        {
          label: "while(streak)",
          text: `
            <h2>while(streak)</h2>
            <p>A daily coding puzzle game, like Wordle for code. Everyone gets the same four puzzles each day, keeps a streak going, and shares a result grid.</p>
            <p><b>Order</b> puts shuffled lines of code back in order (with a decoy line mixed in). <b>Bug Hunt</b> finds the one wrong line. <b>Output</b> picks what a snippet prints. <b>Fill</b> picks the missing token.</p>
            <p>It runs fully offline, with optional sign-in and leaderboards.</p>
            <p><b>Stack:</b> React Native, Expo, TypeScript, Supabase</p>
            <p><a href="https://github.com/prpr00007/while-streak" target="_blank" rel="noopener">View on GitHub →</a></p>
          `,
        },
        {
          label: "Tello",
          text: `
            <h2>Tello</h2>
            <p>An iOS app built for the Apple Swift Student Challenge. Point the camera at a real-world object and Tello writes a personalised AI story about it for kids aged 5–10.</p>
            <p>Every word is tappable, spoken aloud and visual. It's designed for dyslexia, ADHD and ESL learners.</p>
            <p><b>Stack:</b> Swift, SwiftUI, Vision, AVFoundation</p>
            <p><a href="https://github.com/prpr00007/Tello" target="_blank" rel="noopener">View on GitHub →</a></p>
          `,
        },
        {
          label: "VaultOS",
          text: `
            <h2>VaultOS</h2>
            <p><b>BostonHacks 2025</b> · Oct 2025</p>
            <p>A retro-futuristic financial command center built with a two-person team. It flags phishing links, automates saving and explains transactions in plain language.</p>
            <p>I built Guard Mode, a link analyzer that checks URLs against 15+ red-flag signals and gives a 1–10 risk score without ever loading the page, and wired in Google Gemini for the explanations.</p>
            <p><b>Stack:</b> Python, FastAPI, React, Gemini API, Capital One Nessie API</p>
          `,
        },
        {
          label: "Market Bot",
          text: `
            <h2>Prediction Market Bot</h2>
            <p>An early trading bot for prediction markets like Polymarket. It looked for moments when a prediction market's price drifted away from what deeper traditional markets implied, and showed me why that edge is hard to find, which led to the Kalshi market maker.</p>
            <p><b>Stack:</b> Python, pandas, Jupyter, FRED data, Docker</p>
          `,
        },
        {
          label: "AI Merge Foreman",
          text: `
            <h2>AI Merge Foreman</h2>
            <p>A system for preventing and resolving merge conflicts when several AI agents and AI-assisted developers edit the same codebase at once.</p>
            <p>Every change, whether from an autonomous agent or a pasted ChatGPT suggestion, goes through one "foreman" layer that coordinates edits before they collide.</p>
          `,
        },
      ],
    },
    {
      label: "Experience",
      items: [
        {
          label: "Loom&Sand",
          text: `
            <h2>Loom&amp;Sand LLC</h2>
            <p><b>Founder</b> · Sep 2024 – Present</p>
            <p>Founded a lifestyle brand LLC, sourcing $20K of beach towels, tote bags and throw cushions made in Tamil Nadu, India.</p>
            <p>I vetted and negotiated with manufacturers in India on pricing, minimum order quantities and payment terms, and managed international freight, customs clearance and import duties, re-planning timelines through production delays.</p>
            <p>I work with local artists on original designs, and I'm building the marketing strategy ahead of launch.</p>
          `,
        },
        {
          label: "TAMID",
          text: `
            <h2>TAMID Group at Northeastern</h2>
            <p><b>Software Engineering Track</b> · Boston, MA · Sep 2026 – Present</p>
            <p>Selected as 1 of 30 from 500+ applicants. Training in consulting, software engineering and investment fund work, including a client project for a local Boston venture.</p>
            <p>My team's software project is ArbCheck, a Kalshi–Polymarket price-gap scanner (see Projects).</p>
          `,
        },
        {
          label: "Tamil Academy",
          text: `
            <h2>Central Texas Tamil Academy</h2>
            <p><b>Assistant to the Academy Director</b> · Austin, TX · Aug 2023 – May 2025</p>
            <p>Managed instructors and student enrollment for a nonprofit academy serving 500+ students and staff, trained instructors on student engagement, and helped plan and run academy-wide events.</p>
          `,
        },
        {
          label: "CATA",
          text: `
            <h2>Capital Area Tennis Association</h2>
            <p><b>Tournament Site Director</b> · Austin, TX · May 2023 – Jul 2025</p>
            <p>Ran tournament-day operations for 200+ 16U/18U players and their families, keeping events on schedule and resolving conflicts under time pressure.</p>
          `,
        },
        {
          label: "Leadership",
          text: `
            <h2>Leadership</h2>
            <p>Co-Founder &amp; CEO, FIRST Robotics Team</p>
            <p>Co-Founder &amp; VP, Engineering Club</p>
            <p>Founder &amp; President, Asian Student Alliance</p>
            <p>Team Captain, Stony Point High School Tennis</p>
            <p>Director of Social Outreach, DECA</p>
            <p>Founder, Vintage Resale Shop: sourced and sold 40+ vintage pieces via Depop, Vinted and word of mouth</p>
            <p>Volunteer Mentor, Title I tutoring</p>
          `,
        },
      ],
    },
    {
      label: "Skills",
      icon: "terminal",
      text: `
        <h2>Skills</h2>
        <p><b>Languages:</b> Python, Java, C++, TypeScript, JavaScript, SQL, HTML/CSS</p>
        <p><b>Frameworks:</b> PyTorch, pandas, NumPy, asyncio, FastAPI, Node.js, Express, React, React Native, OpenCV, EasyOCR, Fabric.js</p>
        <p><b>Tools:</b> Git, GitHub Actions, Docker, AWS, PostgreSQL, SQLite, Prometheus, Grafana, pytest, mypy, WebSockets, REST APIs</p>
        <p><b>AI &amp; quant:</b> machine learning, LLMs (OpenAI, Claude, Gemini), Monte Carlo simulation, Gaussian copula modeling</p>
        <p><b>Coursework:</b> Foundations of Artificial Intelligence (graduate-level), Algorithms and Data, Program Design and Implementation 1–2, Discrete Structures</p>
        <p><b>Spoken:</b> English, Tamil</p>
      `,
    },
    {
      label: "Music",
      music: [
        { title: "andy warhol", artist: "Kai Angel",    album: "Shh...",         duration: "2:56" },
        { title: "BKK",         artist: "SEBii & kimj", album: "BKK",            duration: "3:00" },
        { title: "everything",  artist: "Joey Cash",    album: "poser",          duration: "2:03" },
        { title: "Pyramids",    artist: "Frank Ocean",  album: "channel ORANGE", duration: "9:53" },
      ],
    },
    { label: "GitHub",    icon: "code", href: "https://github.com/prpr00007" },
    { label: "LinkedIn",  icon: "link", href: "https://www.linkedin.com/in/praburamanababu" },
    { label: "Mail",      href: "mailto:ramanababu.p@northeastern.edu" },
    { label: "Games",     items: [{ label: "Brick", game: "brick" }] },
    { label: "Settings",  settings: true },
  ],

  // Desktop-only icons (the iPod ignores these).
  extras: [
    { label: "iPod",  ipod: true },
    { label: "Trash", trash: true },
  ],
};
