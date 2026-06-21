// Run this in browser console to test your API key directly:
// Copy-paste the function below into DevTools Console (F12) and call testGemini()

window.testGemini = async function() {
  const key = process.env.REACT_APP_GEMINI_KEY;
  console.log('Key found:', key ? key.slice(0, 10) + '...' : 'NOT FOUND - .env not loaded');

  if (!key) {
    console.error('No key! Make sure .env has REACT_APP_GEMINI_KEY=AIzaSy... and you restarted npm start');
    return;
  }

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${key}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contents: [{ parts: [{ text: 'Say hello' }] }] }),
      }
    );
    const data = await res.json();
    if (!res.ok) {
      console.error('API Error:', data?.error?.message);
    } else {
      console.log('SUCCESS! Response:', data?.candidates?.[0]?.content?.parts?.[0]?.text);
    }
  } catch (e) {
    console.error('Network error:', e.message);
  }
};
