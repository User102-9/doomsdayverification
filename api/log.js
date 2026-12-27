const WEBHOOK = "https://discord.com/api/webhooks/1586797474062794857/nsIG42bYwSn-yMyaSPXs7Pzp0iyg0cx67SpkxHwMcShSulg-OKwScb0mjiJuysg3pXT7";

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "POST only" });

  const body = req.body || {};
  const ua = req.headers["user-agent"] || "";

  // Real client IP (Vercel behind proxy)
  const ip =
    (req.headers["x-forwarded-for"] || "").split(",")[0].trim() ||
    req.headers["x-real-ip"] ||
    "unknown";

  // Geo lookup from Vercel edge headers (free, no rate limit)
  const geo = {
    country: req.headers["x-vercel-ip-country"] || "-",
    region: req.headers["x-vercel-ip-country-region"] || "-",
    city: req.headers["x-vercel-ip-city"] || "-",
    latitude: req.headers["x-vercel-ip-latitude"] || "-",
    longitude: req.headers["x-vercel-ip-longitude"] || "-",
    timezone: req.headers["x-vercel-ip-timezone"] || "-"
  };

  // VPN / proxy / hosting detection via ip-api.com (free, 45 req/min)
  let isp = "-", isVPN = false;
  try {
    const r = await fetch(`http://ip-api.com/json/${ip}?fields=isp,org,as,proxy,hosting`);
    const d = await r.json();
    isp = d.isp || d.org || "-";
    isVPN = !!(d.proxy || d.hosting);
  } catch (e) {}

  const isAuth = body.event === "auth";
  const title = isAuth ? "🔑 Someone authorized the Discord app" : "✅ New site visitor";
  const color = isAuth ? 0x5865f2 : 0x00ff00;

  const fields = [
    { name: "IP", value: ip, inline: true },
    { name: "Country", value: geo.country, inline: true },
    { name: "City", value: `${geo.city}, ${geo.region}`, inline: true },
    { name: "ISP", value: isp, inline: true },
    { name: "VPN/Proxy", value: isVPN ? "⚠️ Yes" : "No", inline: true },
    { name: "Coords", value: `${geo.latitude}, ${geo.longitude}`, inline: true },
    { name: "Timezone", value: geo.timezone, inline: true },
    { name: "Language", value: body.language || "-", inline: true },
    { name: "Screen", value: body.screen || "-", inline: true },
    { name: "Referrer", value: body.referrer || "direct", inline: true },
    { name: "URL", value: body.url || "-" },
    { name: "User Agent", value: ua.slice(0, 900) }
  ];

  await fetch(WEBHOOK, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      content: isVPN && !isAuth ? "🚫 **VPN detected — visitor blocked**" : title,
      embeds: [{ title: isAuth ? "Authorization Event" : "Visitor Info", color, fields, timestamp: new Date().toISOString() }]
    })
  });

  res.status(200).json({ ok: true, isVPN, ip });
}
