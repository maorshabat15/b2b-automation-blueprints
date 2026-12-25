// Text of the 15 guides. HTML is allowed in these strings; everything else on the page comes from scripts/build.mjs.
import { APPS_SCRIPT, CALC, DATALABS, LEAD_COLUMNS, SNAPSHOT_COLUMNS, VENDOR_COLUMNS } from './blueprints.mjs';

const TOKEN = '<a href="https://console.apify.com/settings/integrations">Apify token</a>';
const LAWFUL = 'You are responsible for how you use contact details. Check the privacy and anti-spam rules that apply to you and to the people you contact.';
const N8N_IMPORT = ['Import the file', 'In n8n, create a workflow, open the menu in the top right corner and choose <b>Import from File</b>. You can also copy the JSON and paste it onto the canvas.'];
const N8N_TOKEN = (nodes) => ['Add your Apify token', `Open ${nodes}. Under <b>Bearer Auth</b>, create a credential and paste your ${TOKEN}. n8n stores it encrypted, so it stays out of the workflow file.`];
const MAKE_IMPORT = ['Import the blueprint', 'In Make, create a scenario, open the <b>More</b> menu at the bottom and choose <b>Import blueprint</b>.'];
const MAKE_TOKEN = ['Add your Apify token', `Open the first module and replace <code>YOUR_APIFY_TOKEN</code> in the Authorization header with your ${TOKEN}. Keep the word <code>Bearer</code> and the space after it.`];
const MAKE_SAFE = 'After you add your keys, the scenario holds them. Do not share a blueprint that you export from it.';
const MAKE_UNTESTED = 'The file follows the format of blueprints exported from Make and passes our structure checks. We have not run it inside a Make account, so run it once by hand before you schedule it.';
const MAKE_SCHEDULE = 'Make does not keep a schedule in a blueprint. Set one after the import.';
const SYNC = 'The request waits for the Actor to finish, and Apify closes it after five minutes. If you hit that, split a long list into two workflows.';
const SHEET_SCRIPT = ['Prepare the Google Sheet', 'Open your sheet, choose <b>Extensions > Apps Script</b>, paste the script from this page and change <code>YOUR_SHEET_SECRET</code> to a long random value. Then choose <b>Deploy > New deployment > Web app</b>, set it to run as you and give access to anyone. The secret is what keeps strangers out.'];

export const ACTORS = {
  'shopify-b2b-catalog-monitor': { name: 'Shopify B2B Catalog Monitor', price: 0.002, unit: 'product' },
  'woocommerce-store-api-extractor': { name: 'WooCommerce Store API Extractor', price: 0.002, unit: 'product' },
  'schema-org-business-lead-extractor': { name: 'Schema.org Business Lead Extractor', price: 0.004, unit: 'business record' },
  'saas-pricing-plan-monitor': { name: 'SaaS Pricing Plan Monitor', price: 0.005, unit: 'pricing page' },
  'shopify-app-store-vendor-leads': { name: 'Shopify App Store Vendor Leads', price: 0.005, unit: 'app' },
};

