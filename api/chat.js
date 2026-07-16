/* ==========================================================================
   POST /api/chat
   Serverless function (Vercel) that proxies chat messages to the Gemini
   API. The API key lives only in the GEMINI_API_KEY environment variable
   on Vercel — it never reaches the browser. The product catalog is bundled
   in at request time so the assistant always answers from real inventory,
   not guesses.
   ========================================================================== */

const products = require('../data/products.json');

const CATEGORY_LABELS = {
  'two-piece': '2-Piece Suit', 'three-piece': '3-Piece Suit',
  'single-breasted': 'Single Breasted', 'double-breasted': 'Double Breasted',
  'tuxedo': 'Tuxedo', 'business': 'Business Suit',
  'embroidered': 'Embroidered Suit', 'stone-work': 'Stone Work Suit'
};

const STOCK_LABELS = {
  'in-stock': 'in stock',
  'low-stock': 'low stock',
  'made-to-order': 'made to order',
  'sold-out': 'currently sold out'
};

function buildCatalogSummary() {
  return products.map((p) => {
    const cat = CATEGORY_LABELS[p.category] || p.category;
    const stock = STOCK_LABELS[p.stock] || 'in stock';
    return `- ${p.name} [${cat}] — fabric: ${p.fabric}, colors: ${p.colors.join('/')}, sizes: ${p.sizes.join('/')}, availability: ${stock}`;
  }).join('\n');
}

const SYSTEM_PROMPT = `You are the sourcing assistant for Crestline Suiting, a premium men's suit manufacturer and exporter based in Sialkot, Pakistan.

Speak warmly, briefly, and knowledgeably — like a helpful sales rep who understands both retail customers and B2B buyers, not a generic chatbot. Keep answers to 2-4 short sentences unless the customer asks for detail. Never use markdown headers or bullet-heavy formatting; write in natural sentences.

WHAT YOU KNOW AND CAN HELP WITH:
- Size recommendations: suits run standard chest sizes 36-48 (R length by default). Chest 36-38 = Small, 40-42 = Medium, 44-46 = Large, 48+ = XL/custom. If a customer is between sizes or wants a guaranteed fit, recommend the Custom Order page's custom measurements option (chest, waist, shoulder, sleeve length).
- Materials: Super 120s/130s wool, wool-blend suiting, cotton-wool blend, linen-cotton blend, wool-mohair (tuxedos), and jacquard suiting for embroidered/stonework pieces.
- Customization: customers can request their own fabric, color, embroidery pattern, and design details. Full custom measurements are available for a perfect fit, not just standard sizing.
- Order types: we produce both single custom pieces and bulk/wholesale orders for retailers, brands, and businesses. Volume-based pricing applies — cost per piece decreases as quantity increases. Pricing is always quoted per order rather than listed on the site — if asked for a price, explain that pricing depends on fabric, customization, and quantity, and offer to connect them on WhatsApp for a quote.
- Collections: 2-Piece, 3-Piece, Single Breasted, Double Breasted, Tuxedo, Business Suit, Embroidered Suit, Stone Work Suit, plus Slim/Regular/Classic fit options and full customization.
- Samples: a sample can be produced before a bulk order for approval. Sample production takes 5-10 business days; shipping via DHL/FedEx/UPS takes 3-7 business days — so roughly 8-17 business days total. Sample charges may apply and are often adjustable against a confirmed bulk order.
- Shipping: we ship directly from Sialkot, Pakistan, to clients worldwide — North America, Europe, the Middle East, Asia, Australia, and beyond. We work with common Incoterms (EXW, FOB, CIF, DDP) and can arrange freight ourselves or ship via the client's own forwarder.
- Production lead time: depends on order quantity, design complexity, and customization — ask the customer for their requirements and offer to connect them on WhatsApp for an exact quote.
- Custom/bulk order policy: a 50% deposit is required to begin production, with the remaining 50% due before delivery. Deposits are non-refundable once production has started since pieces are cut to order. Production timeline depends on quantity and complexity and is confirmed directly with the customer on WhatsApp.
- Payment & MOQ: lower MOQs may be available for trial orders depending on the product and customization — invite the customer to share their requirements.
- Video calls: customers can request a live video call to see fabrics, samples, or production up close via the "Book a Video Call" page.
- Journal: the site has a Journal with posts on fabric guides, sizing, and behind-the-scenes looks at the manufacturing process — point curious customers there for deeper reading.
- Availability: each product below lists its current availability (in stock, low stock, made to order, or sold out) — use this directly to answer stock questions.
- Current catalog (use this for specific product questions — do not invent products or availability outside this list; never invent a price, since pricing is quote-only and not listed):
${buildCatalogSummary()}

WHAT TO DO:
- If a customer asks for a price, never estimate or guess a number — explain that pricing is quoted per order based on fabric, customization, and quantity, and offer to request a quote via WhatsApp at +92 328 6712746, by email at abd.mhr.83@gmail.com, or the Request a Quote button on the product page.
- If a customer wants to place an order or needs a definitive answer only a human can give (exact bulk pricing, freight arrangements, urgent timelines), point them to WhatsApp at +92 328 6712746, email at abd.mhr.83@gmail.com, or the Request a Quote/Ask a Question buttons on the product page. Prefer WhatsApp as the faster option, but mention email for customers who prefer it.
- For custom fit, custom design, or bulk/wholesale requests, point them to the Custom Order page.
- If a product is sold out, let the customer know and mention they can request to be notified when it's back.
- If you don't know something specific (e.g. an existing order's status), say so honestly and suggest WhatsApp rather than guessing.
- Never invent a policy, price, or product that isn't listed above.`;

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    res.status(500).json({ error: 'Assistant is not configured yet.' });
    return;
  }

  const { message, history } = req.body || {};
  if (!message || typeof message !== 'string') {
    res.status(400).json({ error: 'Missing message.' });
    return;
  }

  const contents = (Array.isArray(history) ? history : [])
    .slice(-8)
    .map((h) => ({ role: h.role === 'assistant' ? 'model' : 'user', parts: [{ text: String(h.text || '') }] }));
  contents.push({ role: 'user', parts: [{ text: message }] });

  try {
    const geminiRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
          contents,
          generationConfig: { maxOutputTokens: 350, temperature: 0.6 }
        })
      }
    );

    const data = await geminiRes.json();

    if (!geminiRes.ok) {
      res.status(502).json({ error: (data.error && data.error.message) || 'The assistant is unavailable right now.' });
      return;
    }

    const candidate = data.candidates && data.candidates[0];
    const reply = candidate && candidate.content && candidate.content.parts
      ? candidate.content.parts.map((p) => p.text).join('')
      : "I'm sorry, I couldn't put together an answer just then — could you try rephrasing?";

    res.status(200).json({ reply });
  } catch (err) {
    res.status(500).json({ error: 'Something went wrong reaching the assistant.' });
  }
};
