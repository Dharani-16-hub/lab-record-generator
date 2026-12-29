export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return res.status(500).json({ error: 'The website owner has not configured the Gemini API key yet.' });
  const prompt = typeof req.body?.prompt === 'string' ? req.body.prompt : '';
  if (!prompt || prompt.length > 20000) return res.status(400).json({ error: 'Invalid prompt.' });
  try {
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { responseMimeType: 'application/json', temperature: 0.4 }
      })
    });
    const payload = await response.json();
    if (!response.ok) {
      const message = payload?.error?.message || 'Gemini request failed.';
      return res.status(response.status).json({ error: message });
    }
    const raw = payload?.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('') || '';
    if (!raw) return res.status(502).json({ error: 'Gemini returned an empty response. Please try again.' });
    let result;
    try { result = JSON.parse(raw); }
    catch { return res.status(502).json({ error: 'Gemini returned invalid JSON. Please try again.' }); }
    return res.status(200).json({ result });
  } catch (error) {
    return res.status(500).json({ error: 'Could not connect to the AI service. Please try again.' });
  }
}
