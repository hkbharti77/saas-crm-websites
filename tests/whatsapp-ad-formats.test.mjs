import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  WHATSAPP_AD_FORMATS,
  WHATSAPP_AD_FORMAT_CATEGORIES,
  filterWhatsAppAdFormats,
  getWhatsAppAdFormatById,
  getAdjacentTemplateId,
  simulateTemplateAction,
  resolveHomeSectionsOrder,
} from '../src/data/whatsappAdFormatsData.js';

const PUBLIC_DIR = path.join(process.cwd(), 'public');

test('WHATSAPP_AD_FORMATS defines 12 unique templates with balanced India INR and Global USD markets', () => {
  assert.equal(WHATSAPP_AD_FORMATS.length, 12, 'Should contain 12 bespoke WhatsApp Ad Format templates');

  const ids = new Set(WHATSAPP_AD_FORMATS.map((item) => item.id));
  assert.equal(ids.size, 12, 'Every template must have a unique id');

  const inrCount = WHATSAPP_AD_FORMATS.filter((item) => item.currency === 'INR').length;
  const usdCount = WHATSAPP_AD_FORMATS.filter((item) => item.currency === 'USD').length;
  assert.ok(inrCount >= 5, `Expected balanced INR templates, got ${inrCount}`);
  assert.ok(usdCount >= 5, `Expected balanced USD templates, got ${usdCount}`);

  for (const item of WHATSAPP_AD_FORMATS) {
    assert.ok(item.title && item.industry && item.businessName, `Missing core fields on ${item.id}`);
    assert.ok(Array.isArray(item.actions) && item.actions.length >= 2, `Expected >=2 interactive actions on ${item.id}`);
    assert.ok(item.conversionOutcome.length > 20, `Expected meaningful conversion outcome on ${item.id}`);
  }
});

test('Every template uses its own unique newly generated asset under /assets/whatsapp-formats/ (zero reused site images)', () => {
  const seenAssets = new Set();
  for (const item of WHATSAPP_AD_FORMATS) {
    assert.ok(
      item.mediaSrc.startsWith('/assets/whatsapp-formats/'),
      `Template ${item.id} must use a dedicated generated asset under /assets/whatsapp-formats/, got ${item.mediaSrc}`
    );
    assert.equal(seenAssets.has(item.mediaSrc), false, `Duplicate media asset reused: ${item.mediaSrc}`);
    seenAssets.add(item.mediaSrc);

    const fullPath = path.join(PUBLIC_DIR, item.mediaSrc.replace(/^\//, ''));
    assert.ok(fs.existsSync(fullPath), `Missing generated asset for ${item.id}: ${fullPath}`);
    const stats = fs.statSync(fullPath);
    assert.ok(stats.size > 10000, `Asset appears empty or corrupt: ${fullPath}`);
  }
});

test('Category filtering partitions all 12 templates cleanly with 3 per category', () => {
  assert.equal(filterWhatsAppAdFormats('all').length, 12);
  const nonAllCategories = WHATSAPP_AD_FORMAT_CATEGORIES.filter((c) => c.id !== 'all');
  let sum = 0;
  for (const cat of nonAllCategories) {
    const filtered = filterWhatsAppAdFormats(cat.id);
    assert.equal(filtered.length, 3, `Category ${cat.id} should have 3 templates`);
    sum += filtered.length;
  }
  assert.equal(sum, 12, 'Category subsets should partition all 12 templates cleanly');
});

test('Template lookup, circular adjacent navigation, and CTA simulation work deterministically', () => {
  const first = WHATSAPP_AD_FORMATS[0];
  const last = WHATSAPP_AD_FORMATS[WHATSAPP_AD_FORMATS.length - 1];

  assert.equal(getWhatsAppAdFormatById(first.id)?.title, first.title);
  assert.equal(getWhatsAppAdFormatById('non-existent'), null);

  assert.equal(getAdjacentTemplateId(last.id, 1), first.id, 'Next from last wraps to first');
  assert.equal(getAdjacentTemplateId(first.id, -1), last.id, 'Prev from first wraps to last');

  const sim = simulateTemplateAction(first, 0);
  assert.ok(sim, 'Simulation should return an event payload');
  assert.equal(sim.customerTap, first.actions[0].label);
  assert.equal(sim.botReply, first.actions[0].simulatedReply);
  assert.equal(sim.crmSyncNote, first.actions[0].crmSyncNote);
});

test('resolveHomeSectionsOrder injects whatsappFormats immediately after omnichannel', () => {
  const defaultOrder = resolveHomeSectionsOrder(null);
  assert.equal(defaultOrder.indexOf('whatsappFormats'), defaultOrder.indexOf('omnichannel') + 1);

  const legacyCmsOrder = ['hero', 'trust', 'features', 'omnichannel', 'security', 'faq'];
  const resolved = resolveHomeSectionsOrder(legacyCmsOrder);
  assert.equal(resolved.indexOf('whatsappFormats'), resolved.indexOf('omnichannel') + 1);
  assert.equal(resolved.filter((k) => k === 'whatsappFormats').length, 1);

  const alreadyIncluded = ['hero', 'omnichannel', 'whatsappFormats', 'security'];
  assert.deepEqual(resolveHomeSectionsOrder(alreadyIncluded), alreadyIncluded);
});
