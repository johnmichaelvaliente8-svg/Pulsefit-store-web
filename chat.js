export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { message } = typeof req.body === "string" ? JSON.parse(req.body) : req.body;
  if (!message) {
    return res.status(400).json({ error: "Message is required" });
  }

  // Fallback intelligent rule-engine if GEMINI_API_KEY is not yet configured
  if (!process.env.GEMINI_API_KEY) {
    const lower = message.toLowerCase();
    let reply = "Welcome to PulseFit! Ask me about whey protein, creatine, lifting gear, or GCash orders.";
    if (lower.includes("protein") || lower.includes("whey")) {
      reply = "Our IsoWhey Power Protein delivers 25g of fast-absorbing whey isolate per scoop—ideal within 30 minutes post-workout.";
    } else if (lower.includes("gear") || lower.includes("dumbbell") || lower.includes("belt")) {
      reply = "For home gyms, our Pro-Grip Adjustable Dumbbells (5kg–24kg) save space, while our 10mm Lever Belt protects your lower back on heavy squats and deadlifts.";
    } else if (lower.includes("gcash") || lower.includes("pay")) {
      reply = "You can pay directly via GCash QR at checkout! Just scan the QR code, enter your 13-digit GCash Reference Number, and we will verify your order immediately.";
    }
    return res.status(200).json({ reply });
  }

  try {
    const geminiRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${process.env.GEMINI_API_KEY}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{
            parts: [{
              text: `You are PulseFit AI, a helpful fitness gear, athletic apparel, and sports nutrition advisor for PulseFit Store. Keep answers concise (under 70 words), practical, and friendly. Customer asks: ${message}`
            }]
          }]
        })
      }
    );
    const data = await geminiRes.json();
    const reply = data?.candidates?.[0]?.content?.parts?.[0]?.text || "How can I help with your fitness goals today?";
    return res.status(200).json({ reply });
  } catch (error) {
    return res.status(500).json({ reply: "AI Coach is temporarily offline. Please check our Products page or Contact us!" });
  }
}