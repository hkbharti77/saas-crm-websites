import React from 'react';
import { trackTelegramClick } from '../utils/analytics';
import { CANONICAL_TELEGRAM_BOT_TAG, buildTelegramUrl } from '../config/entityIdentityConfig';
import TelegramIcon from './icons/TelegramIcon';
import './TelegramBotWidget.css';

const TELEGRAM_DIRECT_URL = buildTelegramUrl();

export default function TelegramBotWidget() {
  return (
    <div className="gv-tg-root">
      <a
        id="btn-floating-telegram-bot"
        href={TELEGRAM_DIRECT_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="gv-tg-launcher"
        aria-label={`Chat with Gyan VaniAi Telegram Bot (${CANONICAL_TELEGRAM_BOT_TAG})`}
        onClick={() => trackTelegramClick('floating_telegram_icon')}
      >
        <TelegramIcon size={25} color="#ffffff" />
        <span className="gv-tg-status-dot" aria-hidden="true" />
      </a>
      <span className="gv-tg-tooltip" aria-hidden="true">Chat on Telegram ({CANONICAL_TELEGRAM_BOT_TAG})</span>
    </div>
  );
}
