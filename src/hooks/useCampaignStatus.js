import { useState, useEffect, useCallback } from 'react';
import {
  CAMPAIGN_API_URL,
  CAMPAIGN_STORAGE_KEYS,
  FALLBACK_NEW_YEAR_2027_CAMPAIGN,
  getISTYear,
  resolveActiveFlags,
} from '../config/CampaignConfig';

let sharedCampaignState = {
  loaded: false,
  campaign: null,
  istYear: getISTYear(),
  fetchedAt: 0,
};

let inFlightFetch = null;
const listeners = new Set();

function notifyListeners() {
  for (const fn of listeners) {
    fn(sharedCampaignState);
  }
}

async function fetchActiveCampaign(force = false) {
  const now = Date.now();
  if (!force && sharedCampaignState.loaded && now - sharedCampaignState.fetchedAt < 60000) {
    return sharedCampaignState;
  }
  if (!force && inFlightFetch) {
    return inFlightFetch;
  }

  inFlightFetch = (async () => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    try {
      const sep = CAMPAIGN_API_URL.includes('?') ? '&' : '?';
      const res = await fetch(`${CAMPAIGN_API_URL}${sep}_t=${Date.now()}`, {
        method: 'GET',
        headers: { Accept: 'application/json' },
        signal: controller.signal,
      });

      if (res.ok) {
        const data = await res.json();
        sharedCampaignState = {
          loaded: true,
          // Strictly honor backend response (null means paused/expired/deleted in CMS)
          campaign: data?.campaign || null,
          istYear: data?.istYear || getISTYear(),
          fetchedAt: Date.now(),
        };
        notifyListeners();
        return sharedCampaignState;
      }
      throw new Error(`HTTP ${res.status}`);
    } catch {
      // Only fall back to scheduled local defaults if backend cannot be reached
      if (!sharedCampaignState.loaded) {
        sharedCampaignState = {
          loaded: true,
          campaign: FALLBACK_NEW_YEAR_2027_CAMPAIGN,
          istYear: getISTYear(),
          fetchedAt: Date.now(),
        };
        notifyListeners();
      }
      return sharedCampaignState;
    } finally {
      clearTimeout(timer);
      inFlightFetch = null;
    }
  })();

  return inFlightFetch;
}

// Live sync with CMS Admin Portal tabs via BroadcastChannel
if (typeof window !== 'undefined' && window.BroadcastChannel) {
  try {
    const channel = new BroadcastChannel('gyanvani_cms_channel');
    channel.onmessage = (event) => {
      if (event.data?.type === 'CAMPAIGN_UPDATED') {
        fetchActiveCampaign(true);
      }
    };
  } catch {
    /* ignore */
  }
}

function readStorage(store, key) {
  try {
    if (typeof window === 'undefined') return null;
    const s = store === 'session' ? window.sessionStorage : window.localStorage;
    return s ? s.getItem(key) : null;
  } catch {
    return null;
  }
}

function writeStorage(store, key, val) {
  try {
    if (typeof window === 'undefined') return;
    const s = store === 'session' ? window.sessionStorage : window.localStorage;
    if (s) s.setItem(key, val);
  } catch {
    /* ignore */
  }
}

function isPageReloadNavigation() {
  try {
    if (typeof window === 'undefined' || !window.performance) return false;
    const entries = window.performance.getEntriesByType?.('navigation');
    if (entries && entries.length > 0) {
      return entries[0].type === 'reload';
    }
    return window.performance.navigation?.type === 1;
  } catch {
    return false;
  }
}

function isBarSuppressedByRule(campaign, campaignKey) {
  if (!campaign) return false;
  const bar = campaign.announcement || {};
  const showOnRefresh = Boolean(bar.showAgainOnRefresh);
  const showOnReopen = Boolean(bar.showAgainOnReopen);
  const key = `${CAMPAIGN_STORAGE_KEYS.dismissedBarPrefix}${campaignKey}`;

  if (showOnRefresh && showOnReopen) return false;
  if (!showOnRefresh && showOnReopen) {
    return readStorage('session', key) === '1';
  }
  if (showOnRefresh && !showOnReopen) {
    if (isPageReloadNavigation()) return false;
    return readStorage('local', key) === '1';
  }
  return readStorage('local', key) === '1';
}

