const fs = require('fs');

async function testPexels(id) {
  try {
    const res = await fetch(`https://www.pexels.com/photo/${id}/`, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
      }
    });
    if (!res.ok) return { id, error: `HTTP ${res.status}` };
    const html = await res.text();
    const titleMatch = html.match(/<title>([^<]+)<\/title>/);
    const descMatch = html.match(/name="description" content="([^"]+)"/) || html.match(/property="og:description" content="([^"]+)"/);
    return {
      id,
      title: titleMatch ? titleMatch[1].trim() : '',
      desc: descMatch ? descMatch[1].trim() : ''
    };
  } catch (err) {
    return { id, error: err.message };
  }
}

async function run() {
  const ids = [
    // Kits
    7579805, 7579808, 7579816, 7579819, 7579824, 7579828,
    // Treatments
    6205509, 6205517, 6205524, 8460117, 5452219, 8460126, 7089012, 8460122, 6205500,
    5452203, 6205520, 7089018, 8460105, 5327585, 5327590, 7089010, 5452208, 5327588,
    7089015, 7579822, 5327592, 5452210, 7089020, 7579815, 7089025, 7579826, 8460130,
    5452212, 4021769, 4021773, 5452216, 7089030, 4021780, 4021782, 4021785, 7089035
  ];

  console.log('Checking Pexels image contents...');
  for (const id of ids) {
    const res = await testPexels(id);
    console.log(id, '-->', res.title || res.error);
    await new Promise(r => setTimeout(r, 200));
  }
}

run();
