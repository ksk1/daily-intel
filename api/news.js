import Parser from 'rss-parser';

const parser = new Parser({
  headers: {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    'Accept': 'application/rss+xml, application/xml, text/xml;q=0.9, */*;q=0.8'
  }
});

export default async function handler(req, res) {
  try {
    const apiKey = process.env.GROQ_API_KEY;
    if (!apiKey) {
      return res.status(500).json({ error: 'GROQ_API_KEY not configured' });
    }

    const feeds = [
      { category: 'India & Politics', url: 'https://news.google.com/rss/search?q=India+BJP+Congress+Parliament&hl=en-IN&gl=IN&ceid=IN:en' },
      { category: 'Tamil Nadu & Thiruvarur', url: 'https://news.google.com/rss/search?q=Tamil+Nadu+OR+Thiruvarur&hl=ta&gl=IN&ceid=IN:ta' },
      { category: 'Defence & Geopolitics', url: 'https://news.google.com/rss/search?q=India+defence+OR+geopolitics+OR+visa+policy&hl=en-IN&gl=IN&ceid=IN:en' },
      { category: 'Tech & Cybersecurity', url: 'https://news.google.com/rss/search?q=India+technology+OR+global+cyberattack+hacking&hl=en-IN&gl=IN&ceid=IN:en' },
      { category: 'Hong Kong & Gold', url: 'https://news.google.com/rss/search?q=Hong+Kong+news+OR+gold+price+today&hl=en-HK&gl=HK&ceid=HK:en' },
    ];

    const linkMap = {};
    let linkCounter = 1;
    let rawNews = '';

    for (const feed of feeds) {
      try {
        const parsed = await parser.parseURL(feed.url);
        const topItems = parsed.items.slice(0, 3).map(item => {
          const id = `L${linkCounter++}`;
          linkMap[id] = item.link || '';
          const snippet = item.contentSnippet ? ` | ${item.contentSnippet.slice(0, 90)}` : '';
          return `- [${id}] ${item.title}${snippet}`;
        }).join('\n');
        rawNews += `\n### ${feed.category}\n${topItems}\n`;
      } catch (e) {
        console.error(`Failed feed ${feed.category}:`, e.message);
      }
    }

    if (!rawNews.trim()) {
      return res.status(429).json({ error: 'Google News தற்காலிகமாகத் தடுத்துள்ளது. சில நிமிடங்கள் கழித்து மீண்டும் முயற்சிக்கவும்.' });
    }

    const prompt = `கீழே உள்ள செய்திகளைப் படித்து, மொபைலில் படிக்க ஏற்றவாறு தமிழில் தெளிவாகத் தொகுத்துத் தா. ஒவ்வொரு செய்திக்கும்:
- தெளிவான தமிழ்த் தலைப்பு (title)
- 2 வரிகளில் முழுமையான செய்திச் சுருக்கம் (summary)
- ஏன் இது முக்கியம் என்பதை ஒரு வரியில் (impact)
- செய்தியின் ஐடி (id) - எ.கா. L1, L2

JSON வடிவில் மட்டும் பதில் கொடு:
{
  "sections": [
    {
      "category": "பிரிவின் பெயர் (தமிழில்)",
      "items": [
        { "id": "L1", "title": "தலைப்பு", "summary": "2 வரி சுருக்கம்", "impact": "முக்கியத்துவம்" }
      ]
    }
  ]
}

செய்திகள்:
${rawNews}`;

    const aiRes = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'openai/gpt-oss-120b',
        messages: [{ role: 'user', content: prompt }],
        response_format: { type: 'json_object' },
      }),
    });

    const aiData = await aiRes.json();
    if (!aiRes.ok) {
      return res.status(500).json({ error: aiData.error?.message || 'Groq API error' });
    }

    const parsedContent = JSON.parse(aiData.choices[0].message.content);
    const sections = (parsedContent.sections || []).map(sec => ({
      ...sec,
      items: (sec.items || []).map(item => ({
        ...item,
        link: linkMap[item.id] || ''
      }))
    }));

    res.setHeader('Cache-Control', 's-maxage=600, stale-while-revalidate');
    
    return res.status(200).json({
      updatedAt: new Date().toISOString(),
      sections,
    });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
}
