
// api/tweets.js - Vercel serverless function to fetch last N tweets using X API v2.
// Requires env var X_BEARER_TOKEN.
export default async function handler(req, res) {
  try {
    const token = process.env.X_BEARER_TOKEN;
    if (!token) return res.status(500).json({ error: "Missing X_BEARER_TOKEN env var" });
    const username = (req.query.u || "DigitalPalm").replace("@", "");
    const limit = Math.min(parseInt(req.query.limit || "10", 10), 100);

    // Resolve user ID
    const uResp = await fetch(`https://api.x.com/2/users/by/username/${encodeURIComponent(username)}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const uJson = await uResp.json();
    if (!uResp.ok) return res.status(uResp.status).json(uJson);
    const userId = uJson?.data?.id;
    if (!userId) return res.status(404).json({ error: "User not found" });

    // Fetch tweets
    const params = new URLSearchParams({
      "max_results": String(limit),
      "tweet.fields": "created_at,public_metrics,entities,attachments",
      "expansions": "attachments.media_keys,author_id",
      "media.fields": "preview_image_url,url,height,width,type",
      "user.fields": "name,username,profile_image_url,verified"
    });
    const tResp = await fetch(`https://api.x.com/2/users/${userId}/tweets?${params.toString()}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const tTxt = await tResp.text();
    if (!tResp.ok) return res.status(tResp.status).send(tTxt);

    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Content-Type", "application/json");
    return res.status(200).send(tTxt);
  } catch (e) {
    return res.status(500).json({ error: "Server error", detail: String(e) });
  }
}
