const express = require('express');
const fetch = require('node-fetch');
const cors = require('cors');
const app = express();

app.use(cors());

async function fetchFuPa(path) {
  const r = await fetch(`https://www.fupa.net/api/v1/${path}`, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 16_0 like Mac OS X)',
      'Accept': 'application/json',
      'Referer': 'https://www.fupa.net/'
    }
  });
  if (!r.ok) throw new Error(`FuPa ${r.status}`);
  return r.json();
}

app.get('/arminia', async (req, res) => {
  const TEAM_ID = 134;
  const now = new Date();
  const baseSaison = now.getMonth() < 6 ? now.getFullYear() - 1 : now.getFullYear();
  let spiele = [];
  outer:
  for (const saison of [baseSaison, baseSaison - 1]) {
    for (const liga of ['bl2', 'bl1', 'bl3']) {
      try {
        const r = await fetch(`https://api.openligadb.de/getmatchdata/${liga}/${saison}`);
        const alle = await r.json();
        if (!Array.isArray(alle)) continue;
        spiele = alle.filter(s =>
          s.team1?.teamId === TEAM_ID || s.team2?.teamId === TEAM_ID
        );
        if (spiele.length > 0) break outer;
      } catch(_) {}
    }
  }
  res.json(spiele);
});

async function vereinRoute(res, slug) {
  try {
    const data = await fetchFuPa(`club/${slug}/matches?status=all&limit=10`);
    res.json(data);
  } catch(e) {
    res.status(500).json({ error: e.message });
  }
}

app.get('/fupa/sv-roedinghausen', (req, res) => vereinRoute(res, 'sv-roedinghausen'));
app.get('/fupa/sc-herford',        (req, res) => vereinRoute(res, 'sc-herford'));
app.get('/fupa/fc-rw-kirchlengern',(req, res) => vereinRoute(res, 'fc-rw-kirchlengern'));
app.get('/fupa/sc-hiddenhausen',   (req, res) => vereinRoute(res, 'sc-hiddenhausen'));

app.get('/bezirksliga', async (req, res) => {
  try {
    const [standing, matches] = await Promise.all([
      fetchFuPa('league/bezirksliga-westfalen-staffel-1/standing'),
      fetchFuPa('league/bezirksliga-westfalen-staffel-1/matches?status=all&limit=20')
    ]);
    res.json({ standing, matches });
  } catch(e) {
    res.status(500).json({ error: e.message });
  }
});

app.get('/spenge', async (req, res) => {
  try {
    const r = await fetch(
      'https://www.handball4all.de/handball/newsundberichte/spielplan.php?id=3701&format=json',
      { headers: { 'User-Agent': 'Mozilla/5.0' } }
    );
    const data = await r.json();
    res.json(data);
  } catch(e) {
    res.status(500).json({ error: e.message });
  }
});

app.get('/', (req, res) => {
  res.json({ status: 'ok', message: 'Sport API läuft!' });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`✅ Server läuft auf Port ${PORT}`));