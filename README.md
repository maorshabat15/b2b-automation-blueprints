# B2B automation blueprints

15 free JSON files for developers and automation agencies: competitor prices, SaaS pricing changes and business leads.

**Site with setup guides: https://maorshabat15.github.io/b2b-automation-blueprints/**

Every file calls the public Apify Actors of [Maor Data Labs](https://apify.com/maor-data-labs) with your own Apify token. You pay Apify for the results you collect, from $0.002 each (checked 24 December 2026).

See what the data looks like first: [free samples in your browser](https://maorshabat15.github.io/samples/).

## n8n workflows

| File | What it does |
| --- | --- |
| [Shopify competitor price alert](blueprints/n8n-shopify-competitor-price-alert.json) | Posts price changes to Slack or Telegram |
| [WooCommerce catalog diff](blueprints/n8n-woocommerce-catalog-diff-google-sheets.json) | Logs new products, price moves and stock changes in Google Sheets |
| [SaaS pricing change monitor](blueprints/n8n-saas-pricing-change-monitor.json) | Reports added, removed and repriced plans |
| [Shopify App Store vendor leads](blueprints/n8n-shopify-app-store-vendor-leads.json) | Finds app vendors and enriches them from their websites |
| [Schema.org local business leads](blueprints/n8n-schema-org-local-business-leads.json) | Turns a list of websites into phones and addresses |

## Make.com blueprints

| File | What it does |
| --- | --- |
| [Shopify price changes](blueprints/make-shopify-price-changes-slack.json) | Slack message per price change |
| [WooCommerce sale alerts](blueprints/make-woocommerce-sale-alerts-telegram.json) | Telegram message per item on sale |
| [SaaS pricing history](blueprints/make-saas-pricing-history-google-sheets.json) | One dated row per plan in Google Sheets |
| [Shopify app vendors](blueprints/make-shopify-app-vendors-trello.json) | Trello card per established app |
| [Company website leads](blueprints/make-company-website-leads-google-sheets.json) | Phones and addresses in Google Sheets |

## MCP configurations

These run [maor-datalabs-mcp](https://github.com/maorshabat15/maor-datalabs-mcp).

| File | For |
| --- | --- |
| [Competitor pricing](blueprints/claude-desktop-mcp-competitor-pricing.json) | Claude Desktop on macOS |
| [Lead research](blueprints/claude-desktop-mcp-windows-lead-research.json) | Claude Desktop on Windows |
| [Catalog data](blueprints/cursor-mcp-ecommerce-catalog-data.json) | Cursor, personal settings |
| [Team project](blueprints/cursor-mcp-team-project-env-token.json) | Cursor, token from an environment variable |
| [Low budget](blueprints/claude-code-mcp-low-budget.json) | Claude Code, at most $0.10 per call |

## What is tested

- The five n8n files are imported into n8n 2.50.20 and run there on every push, with test data in place of Apify, Google Sheets, Slack and Telegram.
- Each MCP configuration is started and must list six tools.
- The Make files pass structure checks. They have not been run inside a Make account, so run each once by hand first.

## Development

The JSON files are generated from `src/blueprints.mjs`. There are no dependencies.

```bash
npm run build      # writes blueprints/ and dist/
npm test
npm run scan       # looks for keys, tokens and local paths
npm run check:mcp  # starts the MCP server with each configuration
```

## Related

- [B2B automation cost calculator](https://roi-calc-il.netlify.app)
- [Maor DataLabs](https://maor-datalabs.netlify.app): finished B2B lists from official and public sources

You are responsible for using contact details lawfully, including privacy and anti-spam rules. MIT license.
