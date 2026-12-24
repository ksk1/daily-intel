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

    let rawNews = '';
    for (const feed of feeds) {
      try {
        const parsed = await parser.parseURL(feed.url);
        const topItems = parsed.items.slice(0, 4).map(item => `- ${item.title}`).join('\n');
        rawNews += `\n### ${feed.category}\n${topItems}\n`;
      } catch (e) {
        console.error(`Failed feed ${feed.category}:`, e.message);
      }
    }

    if (!rawNews.trim()) {
      return res.status(429).json({ error: 'Google News தற்காலிகமாகத் தடுத்துள்ளது. சில நிமிடங்கள் கழித்து மீண்டும் முயற்சிக்கவும்.' });
    }

    const prompt = `கீழே உள்ள கடந்த 24 மணி நேரச் செய்தித் தலைப்புகளைப் படித்து, தமிழில் மிகவும் எளிமையான, குறுகிய புல்லட் பாயிண்ட்களில் தொகுத்துத் தா. 
கண்டிப்பாக இந்த JSON வடிவில் மட்டுமே பதில் கொடு:
{
  "sections": [
    { "category": "தலைப்பு (தமிழில்)", "points": ["சுருக்கமான பாயிண்ட் 1", "சுருக்கமான பாயிண்ட் 2"] }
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
        model: 'llama-3.1-8b-instant',
        messages: [{ role: 'user', content: prompt }],
        response_format: { type: 'json_object' },
      }),
    });

    const aiData = await aiRes.json();
    if (!aiRes.ok) {
      return res.status(500).json({ error: aiData.error?.message || 'Groq API error' });
    }

    const parsedContent = JSON.parse(aiData.choices[0].message.content);
    
    // 10 நிமிடத்திற்குச் செய்திகளைச் சேமித்து வைக்க (அடிக்கடி 429 வராமல் இருக்க)
    res.setHeader('Cache-Control', 's-maxage=600, stale-while-revalidate');
    
    return res.status(200).json({
      updatedAt: new Date().toISOString(),
      sections: parsedContent.sections || [],
    });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
}
