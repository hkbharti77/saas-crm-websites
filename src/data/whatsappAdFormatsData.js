// Pure data registry and helper utilities for the Interactive 2027 WhatsApp Ad Formats showcase.
// Every single template uses its own bespoke newly generated studio asset under /public/assets/whatsapp-formats/
// with zero reused website images.

export const WHATSAPP_AD_FORMAT_CATEGORIES = [
  { id: 'all', label: 'All 12 Formats' },
  { id: 'appointments', label: 'Appointments & Passes' },
  { id: 'commerce', label: 'Catalog & Commerce' },
  { id: 'finance', label: 'Finance & High-Ticket' },
  { id: 'b2b', label: 'B2B & Operations' },
];

export const WHATSAPP_AD_FORMATS = [
  {
    id: 'healthcare-doctor-slot',
    industry: 'Healthcare',
    category: 'appointments',
    formatType: 'Appointment Pass',
    title: 'Doctor Slot Scheduling',
    subtitle: 'Interactive WhatsApp Template',
    businessName: 'MedCare Clinic',
    businessInitials: 'MC',
    market: 'Global · USD',
    currency: 'USD',
    mediaSrc: '/assets/whatsapp-formats/healthcare-clinic.webp',
    mediaAlt: 'Cardiologist in a bright modern clinic consultation room for WhatsApp appointment scheduling',
    accentColor: '#25D366',
    buttonTheme: 'blue',
    priceOrTag: 'Oct 26 · 10:30 AM',
    messageHeading: 'Appointment Reminder — MedCare Clinic',
    messageBody: 'Hi Sarah! Confirm your cardiology consultation with Dr. Sarah Jenkins in Room 204. Please arrive 15 mins early.',
    metaLines: ['Dr. Sarah Jenkins · Cardiology', 'Consultation Fee: $65 · Verified Slot'],
    conversionOutcome: 'Cuts patient no-shows by 41% with 1-tap calendar confirmation and automated reminders.',
    actions: [
      {
        label: 'Confirm Slot',
        variant: 'primary',
        simulatedReply: 'Slot confirmed for Oct 26 at 10:30 AM. Your QR check-in pass #MC-4821 has been sent.',
        crmSyncNote: 'Synced to Clinic EHR & Calendar (210ms)',
      },
      {
        label: 'Reschedule',
        variant: 'secondary',
        simulatedReply: 'No problem! Available slots tomorrow: 11:00 AM, 2:30 PM, or 4:15 PM. Reply with your preferred time.',
        crmSyncNote: 'AI Slot Picker triggered on Coexistence CRM',
      },
    ],
  },
  {
    id: 'real-estate-penthouse',
    industry: 'Real Estate',
    category: 'finance',
    formatType: 'Luxury Property Card',
    title: 'Penthouse Villa Tour',
    subtitle: 'Interactive WhatsApp Template',
    businessName: 'The Azure Heights',
    businessInitials: 'AH',
    market: 'Global · USD',
    currency: 'USD',
    mediaSrc: '/assets/whatsapp-formats/luxury-penthouse.webp',
    mediaAlt: 'Twilight luxury penthouse terrace with glass infinity pool overlooking city skyline',
    accentColor: '#10b981',
    buttonTheme: 'emerald',
    priceOrTag: '$6,950,000',
    messageHeading: 'The Azure Heights · Duplex Penthouse 701',
    messageBody: '5 Beds · 6 Baths · Private infinity pool, panoramic skyline terrace, and 24/7 private concierge.',
    metaLines: ['Marina Sky District · 6,400 Sq.Ft', 'Private Chauffeur Tour Available'],
    conversionOutcome: 'Captures 3.4x more qualified high-net-worth site visits directly from Click-to-WhatsApp ads.',
    actions: [
      {
        label: 'Book Private Tour',
        variant: 'primary',
        simulatedReply: 'Private tour reserved! Senior advisor Elena Ross will confirm your chauffeur pickup within 5 minutes.',
        crmSyncNote: 'VIP Lead logged & assigned to Senior Broker',
      },
      {
        label: 'Get Floorplan PDF',
        variant: 'secondary',
        simulatedReply: 'Sent Penthouse_701_Floorplan.pdf (4.2 MB) along with HOA & payment schedule.',
        crmSyncNote: 'Brochure open-tracking active in CRM',
      },
    ],
  },
  {
    id: 'edtech-ai-bootcamp',
    industry: 'EdTech',
    category: 'appointments',
    formatType: 'Admission Pass',
    title: 'AI Bootcamp Pass',
    subtitle: 'Interactive WhatsApp Template',
    businessName: 'CodeSpark AI Academy',
    businessInitials: 'CS',
    market: 'India · INR',
    currency: 'INR',
    mediaSrc: '/assets/whatsapp-formats/edtech-bootcamp.webp',
    mediaAlt: 'AI engineering workstation displaying neural network analytics curves for coding bootcamp pass',
    accentColor: '#25D366',
    buttonTheme: 'emerald',
    priceOrTag: '₹14,999 · 30% Off',
    messageHeading: 'AI Engineering Bootcamp Admission Pass',
    messageBody: 'Hi Aarav! You unlocked a 30% Early Bird Scholarship for the 12-week Generative AI cohort starting next month.',
    metaLines: ['Live Mentor Labs + Placement Desk', 'EMI starts at ₹2,499/mo via UPI'],
    conversionOutcome: 'Lifts webinar-to-enrollment conversions by 2.8x with instant scholarship passes in chat.',
    actions: [
      {
        label: 'Claim 30% Scholarship',
        variant: 'primary',
        simulatedReply: 'Scholarship code SPARK30 applied! Your discounted fee is ₹14,999. Tap below to reserve your seat.',
        crmSyncNote: 'Admissions Counselor notified · Lead Score 92',
      },
      {
        label: 'View Syllabus',
        variant: 'secondary',
        simulatedReply: 'Here is the 12-week syllabus covering LLM Apps, RAG Systems, and Voice AI Agents.',
        crmSyncNote: 'Curriculum PDF delivered via Cloud API',
      },
    ],
  },
  {
    id: 'fintech-instant-loan',
    industry: 'FinTech & Banking',
    category: 'finance',
    formatType: 'Pre-Approved Promo Card',
    title: 'Instant Loan Offer',
    subtitle: 'Interactive WhatsApp Template',
    businessName: 'Apex FinServe',
    businessInitials: 'AF',
    market: 'India · INR',
    currency: 'INR',
    mediaSrc: '/assets/whatsapp-formats/fintech-loan.webp',
    mediaAlt: 'Minimalist matte black metallic credit card on dark slate for pre-approved instant loan offer',
    accentColor: '#10b981',
    buttonTheme: 'emerald',
    priceOrTag: 'Pre-Approved · ₹5,00,000',
    messageHeading: 'Instant Pre-Approved Credit Line',
    messageBody: 'Hi Rahul! You qualify for an instant ₹5,00,000 personal line at 10.75% p.a. with zero branch visit.',
    metaLines: ['Disbursal in 8 mins · Zero Paperwork', 'Flexible 12–48 Month Tenure'],
    conversionOutcome: 'Accelerates KYC completion by 58% through guided, encrypted WhatsApp Flow steps.',
    actions: [
      {
        label: 'Accept Pre-Approval',
        variant: 'primary',
        simulatedReply: 'Offer locked at 10.75% p.a. Complete 1-step DigiLocker KYC inside WhatsApp to receive funds.',
        crmSyncNote: 'Origination Flow started · Audit Trail logged',
      },
      {
        label: 'Check EMI Plan',
        variant: 'secondary',
        simulatedReply: 'For ₹5,00,000 over 36 months, estimated EMI is ₹16,310/mo. Reply with any amount to recalculate.',
        crmSyncNote: 'Interactive EMI Calculator replied (190ms)',
      },
    ],
  },
  {
    id: 'd2c-sneaker-drop',
    industry: 'D2C E-Commerce',
    category: 'commerce',
    formatType: 'Rich Catalog Card',
    title: 'Flash Drop Catalog',
    subtitle: 'Interactive WhatsApp Template',
    businessName: 'Veloce Studio',
    businessInitials: 'VS',
    market: 'India · INR',
    currency: 'INR',
    mediaSrc: '/assets/whatsapp-formats/d2c-sneaker.webp',
    mediaAlt: 'Limited edition ivory and emerald minimalist sneakers on travertine pedestal for WhatsApp catalog drop',
    accentColor: '#25D366',
    buttonTheme: 'emerald',
    priceOrTag: '₹2,499 · UPI Pay',
    messageHeading: 'Early Access: Apex Ivory Runner Drop',
    messageBody: 'VIP stock is live! Hand-finished suede & mesh sneakers in UK 7–11. Free express dispatch across India.',
    metaLines: ['Only 42 pairs left in Size UK 9', 'Native WhatsApp UPI & Razorpay'],
    conversionOutcome: 'Drives 4.6x higher checkout completion compared to mobile web redirect links.',
    actions: [
      {
        label: 'Pay ₹2,499 via UPI',
        variant: 'primary',
        simulatedReply: 'Native UPI checkout sheet opened for Apex Ivory Runner (UK 9). Order ships within 4 hours.',
        crmSyncNote: 'Shopify + Razorpay Payment Link generated',
      },
      {
        label: 'Browse Full Catalog',
        variant: 'secondary',
        simulatedReply: 'Opened 12-item WhatsApp Catalog: Footwear, Tech Tees, and Weekend Duffles.',
        crmSyncNote: 'Meta Multi-Product Message dispatched',
      },
    ],
  },
  {
    id: 'hospitality-chefs-table',
    industry: 'Hospitality',
    category: 'appointments',
    formatType: 'VIP Reservation Pass',
    title: "VIP Chef's Table Pass",
    subtitle: 'Interactive WhatsApp Template',
    businessName: 'Aurelia Bistro',
    businessInitials: 'AB',
    market: 'Global · USD',
    currency: 'USD',
    mediaSrc: '/assets/whatsapp-formats/hospitality-dining.webp',
    mediaAlt: 'Candlelit gourmet tasting table with crystal glassware in luxury restaurant',
    accentColor: '#10b981',
    buttonTheme: 'emerald',
    priceOrTag: '$180 / Guest',
    messageHeading: "Autumn 7-Course Chef's Table Pass",
    messageBody: 'Hi Claire! Your priority window table for 2 is held for Friday at 8:00 PM with complimentary sommelier pairing.',
    metaLines: ['Friday · 8:00 PM · Window Table', 'Instant Table Hold · Free Cancellation'],
    conversionOutcome: 'Boosts weekend repeat dining bookings by 37% with personalized VIP pass drops.',
    actions: [
      {
        label: 'Confirm Table',
        variant: 'primary',
        simulatedReply: 'Confirmed for 2 guests on Friday at 8:00 PM! Reply with any dietary preferences anytime.',
        crmSyncNote: 'POS Table Management updated automatically',
      },
      {
        label: 'Preview Tasting Menu',
        variant: 'secondary',
        simulatedReply: 'Sent seasonal 7-course menu + optional wine flight pairing guide.',
        crmSyncNote: 'Guest preference tag saved to CRM profile',
      },
    ],
  },
  {
    id: 'travel-priority-boarding',
    industry: 'Travel & Aviation',
    category: 'commerce',
    formatType: 'Digital Boarding Pass',
    title: 'Priority Boarding Pass',
    subtitle: 'Interactive WhatsApp Template',
    businessName: 'SkyLine Airways',
    businessInitials: 'SL',
    market: 'Global · USD',
    currency: 'USD',
    mediaSrc: '/assets/whatsapp-formats/travel-aviation.webp',
    mediaAlt: 'Architectural airport business lounge overlooking a jetliner at sunrise for WhatsApp boarding pass upgrade',
    accentColor: '#0ea5e9',
    buttonTheme: 'blue',
    priceOrTag: 'Flight SL-408 · $89',
    messageHeading: 'Mobile Boarding Pass & Lounge Upgrade',
    messageBody: 'Gate B14 opens at 07:15 AM. Upgrade to SkyLine Business Lounge & extra legroom seat 4A in one tap.',
    metaLines: ['DXB → LHR · Seat 12C Confirmed', 'Instant Ancillary Checkout'],
    conversionOutcome: 'Increases ancillary lounge and seat upgrade revenue by 29% within 24 hours of departure.',
    actions: [
      {
        label: 'Upgrade Seat ($89)',
        variant: 'primary',
        simulatedReply: 'Seat 4A & Business Lounge pass unlocked! Updated mobile boarding pass attached.',
        crmSyncNote: 'PNR upgraded & Stripe receipt issued',
      },
      {
        label: 'Track Gate Status',
        variant: 'secondary',
        simulatedReply: 'Flight SL-408 is On Time. Boarding starts at Gate B14 in 2 hours 15 minutes.',
        crmSyncNote: 'Real-time flight alert webhook subscribed',
      },
    ],
  },
  {
    id: 'retail-cart-recovery',
    industry: 'Retail & Beauty',
    category: 'commerce',
    formatType: 'Personalized Promo Card',
    title: 'Abandoned Cart Saver',
    subtitle: 'Interactive WhatsApp Template',
    businessName: 'Kaya Botanicals',
    businessInitials: 'KB',
    market: 'India · INR',
    currency: 'INR',
    mediaSrc: '/assets/whatsapp-formats/retail-skincare.webp',
    mediaAlt: 'Frosted amber glass botanical skincare serum bottles on travertine stone for WhatsApp cart recovery',
    accentColor: '#25D366',
    buttonTheme: 'emerald',
    priceOrTag: 'Save ₹450 · VIP20',
    messageHeading: 'Your Botanical Serum Kit Is Reserved',
    messageBody: 'Hi Ananya! Complete your order within 2 hours using code VIP20 for ₹450 off plus free same-day courier.',
    metaLines: ['3-Bottle Glow Kit · Final Total ₹1,899', 'COD & Instant UPI Supported'],
    conversionOutcome: 'Recovers 34% of abandoned carts automatically within the first 45 minutes.',
    actions: [
      {
        label: 'Complete Order (₹1,899)',
        variant: 'primary',
        simulatedReply: 'Code VIP20 applied! Choose UPI or Cash on Delivery to lock same-day dispatch.',
        crmSyncNote: 'Shopify Cart #8841 recovered in CRM',
      },
      {
        label: 'Ask Skin Specialist',
        variant: 'secondary',
        simulatedReply: 'Hi Ananya! Our AI advisor is here—share your skin type and I will confirm if this serum fits.',
        crmSyncNote: 'Coexistence AI Agent + Rep inbox active',
      },
    ],
  },
  {
    id: 'logistics-parcel-slot',
    industry: 'Logistics',
    category: 'b2b',
    formatType: 'Interactive Utility Card',
    title: 'Live Parcel Slot Picker',
    subtitle: 'Interactive WhatsApp Template',
    businessName: 'SwiftHaul Express',
    businessInitials: 'SH',
    market: 'India · INR',
    currency: 'INR',
    mediaSrc: '/assets/whatsapp-formats/logistics-parcel.webp',
    mediaAlt: 'Minimalist kraft delivery parcels next to an electric courier van for interactive delivery slot selection',
    accentColor: '#14b8a6',
    buttonTheme: 'emerald',
    priceOrTag: 'AWB #SH-90421',
    messageHeading: 'Out for Delivery — Pick Your Slot',
    messageBody: 'Your order arrives today! Confirm your 2-hour delivery window or prepay ₹1,250 via UPI to skip COD queues.',
    metaLines: ['ETA: Today · 4:00 PM – 6:00 PM', 'Zero Failed Delivery Attempts'],
    conversionOutcome: 'Reduces RTO (Return-to-Origin) failed deliveries by 38% via pre-delivery slot verification.',
    actions: [
      {
        label: 'Confirm 4–6 PM Slot',
        variant: 'primary',
        simulatedReply: 'Delivery slot locked for 4:00–6:00 PM. Live rider map link will activate 20 mins prior.',
        crmSyncNote: 'Dispatch TMS route updated in real time',
      },
      {
        label: 'Convert COD to UPI',
        variant: 'secondary',
        simulatedReply: 'Instant UPI link for ₹1,250 sent! Get ₹50 instant cashback on prepaid conversion.',
        crmSyncNote: 'COD-to-Prepaid flow triggered (Razorpay)',
      },
    ],
  },
  {
    id: 'saas-enterprise-demo',
    industry: 'B2B SaaS',
    category: 'b2b',
    formatType: 'Interactive Demo Card',
    title: 'Enterprise Demo Pass',
    subtitle: 'Interactive WhatsApp Template',
    businessName: 'CloudScale AI',
    businessInitials: 'CA',
    market: 'Global · USD',
    currency: 'USD',
    mediaSrc: '/assets/whatsapp-formats/saas-enterprise.webp',
    mediaAlt: 'Sleek laptop on walnut conference table showing glowing analytics telemetry for B2B SaaS demo scheduling',
    accentColor: '#06b6d4',
    buttonTheme: 'blue',
    priceOrTag: 'Pro Plan · $299/mo',
    messageHeading: 'Your Custom Sandbox Is Live',
    messageBody: 'Hi David! We pre-loaded your CRM workflow sandbox. Pick a 15-minute live architecture slot with an engineer.',
    metaLines: ['14-Day Full Access · SOC-2 Ready', 'Sub-300ms Coexistence API'],
    conversionOutcome: 'Doubles inbound B2B demo show-up rates compared to traditional email calendar links.',
    actions: [
      {
        label: 'Lock 2:00 PM Slot',
        variant: 'primary',
        simulatedReply: 'Calendar invite sent to david@acme.io for 2:00 PM EST with your live Meet link.',
        crmSyncNote: 'Deal moved to Demo Booked in CRM Pipeline',
      },
      {
        label: 'Open Live Sandbox',
        variant: 'secondary',
        simulatedReply: 'Here is your 1-click magic link to test the pre-configured CloudScale workspace.',
        crmSyncNote: 'Product-led trial session tracked',
      },
    ],
  },
  {
    id: 'manufacturing-rfq-quote',
    industry: 'Manufacturing',
    category: 'b2b',
    formatType: 'B2B Quote Card',
    title: 'Wholesale RFQ Quote',
    subtitle: 'Interactive WhatsApp Template',
    businessName: 'Bharat Precision Works',
    businessInitials: 'BP',
    market: 'India · INR',
    currency: 'INR',
    mediaSrc: '/assets/whatsapp-formats/manufacturing-cnc.webp',
    mediaAlt: 'Brushed CNC anodized aluminum aerospace enclosures on dark slate metrology table for wholesale RFQ quote',
    accentColor: '#10b981',
    buttonTheme: 'emerald',
    priceOrTag: 'RFQ #BP-312 · ₹4.2L',
    messageHeading: 'Approved Quote: 500 CNC Enclosures',
    messageBody: 'Hi Vikram! Batch pricing for 500 anodized enclosures is ₹4,20,000 + GST. Dispatch ready in 6 business days.',
    metaLines: ['ISO 9001 Batch Cert Included', 'Direct ERP Purchase Order Sync'],
    conversionOutcome: 'Compresses distributor quotation approval cycles from 4 days to under 18 minutes.',
    actions: [
      {
        label: 'Approve PO Quote',
        variant: 'primary',
        simulatedReply: 'PO #BP-312 approved! Production slot #14 allocated and proforma invoice emailed.',
        crmSyncNote: 'ERP Order created & Plant Head notified',
      },
      {
        label: 'Download GST Quote',
        variant: 'secondary',
        simulatedReply: 'Attached GST_Quote_BP312.pdf with HSN codes and freight breakdown.',
        crmSyncNote: 'Document delivery logged on distributor card',
      },
    ],
  },
  {
    id: 'commercial-lease-viewing',
    industry: 'Commercial Realty',
    category: 'finance',
    formatType: 'Site Visit Card',
    title: 'Grade-A Office Viewing',
    subtitle: 'Interactive WhatsApp Template',
    businessName: 'Crestline Workspace',
    businessInitials: 'CW',
    market: 'India · INR',
    currency: 'INR',
    mediaSrc: '/assets/whatsapp-formats/commercial-office.webp',
    mediaAlt: 'Sunlit Grade-A architectural glass tech office interior with warm oak workstations for office lease viewing',
    accentColor: '#10b981',
    buttonTheme: 'emerald',
    priceOrTag: '4,500 Sq.Ft · ₹1.8L/mo',
    messageHeading: 'Plug-and-Play Tech Floor — Bengaluru ORR',
    messageBody: '60 ergonomic seats, 3 glass boardrooms, dual-ISP fiber, and 24/7 power backup ready for immediate move-in.',
    metaLines: ['Zero Capex · 11-Month Lock-in', 'Instant Commercial Proposal'],
    conversionOutcome: 'Cuts commercial leasing qualification time by 52% with automated floorplan & visit flows.',
    actions: [
      {
        label: 'Schedule Site Visit',
        variant: 'primary',
        simulatedReply: 'Site walkthrough confirmed for tomorrow 3:00 PM at Tower B, 9th Floor. Gate QR pass sent.',
        crmSyncNote: 'Commercial Leasing Pipeline updated',
      },
      {
        label: 'Get Floorplan PDF',
        variant: 'secondary',
        simulatedReply: 'Sent Crestline_ORR_4500sqft_Layout.pdf with seating plan and CAM break-up.',
        crmSyncNote: 'Brochure interest tracked for Sales Rep',
      },
    ],
  },
];

