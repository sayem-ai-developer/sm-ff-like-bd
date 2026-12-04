import { SiteSettings } from '../types';

async function sendToTelegramChat(
  botToken: string,
  chatId: string,
  htmlText: string
): Promise<{ ok: boolean; description?: string }> {
  const endpoint = `https://api.telegram.org/bot${botToken}/sendMessage`;

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      chat_id: chatId,
      text: htmlText,
      parse_mode: 'HTML',
      disable_web_page_preview: true,
    }),
  });

  if (res.ok) {
    return { ok: true };
  }

  const errJson = await res.json().catch(() => ({}));
  return { ok: false, description: errJson?.description || `HTTP ${res.status}` };
}

export async function sendTelegramOrderNotification(settings: SiteSettings): Promise<void> {
  if (!settings.telegramBotEnabled) return;
  const token = (settings.telegramBotToken || '').trim();
  const chatIds = (settings.telegramAdminIds || []).map((id) => id.trim()).filter(Boolean);
  if (!token || chatIds.length === 0) return;

  const html = `<blockquote>🔔 <b>𝗡𝗘𝗪 𝗢𝗥𝗗𝗘𝗥</b></blockquote>`;

  await Promise.allSettled(chatIds.map((chatId) => sendToTelegramChat(token, chatId, html)));
}

export async function sendTelegramDepositNotification(settings: SiteSettings): Promise<void> {
  if (!settings.telegramBotEnabled) return;
  const token = (settings.telegramBotToken || '').trim();
  const chatIds = (settings.telegramAdminIds || []).map((id) => id.trim()).filter(Boolean);
  if (!token || chatIds.length === 0) return;

  const html = `<blockquote>💳 <b>𝗡𝗘𝗪 𝗗𝗘𝗣𝗢𝗦𝗜𝗧</b></blockquote>`;

  await Promise.allSettled(chatIds.map((chatId) => sendToTelegramChat(token, chatId, html)));
}

export async function sendTelegramTestMessage(
  botToken: string,
  chatIds: string[]
): Promise<{ sent: number; failed: number; lastError?: string }> {
  const token = botToken.trim();
  const ids = chatIds.map((id) => id.trim()).filter(Boolean);
  if (!token) {
    throw new Error('Please enter a Telegram Bot Token first.');
  }
  if (ids.length === 0) {
    throw new Error('Please add at least one Telegram Admin Chat ID.');
  }

  const html = `<blockquote>✅ <b>𝗧𝗘𝗟𝗘𝗚𝗥𝗔𝗠 𝗔𝗟𝗘𝗥𝗧 𝗖𝗢𝗡𝗡𝗘𝗖𝗧𝗘𝗗</b></blockquote>`;

  let sent = 0;
  let failed = 0;
  let lastError: string | undefined;

  for (const chatId of ids) {
    try {
      const result = await sendToTelegramChat(token, chatId, html);
      if (result.ok) {
        sent += 1;
      } else {
        failed += 1;
        lastError = result.description;
      }
    } catch (err) {
      failed += 1;
      lastError = err instanceof Error ? err.message : 'Network error';
    }
  }

  return { sent, failed, lastError };
}
