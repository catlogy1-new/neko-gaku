import { defineConfig } from "tinacms";
import PortfolioGalleryField from "./components/PortfolioGalleryField";
import BlogBodyPasteField from "./components/BlogBodyPasteField";
import PortfolioParagraphsField from "./components/PortfolioParagraphsField";

// Your hosting provider likely exposes this as an environment variable
const branch =
  process.env.NEXT_PUBLIC_TINA_BRANCH ||
  process.env.GITHUB_BRANCH ||
  process.env.VERCEL_GIT_COMMIT_REF ||
  process.env.HEAD ||
  "main";

export default defineConfig({

  // Restore the file picker for the TinaCMS Media Manager Upload button.
  cmsCallback: (cms) => {
    if (typeof document !== "undefined") {
      const win = window as Window & {
        __nekogakuMediaUploadFix?: boolean;
      };

      if (!win.__nekogakuMediaUploadFix) {
        win.__nekogakuMediaUploadFix = true;

        document.addEventListener("click", (event) => {
          if (!(event.target instanceof Element)) return;

          const button = event.target.closest("button");
          if (!button || button.textContent?.trim() !== "Upload") return;

          const inputs = document.querySelectorAll<HTMLInputElement>(
            'input[type="file"]'
          );

          if (inputs.length !== 1) return;

          event.preventDefault();
          event.stopImmediatePropagation();

          inputs[0].value = "";
          inputs[0].click();
        }, true);
      }

    }


    // NEKOGAKU_BLOG_LIST_WIDTH_20261221
    // Keep the Blog collection list compact across SPA navigation.
    if (typeof document !== "undefined") {
      const win = window as Window & {
        __nekogakuBlogListObserver?: MutationObserver;
      };

      const styleId = "nekogaku-blog-list-width";

      if (!document.getElementById(styleId)) {
        const style = document.createElement("style");
        style.id = styleId;
        style.textContent = `
          html.nekogaku-blog-list-width table {
            width: 100% !important;
            max-width: 100% !important;
            min-width: 0 !important;
            table-layout: fixed !important;
          }

          html.nekogaku-blog-list-width table tr > :is(th, td) {
            box-sizing: border-box !important;
            min-width: 0 !important;
          }

          html.nekogaku-blog-list-width table tr > :first-child {
            width: 47% !important;
          }

          html.nekogaku-blog-list-width table tr > :nth-child(2) {
            width: 27% !important;
          }

          html.nekogaku-blog-list-width table tr > :nth-child(3) {
            width: 8% !important;
          }

          html.nekogaku-blog-list-width table tr > :nth-child(4) {
            width: 8% !important;
          }

          html.nekogaku-blog-list-width table tr > :nth-child(5) {
            width: 10% !important;
          }

          html.nekogaku-blog-list-width table td:nth-child(-n+2),
          html.nekogaku-blog-list-width table td:nth-child(-n+2) * {
            min-width: 0 !important;
            max-width: 100% !important;
            white-space: normal !important;
            overflow-wrap: anywhere !important;
            word-break: break-word !important;
            flex-shrink: 1 !important;
            line-height: 1.4 !important;
          }

          html.nekogaku-blog-list-width table tr > :last-child:not(:first-child):not(:nth-child(2)) {
            min-width: 72px !important;
          }

          html.nekogaku-blog-list-width [role="table"] {
            width: 100% !important;
            max-width: 100% !important;
            min-width: 0 !important;
          }

          html.nekogaku-blog-list-width [role="row"] > [role="cell"]:nth-child(-n+2),
          html.nekogaku-blog-list-width [role="row"] > [role="cell"]:nth-child(-n+2) * {
            min-width: 0 !important;
            max-width: 100% !important;
            white-space: normal !important;
            overflow-wrap: anywhere !important;
            word-break: break-word !important;
          }
        `;
        document.head.appendChild(style);
      }

      if (!win.__nekogakuBlogListObserver) {
        const syncBlogListWidth = () => {
          document.documentElement.classList.toggle(
            "nekogaku-blog-list-width",
            window.location.hash.startsWith("#/collections/blog/")
          );
        };

        window.addEventListener("hashchange", syncBlogListWidth);
        window.addEventListener("popstate", syncBlogListWidth);

        const observer = new MutationObserver(syncBlogListWidth);
        observer.observe(document.body ?? document.documentElement, {
          childList: true,
          subtree: true,
        });

        win.__nekogakuBlogListObserver = observer;
        syncBlogListWidth();
      }
    }

    return cms;
  },

  branch,

  // Get this from tina.io
  clientId: process.env.NEXT_PUBLIC_TINA_CLIENT_ID,
  // Get this from tina.io
  token: process.env.TINA_TOKEN,

  build: {
    outputFolder: "admin",
    publicFolder: "public",
  },
  // Uncomment to allow cross-origin requests from non-localhost origins
  // during local development (e.g. GitHub Codespaces, Gitpod, Docker).
  // Use 'private' to allow all private-network IPs (WSL2, Docker, etc.)
  // server: {
  //   allowedOrigins: ['https://your-codespace.github.dev'],
  // },
  media: {
    tina: {
      mediaRoot: "",
      publicFolder: "public",
    },
  },
  // See docs on content modeling for more info on how to setup new content models: https://tina.io/docs/r/content-modelling-collections/
  schema: {
    collections: [
      {
        name: "support",
        label: "Support",
        path: "src/content",
        format: "mdx",
        match: {
          include: "support",
        },
        ui: {
          allowedActions: {
            create: false,
            delete: false,
            createNestedFolder: false,
          },
        },
        fields: [
          {
            type: "string",
            name: "title",
            label: "Page Title",
            required: true,
          },
          {
            type: "string",
            name: "description",
            label: "SEO Description",
            required: true,
            ui: { component: "textarea" },
          },
          {
            type: "datetime",
            name: "date",
            label: "Date",
            required: true,
          },
          {
            type: "string",
            name: "introduction",
            label: "Introduction",
            required: true,
            ui: { component: "textarea" },
          },
          {
            type: "string",
            name: "addictionNote",
            label: "Addiction Section Note",
            required: true,
            ui: { component: "textarea" },
          },
          {
            type: "string",
            name: "safetyIntroduction",
            label: "Safety Section Introduction",
            required: true,
            ui: { component: "textarea" },
          },
          {
            type: "string",
            name: "afterword",
            label: "Afterword",
            required: true,
            ui: { component: "textarea" },
          },
          {
            type: "object",
            name: "resources",
            label: "Support Resources",
            list: true,
            ui: {
              itemProps: (item) => ({
                label: item?.name || "Resource",
              }),
            },
            fields: [
              {
                type: "string",
                name: "category",
                label: "Category",
                required: true,
                options: [
                  { label: "Addiction", value: "addiction" },
                  { label: "Safety / Protection", value: "safety" },
                ],
              },
              {
                type: "string",
                name: "region",
                label: "Region",
                required: true,
                options: [
                  { label: "United States", value: "US" },
                  { label: "Japan", value: "JP" },
                ],
              },
              {
                type: "string",
                name: "name",
                label: "Resource Name",
                required: true,
              },
              {
                type: "string",
                name: "description",
                label: "Description",
                required: true,
                ui: { component: "textarea" },
              },
              {
                type: "string",
                name: "url",
                label: "Official URL",
                required: true,
              },
            ],
          },
        ],
      },
    {
      name: "about",
      label: "About",
      path: "src/content",
      format: "mdx",
      match: {
        include: "about",
      },
      ui: {
        allowedActions: {
          create: false,
          delete: false,
          createNestedFolder: false,
        },
      },
      fields: [
        {
          type: "string",
          name: "profileLead",
          label: "PROFILE - Introduction",
          ui: { component: "textarea" },
        },
        {
          type: "string",
          name: "profileEnglish",
          label: "PROFILE - English",
          ui: { component: "textarea" },
        },
        {
          type: "string",
          name: "profileJapanese",
          label: "PROFILE - Japanese",
          ui: { component: "textarea" },
        },
        {
          type: "string",
          name: "profileName",
          label: "PROFILE - Name",
        },
        {
          type: "string",
          name: "profileAlias",
          label: "PROFILE - Alias",
        },
        {
          type: "string",
          name: "profileField",
          label: "PROFILE - Field",
        },
        {
          type: "string",
          name: "profileLocation",
          label: "PROFILE - Location",
        },
        {
          type: "string",
          name: "profileStatus",
          label: "PROFILE - Status",
        },
        {
          type: "string",
          name: "statementEnglish",
          label: "STATEMENT - English paragraphs",
          ui: { component: "textarea" },
        },
        {
          type: "string",
          name: "statementJapanese",
          label: "STATEMENT - Japanese paragraphs",
          ui: { component: "textarea" },
        },
        {
          type: "string",
          name: "title",
          label: "Title",
          isTitle: true,
          required: true,
        },
        {
          type: "string",
          name: "description",
          label: "Description",
        },
        {
          type: "string",
          name: "date",
          label: "Date",
        },
        {
          type: "rich-text",
          name: "body",
          label: "About Body",
          isBody: true,
        },
      ],
    },
      {
        name: "pulse",
        ui: {
          router: async ({ document }) => {
            const relativePath = document._sys.relativePath;
            if (!/^[a-zA-Z0-9_-]+\.mdx$/.test(relativePath)) return undefined;

            const marker = '/tina-island/pulse-body?' +
              new URLSearchParams({ path: relativePath }).toString();

            const pending = ['/vibe/'];
            const visited = new Set<string>();

            try {
              while (pending.length > 0 && visited.size < 100) {
                const route = pending.shift()!;
                if (visited.has(route)) continue;
                visited.add(route);

                const response = await fetch(route, { cache: 'no-store' });
                if (!response.ok) continue;

                const html = await response.text();
                const page = new DOMParser().parseFromString(html, 'text/html');

                const found = Array.from(
                  page.querySelectorAll('[data-tina-island]')
                ).some(
                  element => element.getAttribute('data-tina-island') === marker
                );

                if (found) return route;

                for (const link of Array.from(page.querySelectorAll('a[href]'))) {
                  const href = link.getAttribute('href') ?? '';
                  if (/^\/vibe\/page\/\d+\/?$/.test(href)) {
                    const next = href.replace(/\/$/, '') + '/';
                    if (!visited.has(next) && !pending.includes(next)) {
                      pending.push(next);
                    }
                  }
                }
              }
            } catch {
              return undefined;
            }

            return undefined;
          },
        },
        label: "Pulse",
        path: "src/content/vibe",
        format: "mdx",
        fields: [
          {
            type: "string",
            name: "title",
            label: "Title",
          },
          {
            type: "datetime",
            name: "date",
            label: "Date",
            required: true,
          },
          {
            type: "datetime",
            name: "updatedDate",
            label: "Updated Date",
            ui: { component: "hidden" },
          },
          {
            type: "boolean",
            name: "draft",
            label: "Draft",
          },
          {
            type: "string",
            name: "type",
            label: "Type",
            options: ["text", "photo", "quote", "code", "mixed"],
          },
          {
            type: "string",
            name: "mood",
            label: "Mood",
          },
          {
            type: "string",
            name: "location",
            label: "Location",
            ui: { component: "hidden" },
          },
          {
            type: "image",
            name: "images",
            label: "Images",
            ui: { component: "hidden" },
            list: true,
          },
          {
            type: "string",
            name: "tags",
            label: "Tags",
            list: true,
          },
          {
            type: "string",
            name: "align",
            label: "Alignment",
            options: ["left", "right", "center"],
          },
          {
            type: "string",
            name: "size",
            label: "Size",
            options: ["sm", "md", "lg"],
          },
          {
            type: "rich-text",
            name: "body",
            label: "Pulse Body",
            isBody: true,
          },
        ],
      },
      {
        name: "media",
        label: "Media",
        path: "src/content/media",
        format: "mdx",
        ui: {
          router: async ({ document }) => {
            const relativePath = document._sys.relativePath;
            if (!/^[a-zA-Z0-9_-]+\.mdx$/.test(relativePath)) return undefined;

            // Open the review page when its Tina island matches this document.
            const reviewSlug = relativePath
              .replace(/\.mdx$/i, '')
              .toLowerCase();

            const reviewRoute = `/media/${reviewSlug}/`;
            const reviewMarker = '/tina-island/media-review-body?' +
              new URLSearchParams({ path: relativePath }).toString();

            try {
              const response = await fetch(reviewRoute, {
                cache: 'no-store',
              });

              if (response.ok) {
                const html = await response.text();
                const page = new DOMParser().parseFromString(
                  html, 'text/html'
                );

                const found = Array.from(
                  page.querySelectorAll('[data-tina-island]')
                ).some(
                  element =>
                    element.getAttribute('data-tina-island') === reviewMarker
                );

                if (found) return reviewRoute;
              }
            } catch {
              // Fall back to the existing Media list router.
            }

            const marker = '/tina-island/media-card?' +
              new URLSearchParams({ path: relativePath }).toString();

            const pending = ['/media/'];
            const visited = new Set<string>();

            try {
              while (pending.length > 0 && visited.size < 100) {
                const route = pending.shift()!;
                if (visited.has(route)) continue;
                visited.add(route);

                const response = await fetch(route, { cache: 'no-store' });
                if (!response.ok) continue;

                const html = await response.text();
                const page = new DOMParser().parseFromString(html, 'text/html');

                const found = Array.from(
                  page.querySelectorAll('[data-tina-island]')
                ).some(
                  element => element.getAttribute('data-tina-island') === marker
                );

                if (found) return route;

                for (const link of Array.from(page.querySelectorAll('a[href]'))) {
                  const href = link.getAttribute('href') ?? '';
                  if (/^\/media\/(books|films|music)\/\d+\/?$/.test(href)) {
                    const next = href.replace(/\/$/, '') + '/';
                    if (!visited.has(next) && !pending.includes(next)) {
                      pending.push(next);
                    }
                  }
                }
              }
            } catch {
              return undefined;
            }

            return undefined;
          },
          allowedActions: {
            create: true,
            delete: true,
            createNestedFolder: false,
          },
        },
        fields: [
          {
            type: "string",
            name: "title",
            label: "Title",
          },
          {
            type: "string",
            name: "description",
            label: "Description",
          },
          {
            type: "string",
            name: "creator",
            label: "Creator",
          },
          {
            type: "string",
            name: "type",
            label: "Media Type",
            options: ["book", "film", "series", "album", "podcast"],
          },
          {
            type: "string",
            name: "status",
            label: "Status",
            options: ["completed", "in-progress", "planned", "abandoned"],
          },
          {
            type: "datetime",
            name: "completedAt",
            label: "Completed At",
          },
          {
            type: "boolean",
            name: "draft",
            label: "Draft",
          },
          {
            type: "image",
            name: "cover",
            label: "Cover",
          },
          {
            type: "string",
            name: "coverAspect",
            label: "Cover Aspect",
            options: ["portrait", "landscape", "square", "wide"],
          },
          {
            type: "number",
            name: "rating",
            label: "Rating",
          },
          {
            type: "boolean",
            name: "review",
            label: "Review",
          },
          {
            type: "string",
            name: "tags",
            label: "Tags",
            list: true,
          },
          {
            type: "string",
            name: "externalUrl",
            label: "External URL",
          },
          {
            type: "rich-text",
            name: "body",
            label: "Review Body",
            isBody: true,
          },
        ],
      },
        {
          name: 'project',
          label: 'Portfolio',
          path: 'src/content/projects',
          format: 'md',

          ui: {
            allowedActions: {
              create: true,
              delete: true,
              createNestedFolder: false,
            },
            beforeSubmit: async ({ values }) => ({
              ...values,
              updatedDate: new Date().toISOString(),
            }),
            router: async ({ document }) => {
              const relativePath = document._sys.relativePath;

              if (relativePath !== 'Photography.md') {
                return undefined;
              }

              const route = '/projects/';

              try {
                const response = await fetch(route, {
                  cache: 'no-store',
                });

                if (!response.ok) {
                  return undefined;
                }

                const html = await response.text();

                const page = new DOMParser().parseFromString(
                  html,
                  'text/html',
                );

                const marker = '/tina-island/portfolio-gallery';

                const hasPortfolioIsland = Array.from(
                  page.querySelectorAll('[data-tina-island]'),
                ).some(
                  (element) =>
                    element.getAttribute('data-tina-island') === marker,
                );

                return hasPortfolioIsland ? route : undefined;
              } catch {
                return undefined;
              }
            },
          },

          fields: [
            {
              type: 'string',
              name: 'title',
              label: 'Title',
              isTitle: true,
              required: true,
            },

            {
              type: 'string',
              name: 'description',
              label: 'Description',
              required: true,
              ui: {
                component: 'textarea',
              },
            },

            {
              type: 'datetime',
              name: 'date',
              label: 'Date',
              required: true,
            },
            {
              type: 'datetime',
              name: 'updatedDate',
              label: 'Updated Date',
              ui: { component: 'hidden' },
            },

            {
              type: 'boolean',
              name: 'draft',
              label: 'Draft',
            },

            {
              type: 'image',
              name: 'heroImage',
              label: 'Hero Image',
            },

            {
              type: 'object',
              name: 'galleryImages',
              label: 'Gallery Images',
              list: true,
              ui: {
                component: PortfolioGalleryField,
                defaultItem: () => ({
                  src: '',
                  title: '',
                  alt: '',
                }),
                itemProps: (item) => ({
                  label: item?.title || 'Gallery Image',
                }),
              },
              fields: [
                {
                  type: 'image',
                  name: 'src',
                  label: 'Image',
                  required: true,
                },
                {
                  type: 'string',
                  name: 'title',
                  label: 'Title',
                },
                {
                  type: 'string',
                  name: 'alt',
                  label: 'Alt Text',
                },
              ],
            },

            {
              type: 'object',
              name: 'photographyNote',
              label: 'Photography / Text Below Gallery',
              fields: [
                { type: 'string', name: 'index', label: 'Index' },
                { type: 'string', name: 'year', label: 'Year' },
                { type: 'string', name: 'kicker', label: 'Small Heading' },
                { type: 'string', name: 'title', label: 'Text Title' },
                {
                  type: 'string',
                  name: 'paragraphs',
                  label: 'Paragraphs',
                  list: true,
                  ui: { component: PortfolioParagraphsField },
                },
                { type: 'string', name: 'status', label: 'Footer Text' },
              ],
            },
            {
              type: 'boolean',
              name: 'showHeroImage',
              label: 'Show Hero Image',
            },

            {
              type: 'string',
              name: 'tags',
              label: 'Tags',
              list: true,
            },

            {
              type: 'string',
              name: 'categories',
              label: 'Categories',
              list: true,
            },

            {
              type: 'string',
              name: 'series',
              label: 'Series',
              list: true,
            },

            {
              type: 'boolean',
              name: 'comments',
              label: 'Comments',
            },

            {
              type: 'string',
              name: 'icon',
              label: 'Portfolio Icon',
              options: [
                'github',
                'box',
                'code-2',
                'database',
                'file-code-2',
                'globe-2',
                'layers-3',
                'palette',
                'rocket',
                'sparkles',
                'terminal',
                'wand-sparkles',
              ],
            },

            {
              type: 'string',
              name: 'iconColor',
              label: 'Icon Color',
              description: 'Example: #b7ff00',
            },

            {
              type: 'object',
              name: 'authors',
              label: 'Authors',
              list: true,
              fields: [
                {
                  type: 'string',
                  name: 'name',
                  label: 'Name',
                  required: true,
                },
                {
                  type: 'string',
                  name: 'url',
                  label: 'URL',
                },
              ],
            },

            {
              type: 'object',
              name: 'links',
              label: 'External Links',
              list: true,
              fields: [
                {
                  type: 'string',
                  name: 'label',
                  label: 'Label',
                  required: true,
                },
                {
                  type: 'string',
                  name: 'href',
                  label: 'URL',
                  required: true,
                },
                {
                  type: 'string',
                  name: 'kind',
                  label: 'Type',
                  options: [
                    'github',
                    'website',
                    'platform',
                    'docs',
                    'demo',
                  ],
                },
              ],
            },

            {
              type: 'object',
              name: 'sidebar',
              label: 'Sidebar',
              ui: { component: 'hidden' },
              fields: [
                {
                  type: 'boolean',
                  name: 'enable',
                  label: 'Enable Sidebar',
                },
                {
                  type: 'boolean',
                  name: 'toc',
                  label: 'Table of Contents',
                },
                {
                  type: 'boolean',
                  name: 'relatedPosts',
                  label: 'Related Posts',
                },
              ],
            },

            // NEXUS_PORTFOLIO_YOUTUBE_20261208
            {
              type: 'string',
              name: 'youtubeUrl',
              label: 'YouTube URL',
              description: '任意入力。動画は記事本文の末尾に表示されます。',
            },
            {
              type: 'rich-text',
              name: 'body',
              label: 'Portfolio Body',
              isBody: true,
            },
          ],
        },

      // NEXUS_TINA_BLOG_MD_SAFE_V2
      {
        name: "blog",
        label: "Blog",
        path: "src/content/blog",
        format: "md",
        defaultItem: () => ({
          title: "New Article",
          originalLanguage: "en",
          date: new Date().toISOString().slice(0, 10),
          draft: true,
          comments: false,
        }),
        match: {
          include: "*",
        },
        ui: {
          // Prevent conflicting formatting from blocking Blog saves.
          beforeSubmit: async ({ values }) => {
            const clean = (node: any, inLink = false): any => {
              if (Array.isArray(node))
                return node.map((n) => clean(n, inLink));
              if (!node || typeof node !== "object")
                return node;

              const linked = inLink ||
                node.type === "a" || node.type === "link";
              // Code wins over a conflicting link.
              // Keep the code text; remove only the link wrapper.
              if ((node.type === "a" || node.type === "link") &&
                  Array.isArray(node.children) &&
                  node.children.length === 1 &&
                  node.children[0]?.code === true &&
                  typeof node.children[0]?.text === "string") {
                return clean(node.children[0], false);
              }

              const result = { ...node };

              if (Array.isArray(result.children))
                result.children = result.children.map(
                  (n: any) => clean(n, linked)
                );

              if (result.code === true &&
                  typeof result.text === "string" &&
                  (linked || [
                    "bold", "italic", "strikethrough",
                    "underline", "highlight",
                    "highlightColor", "textColor", "color"
                  ].some((k) => Boolean(result[k])))) {
                delete result.code;
              }
              return result;
            };
            return { ...values, body: clean(values.body) };
          },
          allowedActions: {
            create: true,
            delete: true,
            createNestedFolder: false,
          },
        },
        fields: [
          {
            type: "string",
            name: "originalLanguage",
            label: "原文の言語 / Original Language",
            description: "English: 本文が英語。日本語: 本文が日本語。翻訳は別欄に入力します。",
            options: [
              { label: "English", value: "en" },
              { label: "日本語", value: "ja" },
            ],
            ui: {
              component: "radio-group",
              direction: "horizontal",
              variant: "button",
            },
          },
          {
            type: "string",
            name: "title",
            label: "Title",
            isTitle: true,
            required: true,
          },
          {
            type: "string",
            name: "headerKicker",
            label: "Header Kicker",
            description: "Text above the article title. Leave empty for NOTEBOOK ENTRY.",
          },
          {
            type: "string",
            name: "tocVisibility",
            label: "Table of Contents",
            description: "ON: show the table of contents. OFF: hide it. Unset: use the existing article setting.",
            options: [{ label: "ON", value: "on" }, { label: "OFF", value: "off" }],
          },
          {
            type: "string",
            name: "description",
            label: "Description",
            required: true,
            ui: {
              component: "textarea",
            },
          },
          {
            type: "string",
            name: "date",
            label: "Date (YYYY-MM-DD)",
            required: true,
          },
          {
            type: "boolean",
            name: "draft",
            label: "Draft",
          },
          {
            type: "string",
            name: "tags",
            label: "Tags",
            list: true,
          },
          {
            type: "string",
            name: "categories",
            label: "Categories",
            list: true,
          },
          {
            type: "string",
            name: "series",
            label: "Series",
            list: true,
          },
          {
            type: "boolean",
            name: "comments",
            label: "Comments",
          },
          {
            type: "boolean",
            name: "sticky",
            label: "Sticky",
          },
          {
            type: "image",
            name: "heroImage",
            label: "Hero Image",
            description: "Upload a photo or select an existing image.",
          },
          {
            type: "string",
            name: "heroImagePosition",
            label: "Hero Image Position",
            description: "Choose the image position. Leave unset for Above Kicker.",
            options: [
              { label: "Above Kicker", value: "above-kicker" },
              { label: "Below Title", value: "below-title" },
            ],
          },
          {
            type: "boolean",
            name: "showHeroImage",
            label: "Show Hero Image",
          },
          {
            type: "string",
            name: "japaneseUrl",
            label: "Japanese URL",
            ui: { component: "hidden" },
          },
          {
            type: "string",
            name: "japaneseTitle",
            label: "日本語タイトル / Japanese Title",
          },
          {
            type: "string",
            name: "japaneseDescription",
            label: "日本語の説明 / Japanese Description",
            ui: { component: "textarea" },
          },
          {
            type: "string",
            name: "japaneseBody",
            label: "日本語本文 / Japanese Body",
            ui: { component: "textarea" },
          },
          {
            type: "string",
            name: "blogmuraBanner",
            label: "にほんブログ村 バナー1（日本語版・英語版共通）",
            description: "記事ごとにバナーを選択します。",
            options: [
              { label: "表示しない", value: "none" },
              { label: "総合", value: "general" },
              { label: "メンタルヘルス", value: "mental" },
              { label: "薬物依存症", value: "drug" },
              { label: "写真ブログ", value: "photo" },
              { label: "スナップ写真", value: "street" },
              { label: "精神科・心療内科", value: "psychiatry" },
            ],
          },
          {
            type: "string",
            name: "blogmuraBanner2",
            label: "にほんブログ村 バナー2（日本語版・英語版共通）",
            description: "記事ごとにバナーを選択します。",
            options: [
              { label: "表示しない", value: "none" },
              { label: "総合", value: "general" },
              { label: "メンタルヘルス", value: "mental" },
              { label: "薬物依存症", value: "drug" },
              { label: "写真ブログ", value: "photo" },
              { label: "スナップ写真", value: "street" },
              { label: "精神科・心療内科", value: "psychiatry" },
            ],
          },
          {
            type: "string",
            name: "blogmuraBanner3",
            label: "にほんブログ村 バナー3（日本語版・英語版共通）",
            description: "記事ごとにバナーを選択します。",
            options: [
              { label: "表示しない", value: "none" },
              { label: "総合", value: "general" },
              { label: "メンタルヘルス", value: "mental" },
              { label: "薬物依存症", value: "drug" },
              { label: "写真ブログ", value: "photo" },
              { label: "スナップ写真", value: "street" },
              { label: "精神科・心療内科", value: "psychiatry" },
            ],
          },
          {
            type: "boolean",
            name: "blogmuraShowEnglish",
            label: "Legacy Blogmura English setting",
            ui: { component: "hidden" },
          },
          {
            type: "object",
            name: "sidebar",
            label: "Sidebar",
            // NEXUS_BLOG_SIDEBAR_HIDDEN_20261210
            ui: { component: "hidden" },
            fields: [
              {
                type: "boolean",
                name: "enable",
                label: "Enable",
              },
              {
                type: "boolean",
                name: "toc",
                label: "Table of Contents",
              },
              {
                type: "boolean",
                name: "relatedPosts",
                label: "Related Posts",
              },
            ],
          },
          {
            type: "rich-text",
            name: "body",
            label: "Article Body",
            isBody: true,
            parser: {
              type: "mdx",
            },
            ui: {
              component: BlogBodyPasteField,
            },
          },
        ],
      },
    ],
  },
});