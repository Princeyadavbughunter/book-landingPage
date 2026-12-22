/**
 * ============================================================================
 * WORKSHOP LANDING PAGE CONFIGURATION
 * Edit these values to customize the page for your own brand, event & checkout.
 * ============================================================================
 */
window.BSW_CONFIG = {
  // Brand & Event Info
  brandName: "Business Success Workshop",
  brandTagline: "GROWTH • SYSTEMS • SCALE",
  companyLegal: "© 2026 Your Brand Learning Solutions. All rights reserved.",
  supportEmail: "hello@yourbrand.com",

  // Schedule (Leave eventDate/countdownDate empty to auto-schedule 5 days ahead for demo)
  eventDate: "", // e.g. "27 December 2026"
  eventTime: "9AM–1PM IST",
  eventFormat: "Online Webinar",
  countdownDate: "", // ISO string e.g. "2026-12-26T16:30:00+05:30"
  eventStart: "",    // ISO string e.g. "2026-12-27T09:00:00+05:30"
  eventEnd: "",      // ISO string e.g. "2026-12-27T13:00:00+05:30"

  // Pricing & Checkout
  priceLabel: "₹99/-",
  // Set checkoutUrl to your Razorpay/Stripe/Payment Page URL to redirect directly on CTA click.
  // Leave empty ("") to open the built-in Registration Modal and redirect to thankYouUrl.
  checkoutUrl: "",
  thankYouUrl: "thank-you.html",

  // Optional Webhook / Google Apps Script endpoint for saving form leads
  webhookUrl: "",

  // Legal Links (leave "#" or replace with your actual policy URLs)
  refundUrl: "#refund-policy",
  termsUrl: "#terms",
  privacyUrl: "#privacy-policy"
};