/**
 * Pure filter helper returning matching templates for a category tab.
 */
export function filterWhatsAppAdFormats(categoryId = 'all', templates = WHATSAPP_AD_FORMATS) {
  if (!categoryId || categoryId === 'all') {
    return templates;
  }
  return templates.filter((item) => item.category === categoryId);
}

/**
 * Pure lookup by template ID.
 */
export function getWhatsAppAdFormatById(id, templates = WHATSAPP_AD_FORMATS) {
  if (!id) return null;
  return templates.find((item) => item.id === id) || null;
}

/**
 * Circular previous / next template navigation helper.
 */
export function getAdjacentTemplateId(currentId, direction = 1, templates = WHATSAPP_AD_FORMATS) {
  if (!templates.length) return null;
  const currentIdx = templates.findIndex((item) => item.id === currentId);
  if (currentIdx === -1) return templates[0].id;
  const step = direction >= 0 ? 1 : -1;
  const nextIdx = (currentIdx + step + templates.length) % templates.length;
  return templates[nextIdx].id;
}

/**
 * Produces a deterministic live chat simulation event when a visitor clicks
 * one of the WhatsApp CTA buttons inside the interactive preview modal.
 */
export function simulateTemplateAction(template, actionIndex = 0) {
  if (!template || !Array.isArray(template.actions) || template.actions.length === 0) {
    return null;
  }
  const safeIndex = Math.max(0, Math.min(actionIndex, template.actions.length - 1));
  const action = template.actions[safeIndex];
  return {
    id: `${template.id}-${safeIndex}-${action.label}`,
    customerTap: action.label,
    botReply: action.simulatedReply,
    crmSyncNote: action.crmSyncNote,
    timestamp: 'Just now',
  };
}

/**
 * Ensures the Home page's `whatsappFormats` section always renders immediately after
 * `omnichannel` even if a cached or remote CMS payload uses a legacy sectionsOrder array.
 */
export function resolveHomeSectionsOrder(rawOrder) {
  const defaultOrder = [
    'hero',
    'trust',
    'features',
    'process',
    'industries',
    'omnichannel',
    'whatsappFormats',
    'security',
    'portfolio',
    'faq',
    'contact',
  ];

  if (!Array.isArray(rawOrder) || rawOrder.length === 0) {
    return defaultOrder;
  }

  const deduped = [];
  for (const key of rawOrder) {
    if (typeof key === 'string' && !deduped.includes(key)) {
      deduped.push(key);
    }
  }

  if (deduped.includes('whatsappFormats')) {
    return deduped;
  }

  const omniIndex = deduped.indexOf('omnichannel');
  if (omniIndex !== -1) {
    deduped.splice(omniIndex + 1, 0, 'whatsappFormats');
    return deduped;
  }

  deduped.push('whatsappFormats');
  return deduped;
}
