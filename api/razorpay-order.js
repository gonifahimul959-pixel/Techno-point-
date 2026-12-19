export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  const { amountInr, customer, fulfillmentMode, items } = req.body || {};
  const amount = Math.round(Number(amountInr) || 0);
  if (amount <= 0) return res.status(400).json({ error: "Invalid amount" });

  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keyId || !keySecret) {
    return res.status(500).json({ error: "Razorpay keys are missing in Vercel Environment Variables." });
  }

  const auth = Buffer.from(`${keyId}:${keySecret}`).toString("base64");

  const rzpRes = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: {
      Authorization: `Basic ${auth}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      amount: amount * 100,
      currency: "INR",
      receipt: `tp_ghy_${Date.now()}`,
      notes: {
        customerName: customer?.name || "",
        customerPhone: customer?.phone || "",
        fulfillmentMode: fulfillmentMode || "Home Delivery",
        itemCount: String((items || []).length)
      }
    })
  });

  const data = await rzpRes.json();
  if (!rzpRes.ok) return res.status(502).json({ error: data.error?.description || "Order creation failed" });

  return res.status(200).json({
    orderId: data.id,
    amount: data.amount,
    currency: data.currency,
    keyId
  });
}
