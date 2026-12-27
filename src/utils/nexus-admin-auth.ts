import { TinaCloudAuthProvider } from 'tinacms';
  const provider = new TinaCloudAuthProvider({
    clientId: '70ea1304-199c-438b-92e0-c2a44d871575',
    identityApiUrl: 'https://identity.tinajs.io',
    frontendUrl: 'https://app.tina.io',
    tokenStorage: 'LOCAL_STORAGE',
  });
  const NEXUS_OWNER_HASH = "799e0adfd93ab640fc358f4673104045dbae27beaa5df9881173ca67ada333e7";
  async function isNexusOwner(user: unknown): Promise<boolean> {
    if (!user || typeof user !== "object") return false;
    const u = user as { id?: unknown; verified?: unknown; enabled?: unknown };
    if (typeof u.id !== "string" || !u.id || u.verified !== true || u.enabled !== true) return false;
    const bytes = new TextEncoder().encode(u.id);
    const digest = await crypto.subtle.digest("SHA-256", bytes);
    const hash = Array.from(new Uint8Array(digest)).map(b => b.toString(16).padStart(2, "0")).join("");
    return hash === NEXUS_OWNER_HASH;
  }
  // NEXUS VERIFIED COMMENT OWNER V1
  (window as Window & {
    __nexusCommentOwnerToken?: () => Promise<string | null>;
  }).__nexusCommentOwnerToken = async () => {
    const user = await provider.getUser();
    if (!(await isNexusOwner(user))) return null;
    const token = await provider.getToken();
    return token?.id_token || token?.access_token || null;
  };

  // NEXUS COMMENT AUTH RECOVERY V1
  (window as Window & {
    __nexusCommentOwnerLogin?: () => Promise<unknown>;
  }).__nexusCommentOwnerLogin = () => provider.authenticate();

  // NEXUS OWNER LOGIN BUTTON V1
  if (
    new URLSearchParams(window.location.search).get("owner-login") === "1" &&
    window.location.pathname.startsWith("/blog/")
  ) {
    const mount = () => {
      if (document.getElementById("nexus-owner-login-button")) return;
      const button = document.createElement("button");
      button.id = "nexus-owner-login-button";
      button.type = "button";
      button.textContent = "① 古い認証情報を解除";
      button.style.cssText =
        "position:fixed;bottom:20px;right:20px;z-index:2147483646;" +
        "padding:14px 20px;background:#222;color:white;border:1px solid #aaa;" +
        "border-radius:8px;cursor:pointer;font-size:15px";
      let cleared = false;

      button.addEventListener("click", () => {
        if (!cleared) {
          button.disabled = true;
          button.textContent = "認証情報を解除中...";
          provider.logout().then(() => {
            cleared = true;
            button.disabled = false;
            button.textContent = "② TinaCMSにログイン";
          }).catch(() => {
            button.disabled = false;
            button.textContent = "認証解除に失敗しました";
          });
          return;
        }

        button.disabled = true;
        button.textContent = "TinaCMSログイン処理中...";
        // Directly triggered by a real button click.
        // NEXUS OWNER AUTH DIAGNOSTIC V1
        const result = (message: string) => {
          button.textContent = message;
          button.disabled = false;
        };

        void (async () => {
          try {
            await provider.authenticate();
          } catch {
            return result("① ログイン処理NG");
          }

          let user;
          try {
            user = await provider.getUser();
          } catch {
            return result("② ユーザー取得NG");
          }

          if (!user) return result("② 未ログイン");

          try {
            if (!(await isNexusOwner(user))) {
              return result("③ 管理者照合NG");
            }
          } catch {
            return result("③ 管理者照合エラー");
          }

          let token;
          try {
            token = await provider.getToken();
          } catch {
            return result("④ トークン取得NG");
          }

          if (!token?.id_token) {
            return result("④ トークンなし");
          }

          result("管理者認証 OK");
        })();
      });

      document.body.appendChild(button);
    };
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", mount, { once: true });
    } else {
      mount();
    }
  }

  const state = window as Window & { __nexusTinaAdmin?: boolean };
  const adminWindow = window as Window & { __nexusBlogMutation?: (kind: string, pathname: string, sticky: boolean, articleFile?: string) => Promise<void> };
  const BLOG_FIELDS = `originalLanguage headerKicker heroImagePosition tocVisibility title description date draft tags categories series comments sticky heroImage showHeroImage japaneseUrl japaneseTitle japaneseDescription japaneseBody blogmuraBanner blogmuraBanner2 blogmuraBanner3 blogmuraShowEnglish sidebar { enable toc relatedPosts } body`;
  const BLOG_KEYS = ["originalLanguage", "headerKicker", "heroImagePosition", "tocVisibility", "title", "description", "date", "draft", "tags", "categories", "series", "comments", "sticky", "heroImage", "showHeroImage", "japaneseUrl", "japaneseTitle", "japaneseDescription", "japaneseBody", "blogmuraBanner", "blogmuraBanner2", "blogmuraBanner3", "blogmuraShowEnglish", "sidebar", "body"];
  const activeMutations = new Set<string>();
  function canonicalBlogValue(value: unknown): string {
    return JSON.stringify(value, (_key, item) => item && typeof item === "object" && !Array.isArray(item) ? Object.fromEntries(Object.keys(item).sort().map(key => [key, item[key]])) : item);
  }
  adminWindow.__nexusBlogMutation = async (kind, pathname, sticky, articleFile) => {
    const user = await provider.getUser();
    if (!user || !(await isNexusOwner(user))) throw new Error("Administrator login required");
    const slug = /^\/blog\/([^/]+)(?:\/ja)?\/?$/.exec(pathname)?.[1];
    if (!slug) throw new Error("Invalid article path");
    const decodedSlug = decodeURIComponent(slug);
    if (!/^[a-zA-Z0-9_-]+$/.test(decodedSlug)) throw new Error("Invalid article slug");
    const relativePath = articleFile ?? decodedSlug + ".md";
    if (!/^[a-zA-Z0-9_-]+\.md$/.test(relativePath)) throw new Error("Invalid article filename");
    if (!["delete", "pin", "draft"].includes(kind)) throw new Error("Unsupported action");
    if (activeMutations.has(relativePath)) throw new Error("An update is already in progress");
    activeMutations.add(relativePath);
    try {
      const token = await provider.getToken();
      const bearer = token?.id_token || token?.access_token;
      if (!bearer) throw new Error("Please sign in to TinaCMS");
      async function request(query: string, variables: Record<string, unknown>) {
        const response = await fetch("https://content.tinajs.io/3.0/content/70ea1304-199c-438b-92e0-c2a44d871575/github/v1", {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: "Bearer " + bearer },
          cache: "no-store",
          body: JSON.stringify({ query, variables }),
        });
        const result = await response.json();
        if (!response.ok || result.errors?.length || !result.data) throw new Error(result.errors?.[0]?.message || "TinaCMS request failed");
        return result.data;
      }
      if (kind === "delete") {
        await request(`mutation RemoveBlog($relativePath: String!) { deleteDocument(collection: "blog", relativePath: $relativePath) { __typename } }`, { relativePath });
        return;
      }
      const readQuery = `query ReadCompleteBlog($relativePath: String!) { blog(relativePath: $relativePath) { ${BLOG_FIELDS} } }`;
      const original = (await request(readQuery, { relativePath })).blog;
      if (!original || !BLOG_KEYS.every(key => Object.prototype.hasOwnProperty.call(original, key))) throw new Error("Incomplete article data. Update cancelled.");
      if (!["title", "description", "date"].every(key => typeof original[key] === "string" && original[key].trim().length > 0)) throw new Error("Required article fields missing. Update cancelled.");
      if (!original.body || original.body.type !== "root" || !Array.isArray(original.body.children)) throw new Error("Article body unavailable. Update cancelled.");
      const params = Object.fromEntries(BLOG_KEYS.filter(key => original[key] !== null && original[key] !== undefined).map(key => [key, original[key]]));
      if (kind === "pin") params.sticky = sticky;
      else params.draft = true;
      const latest = (await request(readQuery, { relativePath })).blog;
      if (canonicalBlogValue(latest) !== canonicalBlogValue(original)) throw new Error("Article changed during update. Please try again.");
      await request(`mutation SaveCompleteBlog($relativePath: String!, $params: BlogMutation!) { updateBlog(relativePath: $relativePath, params: $params) { id } }`, { relativePath, params });
      const saved = (await request(readQuery, { relativePath })).blog;
      const expected = { ...original, ...(kind === "pin" ? { sticky } : { draft: true }) };
      if (!saved || canonicalBlogValue(saved) !== canonicalBlogValue(expected)) throw new Error("Saved article verification failed. Check GitHub before making further changes.");
    } finally {
      activeMutations.delete(relativePath);
    }
  };
  let revision = 0;
  async function refreshAdmin() {
    const current = ++revision;
    state.__nexusTinaAdmin = false;
    const apply = () => {
      const editing = state.__nexusTinaAdmin === true || ['localhost', '127.0.0.1'].includes(location.hostname);
      document.querySelectorAll<HTMLElement>('[data-editorial-editor-menu]').forEach(el => { el.hidden = !editing; });
      document.querySelectorAll<HTMLElement>('[data-editorial-public-menu]').forEach(el => { el.hidden = editing; });
      document.dispatchEvent(new Event("nexus-admin-auth-change"));
    };
    apply();
    try {
      const user = await provider.getUser();
      if (current !== revision) return;
      state.__nexusTinaAdmin = await isNexusOwner(user);
      apply();
    } catch {
      if (current === revision) { state.__nexusTinaAdmin = false; apply(); }
    }
  }
  document.addEventListener('astro:page-load', refreshAdmin);
  window.addEventListener('focus', refreshAdmin);
  window.addEventListener('storage', event => { if (event.key === 'tinacms-auth' || event.key === null) refreshAdmin(); });
  refreshAdmin();