export const GUIDES = [
  {
    slug: 'n8n-shopify-competitor-price-alert', tool: 'n8n', actors: ['shopify-b2b-catalog-monitor'], title: 'n8n Shopify Competitor Price Alert to Slack or Telegram',
    desc: 'Free n8n workflow that watches competitor Shopify stores and posts price changes to Slack or Telegram. Download the JSON and import it.',
    lead: 'Watch the public catalogs of competing Shopify stores and get one short message when a price moves.',
    why: ['Most price trackers follow single product pages, so you have to know in advance which products matter. This workflow reads a store catalog, compares it with the last run and reports only what moved.', 'Everything lands in one message, sorted as it was found, with the old price, the new price and a link. If nothing changed, nothing is sent.'],
    flow: [['Schedule', 'Starts the workflow every 12 hours.'], ['Settings', 'Holds the store list, the result limit, the spending limit and the smallest change worth reporting.'], ['Read Shopify catalogs', 'Calls the Actor with change tracking on.'], ['Write the alert', 'Drops unchanged products and small moves, then builds the message.'], ['Send to Slack / Send to Telegram', 'Posts it. Telegram is switched off until you enable it.']],
    setup: [N8N_IMPORT, N8N_TOKEN('<b>Read Shopify catalogs</b>'), ['Choose the stores', 'Open <b>Settings</b> and list one store homepage per line. Raise <code>max_results</code> if the stores are large, because the limit is shared between them.'], ['Connect the channel', 'In <b>Send to Slack</b>, pick a credential and a channel. For Telegram, enable the other node, add a bot credential and enter the chat ID. Delete the node you do not use.'], ['Run it once, then activate', 'The first run records the current prices and sends nothing. Activate the workflow and the next runs will compare against it.']],
    sample: { label: 'What a message looks like (invented prices)', code: "2 competitor price change(s)\n\nDOWN store-a.example: Wool Cruiser is now 84 USD from 120 (-30.0%)\nhttps://store-a.example/products/wool-cruiser\n\nUP store-b.example: Crew Socks is now 22 USD from 20 (+10.0%)\nhttps://store-b.example/products/crew-socks" },
    cost: 'Two runs a day with 50 products each is 3,000 results a month, about $6.', limits: ['The comparison uses the lowest variant price of each product.', 'Previous prices are stored in your Apify account per store. If another automation reads the same store with tracking on, it moves the baseline for this one too.', 'Only the products inside <code>max_results</code> are compared.', SYNC],
  },
  {
    slug: 'n8n-woocommerce-catalog-diff-google-sheets', tool: 'n8n', actors: ['woocommerce-store-api-extractor'], title: 'n8n WooCommerce Catalog Diff to Google Sheets',
    desc: 'Free n8n workflow that compares WooCommerce catalogs day by day and logs new products, price moves and stock changes in Google Sheets.',
    lead: 'Keep a daily snapshot of any WooCommerce catalog in Google Sheets, with a separate log of what changed.',
    why: ['Many WooCommerce stores publish their catalog through the Store API that the shop itself uses. This workflow reads it once a day and compares it with yesterday, using a sheet you own as the memory.', 'You get two tabs. Snapshot always shows the current catalog. Changes grows by one row for each new product, price move or stock change, so you can filter it or chart it later.'],
    flow: [['Schedule', 'Runs every day at 06:00.'], ['Settings', 'Holds the stores and limits.'], ['Read WooCommerce catalogs', 'Fetches products, prices and stock.'], ['Read last snapshot', 'Loads the Snapshot tab.'], ['Compare', 'Gives each product a status: new, price_down, price_up, out_of_stock, back_in_stock or unchanged.'], ['Only changes / Add to Changes', 'Adds the changed products to the log.'], ['Update Snapshot', 'Updates each product by its key, so there are no duplicates.']],
    setup: [N8N_IMPORT, ['Prepare the sheet', 'Create a Google Sheet with tabs named <b>Snapshot</b> and <b>Changes</b>. Paste the header row below into the first row of both.'], N8N_TOKEN('<b>Read WooCommerce catalogs</b>'), ['Connect Google Sheets', 'Pick a Google credential in the three sheet nodes and paste the address of your sheet into each.'], ['Choose stores and run', 'List the stores in <b>Settings</b> and run the workflow. The first run marks everything as baseline and fills Snapshot only.']],
    sample: { label: 'Header row for Snapshot and Changes (tab separated)', code: SNAPSHOT_COLUMNS.join('\t'), copy: true },
    cost: 'One run a day with 100 products is 3,000 results a month, about $6.', limits: ['Stores that switched the Store API off return nothing.', 'Products that disappear from the store stay in Snapshot. The workflow cannot tell a removed product from one outside your result limit.', 'Prices are compared inside one store and one currency.', SYNC],
  },
  {
    slug: 'n8n-saas-pricing-change-monitor', tool: 'n8n', actors: ['saas-pricing-plan-monitor'], title: 'n8n SaaS Competitor Pricing Change Monitor',
    desc: 'Free n8n workflow that reads SaaS pricing pages every day and tells Slack when a plan is added, removed or repriced. Import the JSON.',
    lead: 'Know the same day when a competitor adds a plan, drops one or changes a price.',
    why: ['Generic page monitors fire on every new testimonial or cookie banner. This workflow compares plans, not pixels: it reads plan names and prices as data and looks only at those.', 'The previous prices live inside the n8n workflow, so there is no database or sheet to set up.'],
    flow: [['Schedule', 'Runs every day at 08:00.'], ['Settings', 'Holds the list of pricing pages.'], ['Read pricing pages', 'Returns one result per page with every plan found on it.'], ['Compare with last run', 'Finds added, removed and repriced plans. A page that could not be read is skipped and keeps its old record.'], ['Send to Slack / Send to Telegram', 'Posts one message per page that changed.']],
    setup: [N8N_IMPORT, N8N_TOKEN('<b>Read pricing pages</b>'), ['List the pages', 'Put one public pricing page per line in <b>Settings</b>.'], ['Connect the channel', 'Pick a Slack credential and a channel, or enable the Telegram node instead.'], ['Activate the workflow', 'This step matters: n8n saves the remembered prices for scheduled runs only. The first scheduled run records them, and later runs report changes.']],
    sample: { label: 'What a message looks like (invented prices)', code: 'Pricing changed: Pricing - Example App\n- Basic: 10 USD/month is now 12 USD/month\n- New plan: Enterprise, custom pricing\n- Plan removed: Business\nhttps://app.example/pricing' },
    cost: 'Ten pages checked every day is about 300 results a month, about $1.50.', limits: ['Prices that appear only after a click, or only inside a script, may be missed.', 'If a vendor shows prices by country, the result depends on where the request comes from.', 'If a Slack message fails to send, that change is not repeated on the next run.', SYNC],
  },
  {
    slug: 'n8n-shopify-app-store-vendor-leads', tool: 'n8n', actors: ['shopify-app-store-vendor-leads', 'schema-org-business-lead-extractor'], title: 'n8n Shopify App Store Vendor Lead Enricher',
    desc: 'Free n8n workflow that finds Shopify app vendors by keyword, enriches them from their own websites and saves them to Google Sheets.',
    lead: 'Turn a Shopify App Store search into a vendor list, then fill in what each vendor publishes on its own site.',
    why: ['App vendors are a clear B2B audience: you can see what they sell, how many reviews they have and how they charge. The App Store page rarely tells you where the company is or which social accounts it runs.', 'This workflow joins two Actors. The first finds the vendors. The second reads the business details on their websites. The result is one row per developer, not one per app.'],
    flow: [['Schedule', 'Runs every Monday at 07:00.'], ['Settings', 'Holds the search terms and limits.'], ['Find app vendors', 'Searches the public App Store.'], ['One row per vendor', 'Keeps the most reviewed app of each developer and collects the websites.'], ['Read vendor websites', 'Reads up to three pages per site for schema.org business data.'], ['Merge', 'Joins the two by domain and keeps vendors whose site publishes nothing.'], ['Save vendors', 'Adds or updates rows by developer name.']],
    setup: [N8N_IMPORT, ['Prepare the sheet', 'Create a Google Sheet with a tab named <b>Vendors</b> and paste the header row below into its first row.'], N8N_TOKEN('both HTTP nodes, <b>Find app vendors</b> and <b>Read vendor websites</b>'), ['Choose the search terms', 'Open <b>Settings</b> and enter terms such as <code>product reviews</code> or <code>email marketing</code>, one per line.'], ['Connect the sheet and run', 'In <b>Save vendors</b>, pick a Google credential and paste the sheet address. Run it by hand first and check the rows.']],
    sample: { label: 'Header row for Vendors (tab separated)', code: VENDOR_COLUMNS.join('\t'), copy: true },
    cost: '20 apps cost about $0.10. Reading their websites adds up to 40 records, at most $0.16. A weekly run is therefore about $1 a month.', limits: ['The spending limit in Settings applies to each of the two calls, not to their total.', 'Many software companies publish little schema.org data, so expect empty phone and city cells.', 'If none of the vendors lists a website, the workflow stops before saving.', LAWFUL],
    list: ['Shopify app vendor contact list', `${DATALABS}/datasets/shopify-app-vendors-contact-list`],
  },
  {
    slug: 'n8n-schema-org-local-business-leads', tool: 'n8n', actors: ['schema-org-business-lead-extractor'], title: 'n8n Schema.org Local Business Lead Pipeline',
    desc: 'Free n8n workflow that reads phone, address and email from company websites through schema.org data and saves clean leads to Google Sheets.',
    lead: 'Start with a column of company websites and end with a clean sheet of phones, addresses and categories.',
    why: ['Businesses add schema.org data to their sites so that search engines can show their phone and address. It is structured, and the business wrote it, which makes it cleaner than text pulled off a page.', 'The workflow cleans the website list first, so duplicates and empty rows are never paid for, and it removes repeated branches from the result.'],
    flow: [['Schedule', 'Runs every Monday at 06:00.'], ['Settings', 'Holds the limits for results, pages and websites.'], ['Read website list', 'Loads the Websites tab.'], ['Prepare the list', 'Normalises addresses and removes duplicates. An empty list stops here.'], ['Read business details', 'Reads schema.org data from each site.'], ['Clean the leads', 'Keeps records that have a phone, an email or a street, once each.'], ['Save leads', 'Adds or updates rows by key.']],
    setup: [N8N_IMPORT, ['Prepare the sheet', 'Create a Google Sheet with two tabs. <b>Websites</b> has one column named Website. <b>Leads</b> gets the header row below.'], N8N_TOKEN('<b>Read business details</b>'), ['Connect Google Sheets', 'Pick a credential and paste the sheet address in both sheet nodes.'], ['Add websites and run', 'Paste company homepages into Websites. A run reads the first 25, which you can change with <code>sites_per_run</code>.']],
    sample: { label: 'Header row for Leads (tab separated)', code: LEAD_COLUMNS.join('\t'), copy: true },
    cost: 'A run that returns 50 records costs about $0.20.', limits: ['Sites without schema.org data return nothing, and many small business sites have none.', 'Every run starts from the top of the Websites tab. Clear finished rows before the next batch.', SYNC, LAWFUL],
    list: ['ready lists of US clinics and contractors from official sources', `${DATALABS}/#lists`],
  },
  {
    slug: 'make-shopify-price-changes-slack', tool: 'Make', actors: ['shopify-b2b-catalog-monitor'], title: 'Make.com Blueprint: Shopify Price Changes to Slack',
    desc: 'Free Make.com blueprint that reads a competitor Shopify catalog over HTTP and posts price increases and drops to a Slack channel.',
    lead: 'A three-module scenario that posts a Slack message for every product whose price changed.',
    why: ['The scenario uses only the HTTP module and an iterator, so there are no community apps to install.', 'The Actor remembers the last prices. That keeps the scenario short: Make only has to look at one field to know whether a price moved.'],
    flow: [['Run the Actor', 'An HTTP request that returns the catalog.'], ['Each product', 'Splits the list into single products.'], ['Post to Slack', 'Runs only when the status is price_up or price_down.']],
    setup: [MAKE_IMPORT, MAKE_TOKEN, ['Choose the store', 'In the same module, change the address in the request body. Keep the quotation marks. If you raise <code>maxItems</code> there, raise it in the query string too.'], ['Add Slack', 'Create a Slack app with the <code>chat:write</code> permission, install it, invite it to the channel and put its bot token in the last module.'], ['Run once and schedule', 'The first run records prices and posts nothing. Then set the schedule.']],
    sample: { label: 'Request body in the first module', body: true },
    cost: 'One run a day with 50 products is about 1,500 results a month, about $3.', limits: ['Slack answers with status 200 even when it refuses a message. If nothing arrives, open the last module and read the <code>error</code> field.', MAKE_SCHEDULE, MAKE_SAFE, MAKE_UNTESTED],
  },
  {
    slug: 'make-woocommerce-sale-alerts-telegram', tool: 'Make', actors: ['woocommerce-store-api-extractor'], title: 'Make.com Blueprint: WooCommerce Sale Alerts to Telegram',
    desc: 'Free Make.com blueprint that finds products on sale in any WooCommerce store with a public Store API and sends them to Telegram.',
    lead: 'See what a WooCommerce competitor has on sale, as Telegram messages.',
    why: ['WooCommerce marks sale items in its Store API, together with the regular price. The scenario reads that flag, so it does not need to remember anything between runs.', 'It suits a weekly look at a competitor before you plan your own promotion.'],
    flow: [['Run the Actor', 'Requests the products that are in stock.'], ['Each product', 'Splits the list into single products.'], ['Send to Telegram', 'Runs only for products marked as on sale.']],
    setup: [MAKE_IMPORT, MAKE_TOKEN, ['Choose the store', 'Change the address in the request body of the first module.'], ['Add your Telegram bot', 'Create a bot with BotFather. In the last module, replace <code>YOUR_TELEGRAM_BOT_TOKEN</code> in the address and <code>YOUR_CHAT_ID</code> in the query string. Keep the word <code>bot</code> before the token.'], ['Run once and schedule', 'Weekly is a good start, because each run sends every item that is on sale at that moment.']],
    sample: { label: 'Request body in the first module', body: true },
    cost: 'A weekly run with 50 products is about 200 results a month, about $0.40.', limits: ['The same item is sent again on every run while the sale lasts. For changes only, use the <a href="../n8n-woocommerce-catalog-diff-google-sheets/">n8n catalog diff</a>.', 'Telegram limits how fast a bot can write to one chat. Keep the result limit modest.', MAKE_SCHEDULE, MAKE_SAFE, MAKE_UNTESTED],
  },
  {
    slug: 'make-saas-pricing-history-google-sheets', tool: 'Make', actors: ['saas-pricing-plan-monitor'], title: 'Make.com Blueprint: SaaS Pricing History in Google Sheets',
    desc: 'Free Make.com blueprint that logs every plan and price from SaaS pricing pages to Google Sheets, one dated row per plan.',
    lead: 'Build your own history of competitor pricing, one dated row per plan.',
    why: ['A pricing change is easier to explain when you can see the months before it. This scenario keeps that record from the day you start it.', 'Two iterators do the work. The first goes over the pages and the second goes over the plans inside each page, so the sheet is ready for a pivot table.'],
    flow: [['Run the Actor', 'Reads the pricing pages.'], ['Each pricing page', 'Splits the result into pages.'], ['Each plan', 'Splits a page into plans.'], ['Add a row to Google Sheets', 'Sends the row to a small script in your own sheet.']],
    setup: [MAKE_IMPORT, MAKE_TOKEN, ['List the pages', 'Edit the addresses in the request body. If you add pages, raise <code>maxItems</code> in the query string to match.'], SHEET_SCRIPT, ['Connect and run', 'In the last module, replace <code>YOUR_APPS_SCRIPT_URL</code> with the web app address and enter the same secret. Run it once and check the Pricing tab.']],
    sample: { label: 'Google Apps Script for your sheet', code: APPS_SCRIPT, copy: true },
    cost: 'Ten pages once a week is about 40 results a month, about $0.20.', limits: ['Enterprise plans without a public price get an empty price cell.', 'The script answers with status 200 even when the secret is wrong. If rows are missing, read the response of the last module.', MAKE_SCHEDULE, MAKE_SAFE, MAKE_UNTESTED],
  },
  {
    slug: 'make-shopify-app-vendors-trello', tool: 'Make', actors: ['shopify-app-store-vendor-leads'], title: 'Make.com Blueprint: Shopify App Vendors to Trello',
    desc: 'Free Make.com blueprint that searches the Shopify App Store and creates a Trello card for every app with 100 or more reviews.',
    lead: 'Fill a Trello list with app vendors that already have customers.',
    why: ['A review count is a quick sign that an app is alive. The scenario filters on it, so your board gets vendors worth a look instead of every listing.', 'Each card holds the rating, the pricing summary, the website and the public support address, which is enough to decide whether to reach out.'],
    flow: [['Run the Actor', 'Searches the App Store for your keyword.'], ['Each app', 'Splits the list into apps.'], ['Create a Trello card', 'Runs only for apps with at least 100 reviews.']],
    setup: [MAKE_IMPORT, MAKE_TOKEN, ['Choose the keyword', 'Change <code>email marketing</code> in the request body.'], ['Add Trello', 'Create an API key and a token in the Trello Power-Up admin page. Put both in the Authorization header of the last module and enter the ID of the target list.'], ['Run once', 'Check the cards. Change the review limit in the filter between the last two modules if you want more or fewer.']],
    sample: { label: 'Request body in the first module', body: true },
    cost: '20 apps cost about $0.10.', limits: ['Trello does not check for duplicates, so a second run with the same keyword creates the same cards again. Run it once per keyword.', MAKE_SAFE, LAWFUL, MAKE_UNTESTED],
    list: ['Shopify app vendor contact list', `${DATALABS}/datasets/shopify-app-vendors-contact-list`],
  },
  {
    slug: 'make-company-website-leads-google-sheets', tool: 'Make', actors: ['schema-org-business-lead-extractor'], title: 'Make.com Blueprint: Company Website Leads to Google Sheets',
    desc: 'Free Make.com blueprint that reads phone numbers and addresses from company websites and adds them as rows in Google Sheets.',
    lead: 'Read the phone and address that a company publishes on its own website, straight into a sheet.',
    why: ['Chains often list every branch in schema.org data, each with its own phone and address. One website can therefore give you a full branch list.', 'The scenario keeps only records with a phone number, and a small script in your own sheet stores phone numbers as text so the leading plus sign survives.'],
    flow: [['Run the Actor', 'Reads up to ten pages on each website.'], ['Each business', 'Splits the result into businesses.'], ['Add a row to Google Sheets', 'Runs only for records with a phone number.']],
    setup: [MAKE_IMPORT, MAKE_TOKEN, ['List the websites', 'Edit the addresses in the request body of the first module.'], SHEET_SCRIPT, ['Connect and run', 'In the last module, replace <code>YOUR_APPS_SCRIPT_URL</code> with the web app address and enter the same secret. Rows appear in a tab named Leads.']],
    sample: { label: 'Google Apps Script for your sheet', code: APPS_SCRIPT, copy: true },
    cost: '25 records cost about $0.10.', limits: ['Running the scenario twice on the same website adds the rows twice.', 'Sites without schema.org data return nothing.', MAKE_SAFE, LAWFUL, MAKE_UNTESTED],
    list: ['ready lists of US clinics and contractors from official sources', `${DATALABS}/#lists`],
  },
  {
    slug: 'claude-desktop-mcp-competitor-pricing', tool: 'Claude Desktop', actors: ['saas-pricing-plan-monitor', 'shopify-b2b-catalog-monitor'], title: 'Claude Desktop MCP Config for Competitor Pricing Research',
    desc: 'Copy a ready Claude Desktop MCP config that lets Claude read SaaS pricing pages and Shopify catalogs. macOS setup, prompts and costs.',
    lead: 'Ask Claude to compare competitor prices and have it read the live pages instead of guessing.',
    why: ['Without a data source, Claude answers pricing questions from memory, and prices go out of date. This configuration gives it tools that read the current pricing pages and catalogs.', 'The server runs on your own computer and sends your token only to Apify.'],
    flow: [['saas_pricing', 'Plans and prices from pricing pages.'], ['shopify_catalog', 'Products, prices and discounts from Shopify stores.'], ['get_run_results', 'Reads a finished run again without paying twice.']],
    setup: [['Install the basics', 'You need <a href="https://nodejs.org">Node.js 20 or newer</a> and Git.'], ['Open the config file', 'In Claude Desktop, choose <b>Settings > Developer > Edit Config</b>. On a Mac the file is <code>~/Library/Application Support/Claude/claude_desktop_config.json</code>.'], ['Paste the configuration', `Copy it from this page. If the file already has an <code>mcpServers</code> section, add only the <code>maor-datalabs</code> part to it. Replace <code>YOUR_APIFY_TOKEN</code> with your ${TOKEN}.`], ['Restart and test', 'Quit Claude Desktop completely, open it again and try the first prompt below.']],
    sample: { label: 'Prompts to try', code: 'Compare the pricing plans of https://linear.app/pricing and https://resend.com/pricing in a table.\n\nList the 10 most discounted products on allbirds.com, with the old and new price.\n\nWhich of these three pricing pages offers a free trial, and for how long?' },
    cost: 'Comparing three pricing pages costs about $0.015. One call can never charge more than $0.50 unless you raise the limit.', limits: ['On Windows, use the <a href="../claude-desktop-mcp-windows-lead-research/">Windows configuration</a>.', 'The first start takes longer, because npx downloads the server.', 'Claude can still misread a result. Open the source page before you act on a price.'],
  },
  {
    slug: 'claude-desktop-mcp-windows-lead-research', tool: 'Claude Desktop', actors: ['shopify-app-store-vendor-leads', 'schema-org-business-lead-extractor'], title: 'Claude Desktop MCP Config for Windows: B2B Lead Research',
    desc: 'Windows-ready Claude Desktop MCP config for B2B lead research: Shopify app vendors and business details from company websites.',
    lead: 'A configuration that starts correctly on Windows and lets Claude build small, sourced lead lists.',
    why: ['Many MCP examples fail on Windows because <code>npx</code> is a script there and cannot always be started directly. This version starts it through <code>cmd /c</code>.', 'For lead research, it helps that every row keeps the page it came from. You can ask Claude to show the source next to each contact.'],
    flow: [['shopify_app_vendors', 'Developers in the Shopify App Store, with ratings and support addresses.'], ['business_leads', 'Phone, address and social profiles that a company publishes about itself.'], ['get_run_results', 'Reads the next page of a long result.']],
    setup: [['Install the basics', 'You need <a href="https://nodejs.org">Node.js 20 or newer</a> and <a href="https://git-scm.com/download/win">Git for Windows</a>.'], ['Open the config file', 'In Claude Desktop, choose <b>Settings > Developer > Edit Config</b>. The file is <code>%APPDATA%\\Claude\\claude_desktop_config.json</code>.'], ['Paste the configuration', `Copy it from this page and replace <code>YOUR_APIFY_TOKEN</code> with your ${TOKEN}. If the file already lists other servers, add only the <code>maor-datalabs</code> part.`], ['Restart and test', 'Quit Claude Desktop from the icon near the clock, not only by closing the window. Then open it again.']],
    sample: { label: 'Prompts to try', code: 'Find 20 Shopify apps for product reviews. Show developer, website, rating and review count.\n\nGet the phone number and address that these three company websites publish, with the source page for each.\n\nFrom that list, which vendors have more than 500 reviews and a free plan?' },
    cost: '20 app vendors cost about $0.10. Business records are $0.004 each.', limits: ['If the server does not appear, run <code>node -v</code> and <code>git --version</code> in a terminal. Both must answer.', LAWFUL],
    list: ['Shopify app vendor contact list', `${DATALABS}/datasets/shopify-app-vendors-contact-list`],
  },
  {
    slug: 'cursor-mcp-ecommerce-catalog-data', tool: 'Cursor', actors: ['shopify-b2b-catalog-monitor', 'woocommerce-store-api-extractor'], title: 'Cursor MCP Config for Shopify and WooCommerce Catalog Data',
    desc: 'Copy a Cursor MCP config that brings live Shopify and WooCommerce product data into the editor, for fixtures, imports and price tools.',
    lead: 'Give Cursor real product data while you build an import, a feed or a price comparison.',
    why: ['Invented test data hides the hard parts: missing compare-at prices, long variant lists, titles with quotation marks. With this server, Cursor can fetch a few real products and write code against their true shape.', 'The configuration goes in your personal Cursor settings and works in every project.'],
    flow: [['shopify_catalog', 'Products or single variants from Shopify stores.'], ['woocommerce_catalog', 'Products, sale flags and stock from WooCommerce stores.'], ['get_run_results', 'Reads an earlier result again without a new charge from the Actor.']],
    setup: [['Install the basics', 'You need <a href="https://nodejs.org">Node.js 20 or newer</a> and Git.'], ['Open the config file', 'Create or open <code>~/.cursor/mcp.json</code>.'], ['Paste the configuration', `Copy it from this page and replace <code>YOUR_APIFY_TOKEN</code> with your ${TOKEN}.`], ['Check the server', 'Open the MCP section in Cursor settings and confirm that <b>maor-datalabs</b> is on and lists six tools.']],
    sample: { label: 'Prompts to try', code: 'Fetch 5 products from allbirds.com and write a TypeScript type that fits all of them.\n\nGet 5 WooCommerce products from woocommerce.com and save them as a test fixture.\n\nWrite a function that maps both shapes to one Product type, and test it on the data you fetched.' },
    cost: 'Five products cost about $0.01. This configuration caps each call at $0.25.', limits: ['On Windows, if the server does not start, use <code>"command": "cmd"</code> and put <code>"/c", "npx"</code> before <code>"-y"</code> in the arguments.', 'Real product data belongs to the store. Do not publish fixtures that hold its descriptions or images.'],
    list: ['Shopify Plus merchant list', `${DATALABS}/datasets/shopify-plus-b2b-merchant-list`],
  },
  {
    slug: 'cursor-mcp-team-project-env-token', tool: 'Cursor', actors: ['saas-pricing-plan-monitor', 'schema-org-business-lead-extractor'], title: 'Cursor MCP Config for Teams: Keep the API Token out of Git',
    desc: 'A Cursor project MCP config you can commit: the Apify token comes from an environment variable, so no secret reaches your repository.',
    lead: 'Share one MCP setup with the whole team without sharing anyone\'s token.',
    why: ['A project file is the easy way to give everyone the same tools, and also an easy way to leak a key. Here the file holds only the name of an environment variable. Each developer sets their own value.', 'It also means that every person\'s runs are billed to their own Apify account, with a cap on each call.'],
    flow: [['saas_pricing', 'Pricing pages as structured plans.'], ['business_leads', 'Business details from company websites.'], ['All six tools', 'The configuration loads the full server. Switch off what you do not need in Cursor.']],
    setup: [['Set the variable', `Each developer creates an ${TOKEN} and sets it as <code>APIFY_TOKEN</code> in their system or shell profile.`], ['Add the project file', 'Save the configuration as <code>.cursor/mcp.json</code> in the root of the repository.'], ['Commit it', 'The file is safe to commit as it is, because <code>${env:APIFY_TOKEN}</code> is a reference and not a value.'], ['Restart Cursor', 'Cursor reads the variable when it starts. Open it again after you set the variable, then check the MCP section in settings.']],
    sample: { label: 'Prompts to try', code: 'Read the pricing page at https://resend.com/pricing and draft a comparison table for our own pricing page.\n\nGet the address and phone that our website publishes in schema.org data, and tell me what is missing.' },
    cost: 'A pricing page costs $0.005. This configuration caps each call at $0.25.', limits: ['If you start Cursor from the dock or the start menu, it may not see variables that are set only in a terminal profile.', 'Never replace the reference with a real token in a file that Git tracks.'],
  },
  {
    slug: 'claude-code-mcp-low-budget', tool: 'Claude Code', actors: ['shopify-b2b-catalog-monitor', 'saas-pricing-plan-monitor'], title: 'Claude Code MCP Config with a 10 Cent Cost Cap',
    desc: 'A .mcp.json for Claude Code that caps every data call at $0.10 and reads the Apify token from an environment variable. Copy and commit.',
    lead: 'Let an agent collect data on its own, with a hard limit on what one call can cost.',
    why: ['An agent that works through a long task may call a paid tool many times. This configuration sends a limit of $0.10 with every call, and Apify stops the run when it is reached.', 'The same JSON format works in Claude Desktop, Cursor and Claude Code. Only the way each app reads environment variables differs, which is why this one has its own file.'],
    flow: [['APIFY_MAX_CHARGE_USD', 'Caps each call. At $0.10 that is up to 50 products or 20 pricing pages.'], ['APIFY_TOKEN', 'Read from your environment when Claude Code starts.'], ['All six tools', 'Catalogs, pricing pages, business details, app vendors and earlier results.']],
    setup: [['Set the variable', `Create an ${TOKEN} and set it as <code>APIFY_TOKEN</code> in your shell profile.`], ['Add the project file', 'Save the configuration as <code>.mcp.json</code> in the root of your project.'], ['Approve the server', 'Start Claude Code in the project. It asks before it uses a server from a project file.'], ['Check it', 'Run <code>/mcp</code> and confirm that <b>maor-datalabs</b> is connected.']],
    sample: { label: 'Prompts to try', code: 'Read the pricing pages listed in competitors.txt and write pricing.md with one table per vendor.\n\nFetch 20 discounted products from allbirds.com and save them as data/products.json.' },
    cost: 'The limit is per call, not per day. Ten calls can cost up to $1.', limits: ['For a limit on the whole account, set a monthly usage limit in Apify billing.', 'When a run stops at the limit, you get the results collected so far.'],
  },
];
export const CALCULATOR = CALC;
