const usedSessions = new Set();

exports.handler = async (event) => {
  const headers = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type",
    "Content-Type": "application/json"
  };

  if (event.httpMethod === "OPTIONS") {
    return { statusCode: 200, headers, body: "" };
  }

  if (event.httpMethod !== "POST") {
    return { statusCode: 405, headers, body: JSON.stringify({ ok: false, message: "Method not allowed" }) };
  }

  try {
    const { uid, sess, turns = 1 } = JSON.parse(event.body || "{}");
    const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
    const CLAIM_SECRET = process.env.CLAIM_SECRET || "brommen_secret_2026";

    if (!BOT_TOKEN) {
      return { statusCode: 500, headers, body: JSON.stringify({ ok: false, message: "Thiếu TELEGRAM_BOT_TOKEN trên Netlify" }) };
    }

    if (!uid || !sess || !String(sess).startsWith("sess_")) {
      return { statusCode: 400, headers, body: JSON.stringify({ ok: false, message: "Thiếu hoặc sai mã phiên vượt link!" }) };
    }

    if (usedSessions.has(sess)) {
      return { statusCode: 400, headers, body: JSON.stringify({ ok: false, message: "Mã vượt link này đã được sử dụng!" }) };
    }

    usedSessions.add(sess);

    // Gửi lệnh/thông báo cộng lượt cho Bot Telegram (Bot sẽ đọc tin nhắn hoặc webhook)
    // Cách đơn giản nhất: gửi tin nhắn tới user thông báo mã nhận lượt để bấm vào bot,
    // hoặc gửi tới kênh/nhóm log của bot nếu bot lắng nghe log.
    const text = `🎉 <b>VƯỢT LINK THÀNH CÔNG!</b>\n\n` +
                 `👤 ID: <code>${uid}</code>\n` +
                 `🎟️ Mã nhận lượt: <code>CLAIM:${uid}:${turns}:${sess}</code>\n` +
                 `👉 Hãy gửi mã <code>CLAIM:${uid}:${turns}:${sess}</code> (hoặc bấm /nhankey) vào bot để cộng <b>+${turns} lượt bốc túi mù</b>!`;

    const tgRes = await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: uid,
        text,
        parse_mode: "HTML"
      })
    });

    const tgData = await tgRes.json();
    if (!tgData.ok) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({
          ok: false,
          message: "Chưa gửi được tin nhắn tới Telegram. Hãy bấm /start bot trước nhé!"
        })
      };
    }

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        ok: true,
        message: `Đã gửi mã nhận +${turns} lượt về Telegram của bạn!`
      })
    };
  } catch (err) {
    return { statusCode: 500, headers, body: JSON.stringify({ ok: false, message: "Lỗi máy chủ: " + err.message }) };
  }
};
