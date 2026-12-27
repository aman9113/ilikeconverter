# i Like Converter
Hey Everyone, The software is undertesting. We will take this Web App live by 15th January 2026. The live link is  https://san-impose-para-motivated.trycloudflare.com/. You can give me a feedback below. Thanks 

Online PDF toolkit built with Next.js 16. It has 34 tools: merge, split, compress, convert, edit, sign, protect, OCR, AI summaries and more.

## How the tools run

| Where | Tools | Needs |
| --- | --- | --- |
| In the visitor's browser (files never leave the device) | Merge, Split, Remove/Extract pages, Organize, Rotate, Compress, Repair, JPG to PDF, Scan to PDF, PDF to JPG, Page numbers, Watermark, Crop, Protect, Unlock, Forms, Edit, Sign, Redact, Compare, PDF to Markdown, PDF to Excel, OCR | Nothing extra |
| On your server, with LibreOffice | Word/PowerPoint/Excel/HTML to PDF, PDF to Word/PowerPoint, PDF to PDF/A | LibreOffice installed on the server |
| On your server, with the Claude API | AI Summarizer, Translate PDF | An Anthropic API key |

OCR downloads its language data (about 10 to 20 MB per language) from the jsDelivr CDN the first time a visitor uses it.

## Run it locally

1. Install [Node.js](https://nodejs.org) 20.9 or newer.
2. Install [LibreOffice](https://www.libreoffice.org/download/) for the Office converters. The app finds it in the default install folder; otherwise set `LIBREOFFICE_PATH`.
3. Install dependencies (this also copies the PDF.js worker into `public/`):

   ```bash
   npm install
   ```

4. For the AI tools, copy `.env.example` to `.env.local` and set `ANTHROPIC_API_KEY`. Create a key in the [Claude Console](https://platform.claude.com) under Settings > API keys. When working on your own machine you can instead sign in with the Anthropic CLI:

   ```bash
   ant auth login   # or set ANTHROPIC_API_KEY, ant CLI: https://platform.claude.com/docs/en/cli-sdks-libraries/cli/quickstart
   ```

5. Start the app:

   ```bash
   npm run dev        # development, http://localhost:3000
   # or
   npm run build && npm start   # production build
   ```

Check your work with `npm run lint` and `npx tsc --noEmit`.

## Managing website content

The Supabase-backed admin CMS lets you edit the About page, create and publish
blog posts, and change tool descriptions and SEO content. Follow
[the CMS setup guide](./supabase/README.md) to create the database and admin
login, then open `/admin/login`.

## Deploying

The browser tools work on any host. The Office converters need LibreOffice on the server, and they and the AI tools need a long-running Node server. That means a VPS or a Docker host, not serverless hosting such as Vercel functions.

With Docker:

```bash
docker build -t ilikeconverter .
docker run -p 3000:3000 -e ANTHROPIC_API_KEY=your-key ilikeconverter
```

Before going live:

- **Rate limits** are kept in memory, so they only work with one server instance. For several instances, move them to a shared store such as Redis (`src/lib/server/rate-limit.ts`).
- **HTML to PDF** renders whatever HTML is uploaded. LibreOffice may fetch images or stylesheets the page links to, including addresses inside your network. Run the converter where it can't reach internal services, or block outgoing traffic from the container.
- **Data retention**: the default model, Claude Opus 5.6, needs 30-day data retention on your Anthropic organization. The privacy page says documents sent to the AI tools may be kept for up to 30 days.
- Put the site behind HTTPS. Check the contact emails on the Contact, Privacy and Terms pages.

## Project layout

- `src/app/tools/<slug>/page.tsx`: one page per tool
- `src/components/tools/`: the tool UIs
- `src/components/tool-ui.tsx`: shared upload, progress and download parts
- `src/lib/pdf-utils.ts`, `src/lib/pdfjs.ts`: PDF helpers (pdf-lib and PDF.js)
- `src/app/api/convert/route.ts`, `src/lib/server/libreoffice.ts`: Office conversions
- `src/app/api/ai/route.ts`: AI summary and translation
- `src/data/tools.ts`: tool names, descriptions and categories
