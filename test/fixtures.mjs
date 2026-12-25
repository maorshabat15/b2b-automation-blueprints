// Shapes copied from real Actor results on 24 December 2026. Contact details are invented.
export const shopify = [
  { storeDomain: 'allbirds.com', productId: 1, title: "Men's Wool Cruiser", productUrl: 'https://www.allbirds.com/products/a', currency: 'USD', minPrice: 84, maxPrice: 84, previousMinPrice: 120, changeStatus: 'price_down' },
  { storeDomain: 'allbirds.com', productId: 2, title: 'Socks & <Laces>', productUrl: 'https://www.allbirds.com/products/b', currency: 'USD', minPrice: 22, maxPrice: 22, previousMinPrice: 20, changeStatus: 'price_up' },
  { storeDomain: 'allbirds.com', productId: 3, title: 'Tiny change', productUrl: 'https://www.allbirds.com/products/c', currency: 'USD', minPrice: 100, maxPrice: 100, previousMinPrice: 100.5, changeStatus: 'price_down' },
  { storeDomain: 'allbirds.com', productId: 4, title: 'Same', productUrl: 'https://www.allbirds.com/products/d', currency: 'USD', minPrice: 50, maxPrice: 50, changeStatus: 'unchanged' },
  { storeDomain: 'allbirds.com', productId: 5, title: 'Fresh', productUrl: 'https://www.allbirds.com/products/e', currency: 'USD', minPrice: 60, maxPrice: 60, changeStatus: 'new' },
];
const woo = (productId, name, price, isInStock = true) => ({ storeUrl: 'https://woocommerce.com', productId, name, permalink: `https://woocommerce.com/products/${productId}/`, type: 'simple', prices: { price, regular_price: 69, currency_code: 'USD', currency_minor_unit: 2 }, onSale: price < 69, isInStock, scrapedAt: '2026-12-24T21:07:09.326Z' });
export const woocommerce = [woo(1, 'Cheaper', 59), woo(2, 'Dearer', 79), woo(3, 'Same', 69), woo(4, 'Sold out', 69, false), woo(5, 'New one', 39)];
const snap = (id, price) => ({ Key: `https://woocommerce.com#${id}`, Price: price, 'In stock': 'yes' });
export const snapshot = [snap(1, 69), snap(2, '69'), snap(3, 69), snap(4, 69)];
const plan = (planName, monthlyPrice, isEnterpriseCustom = false) => ({ planName, monthlyPrice, annualMonthlyEquivalent: null, isEnterpriseCustom, freeTrialDays: null });
export const saas = [
  { vendorUrl: 'https://linear.app/pricing', pageTitle: 'Pricing - Linear', capturedAtIso: '2026-12-24T21:07:09.827Z', detectedCurrency: 'USD', hasAnnualDiscount: false, plans: [plan('Free', 0), plan('Basic', 12), plan('Enterprise', null, true)] },
  { vendorUrl: 'https://resend.com/pricing', pageTitle: 'Pricing', capturedAtIso: '2026-12-24T21:07:09.827Z', detectedCurrency: 'USD', plans: [] },
];
export const saasMemory = { pages: { 'https://linear.app/pricing': { Free: { price: 0, custom: false }, Basic: { price: 10, custom: false }, Business: { price: 16, custom: false } }, 'https://resend.com/pricing': { Pro: { price: 20, custom: false } } } };
const app = (name, developerName, developerWebsite, reviewCount) => ({ name, developerName, developerWebsite, reviewCount, rating: 4.9, pricingSummary: 'Free plan available.', supportEmail: 'help@example.com', appUrl: `https://apps.shopify.com/${name.toLowerCase()}`, scrapedAt: '2026-12-24T21:07:10.419Z' });
export const vendors = [app('Reviews', 'Acme', 'https://www.acme.example', 10), app('Loyalty', 'Acme', 'https://www.acme.example', 90), app('Popups', 'Beta', undefined, 5)];
export const business = [
  { sourceUrl: 'https://acme.example/', entityType: 'Organization', name: 'Acme Inc', url: 'https://acme.example', sameAs: ['https://x.com/acme'], scrapedAt: '2026-12-24T21:07:28.854Z' },
  { sourceUrl: 'https://acme.example/locations/miami', entityType: 'Restaurant', name: 'Acme Miami', url: 'https://acme.example/locations/miami', telephone: '+13055550100', address: { street: '1 Example Ave', city: 'Miami', region: 'FL', postalCode: '33127', country: 'US' }, sameAs: ['https://x.com/acme'], priceRange: '$$', scrapedAt: '2026-12-24T21:07:28.933Z' },
  { sourceUrl: 'https://acme.example/about', entityType: 'Restaurant', name: 'Acme Miami', url: 'https://acme.example/locations/miami', telephone: '+13055550100', address: { street: '1 Example Ave', city: 'Miami', region: 'FL', postalCode: '33127', country: 'US' }, scrapedAt: '2026-12-24T21:07:28.933Z' },
];
export const websites = [{ Website: 'https://www.acme.example/contact' }, { Website: 'acme-two.example' }, { Website: '' }, { Website: 'not a site' }, { Website: 'https://www.acme.example' }];