function isPopupSuppressedByRule(campaign, campaignKey) {
  if (!campaign) return false;
  const popup = campaign.popup || {};
  const showOnRefresh = Boolean(popup.showOnRefresh);
  const showOnReopen = Boolean(popup.showOnReopen);
  const key = `${CAMPAIGN_STORAGE_KEYS.popupLastShownPrefix}${campaignKey}`;
  const freqMs = (popup.frequencyHours || 24) * 60 * 60 * 1000;

  if (showOnRefresh && showOnReopen) return false;
  if (!showOnRefresh && showOnReopen) {
    return readStorage('session', key) === '1';
  }
  if (showOnRefresh && !showOnReopen) {
    if (isPageReloadNavigation()) return false;
    const raw = readStorage('local', key);
    if (!raw) return false;
    const ts = Number(raw);
    return Number.isFinite(ts) && Date.now() - ts < freqMs;
  }
  const raw = readStorage('local', key);
  if (!raw) return false;
  const ts = Number(raw);
  return Number.isFinite(ts) && Date.now() - ts < freqMs;
}

export function useCampaignStatus() {
  const [state, setState] = useState(sharedCampaignState);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [barDismissed, setBarDismissed] = useState(false);
  const [popupDismissed, setPopupDismissed] = useState(false);
  const [popupShownThisView, setPopupShownThisView] = useState(false);

  // Subscribe to shared store & fetch once
  useEffect(() => {
    const handler = (next) => setState(next);
    listeners.add(handler);
    fetchActiveCampaign(false);
    return () => {
      listeners.delete(handler);
    };
  }, []);

  // Re-evaluate IST start/end window & copyright year every 60s for exact auto-expiry
  useEffect(() => {
    const interval = setInterval(() => {
      setNowMs(Date.now());
    }, 60 * 1000);
    return () => clearInterval(interval);
  }, []);

  const campaign = state.campaign;
  const campaignKey = campaign?.slug || campaign?.id || 'default';

  // Sync dismissal and popup cooldown state using CMS-defined refresh/reopen controls
  useEffect(() => {
    if (!campaign) {
      setBarDismissed(false);
      setPopupDismissed(false);
      setPopupShownThisView(false);
      return;
    }

    setBarDismissed(isBarSuppressedByRule(campaign, campaignKey));
    setPopupDismissed(isPopupSuppressedByRule(campaign, campaignKey));
  }, [campaign, campaignKey, state.fetchedAt]);

  const dismissBar = useCallback(() => {
    const bar = campaign?.announcement || {};
    const key = `${CAMPAIGN_STORAGE_KEYS.dismissedBarPrefix}${campaignKey}`;
    if (bar.showAgainOnReopen && !bar.showAgainOnRefresh) {
      writeStorage('session', key, '1');
    } else if (!(bar.showAgainOnRefresh && bar.showAgainOnReopen)) {
      writeStorage('local', key, '1');
    }
    setBarDismissed(true);
  }, [campaign, campaignKey]);

  const markPopupShown = useCallback(() => {
    const popup = campaign?.popup || {};
    const key = `${CAMPAIGN_STORAGE_KEYS.popupLastShownPrefix}${campaignKey}`;
    if (popup.showOnReopen && !popup.showOnRefresh) {
      writeStorage('session', key, '1');
    } else if (!(popup.showOnRefresh && popup.showOnReopen)) {
      writeStorage('local', key, String(Date.now()));
    }
    setPopupShownThisView(true);
  }, [campaign, campaignKey]);

  const dismissPopup = useCallback(() => {
    const popup = campaign?.popup || {};
    const key = `${CAMPAIGN_STORAGE_KEYS.popupLastShownPrefix}${campaignKey}`;
    if (popup.showOnReopen && !popup.showOnRefresh) {
      writeStorage('session', key, '1');
    } else if (!(popup.showOnRefresh && popup.showOnReopen)) {
      writeStorage('local', key, String(Date.now()));
    }
    setPopupDismissed(true);
    setPopupShownThisView(true);
  }, [campaign, campaignKey]);

  const flags = resolveActiveFlags(campaign, nowMs);
  const computedISTYear = getISTYear(nowMs);
  const barSuppressedNow = barDismissed || isBarSuppressedByRule(campaign, campaignKey);
  const popupSuppressedNow =
    popupDismissed ||
    popupShownThisView ||
    isPopupSuppressedByRule(campaign, campaignKey);

  return {
    loading: !state.loaded,
    campaign,
    istYear: Math.max(computedISTYear, state.istYear || computedISTYear),
    isBarVisible: Boolean(flags.barActive && !barSuppressedNow && campaign?.announcement?.text),
    isPopupEligible: Boolean(flags.popupActive && !popupSuppressedNow && campaign?.popup?.headline),
    isHeroBadgeVisible: Boolean(flags.badgeActive && campaign?.heroBadge?.text),
    isDecorationVisible: Boolean(flags.decorationActive),
    dismissBar,
    markPopupShown,
    dismissPopup,
    refreshCampaign: () => fetchActiveCampaign(true),
  };
}
