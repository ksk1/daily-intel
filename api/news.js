import { GoogleGenAI } from '@google/genai';
import Parser from 'rss-parser';

const parser = new Parser();

export default async function handler(req, res) {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(500).json({ error: 'GEMINI_API_KEY not configured' });
    }

    // Google News RSS URLs (உங்கள் விருப்பத் தலைப்புகள்)
    const feeds = [
      { category: 'India & Politics', url: 'https://news.google.com/rss/search?q=India+BJP+Congress+Parliament&hl=en-IN&gl=IN&ceid=IN:en' },
      { category: 'Tamil Nadu & Thiruvarur', url: 'https://news.google.com/rss/search?q=Tamil+Nadu+OR+Thiruvarur&hl=ta&gl=IN&ceid=IN:ta' },
      { category: 'Defence & Geopolitics', url: 'https://news.google.com/rss/search?q=India+defence+OR+geopolitics+OR+visa+policy&hl=en-IN&gl=IN&ceid=IN:en' },
      { category: 'Tech & Cybersecurity', url: 'https://news.google.com/rss/search?q=India+technology+OR+global+cyberattack+hacking&hl=en-IN&gl=IN&ceid=IN:en' },
      { category: 'Hong Kong & Gold', url: 'https://news.google.com/rss/search?q=Hong+Kong+news+OR+gold+price+today&hl=en-HK&gl=HK&ceid=HK:en' },
    ];

    let rawNews = '';
    for (const feed of feeds) {
      const parsed = await parser.parseURL(feed.url);
      const topItems = parsed.items.slice(0, 4).map(item => `- ${item.title}`).join('\n');
      rawNews += `\n### ${feed.category}\n${topItems}\n`;
    }

    const ai = new GoogleGenAI({ apiKey });
    const prompt = `
கீழே உள்ள கடந்த 24 மணி நேரச் செய்தித் தலைப்புகளைப் படித்து, தமிழில் மிகவும் எளிமையான, குறுகிய புல்லட் பாயிண்ட்களில் தொகுத்துத் தா. 
JSON வடிவில் மட்டும் பதில் கொடு:
[
  { "category": "தலைப்பு (தமிழில்)", "points": ["சுருக்கமான பாயிண்ட் 1", "சுருக்கமான பாயிண்ட் 2"] }
]

செய்திகள்:
${rawNews}
`;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: { responseMimeType: 'application/json' },
    });

    const data = JSON.parse(response.text);
    return res.status(200).json({ updatedAt: new Date().toISOString(), sections: data });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
}
