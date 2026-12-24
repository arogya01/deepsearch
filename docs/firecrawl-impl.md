# Reading pages with Firecrawl

[The research loop](../src/run-agent-loop.ts) uses Serper to discover pages. When the model supplies URLs to read, it passes each URL to [performWebScrape](../src/server/search/web-scraper.ts). The server reads `FIRECRAWL_API_KEY` from the environment and requests Markdown and HTML. Keep the key on the server.

For each successful result with Markdown, [summarizeURL](../src/summarize-url.ts) extracts information relevant to the question. The loop saves the URL and summary in its working context. It skips failed pages and can answer from partial evidence. An answer can therefore cite fewer sources than you expected.

## Check a local run

1. Follow the [setup guide](../README.md#local-setup) with a new Firecrawl key.
2. Ask a question that requires reading a public reference page. A search alone may be sufficient, so check the server output for a scrape before diagnosing a missing request.
3. Compare the answer with the original page. If a page is missing, check provider access, available credits, the returned Markdown and the summarization step.

The chat limit counts incoming questions. Each question can trigger multiple billable searches, page reads and model calls. Keep private URLs and confidential data out of queries, logs and traces.
