(() => {
  const TRACKING_SELECTORS = [
    'script[src*="analytics"]', 'script[src*="gtag"]',
    'script[src*="facebook.net"]', 'script[src*="hotjar"]',
    'script[src*="segment."]', 'script[src*="mixpanel"]',
    'script[src*="doubleclick"]', 'script[src*="googlesyndication"]',
    'script[src*="adsbygoogle"]',
    'link[rel="preload"]', 'link[rel="prefetch"]',
    'link[rel="dns-prefetch"]', 'link[rel="preconnect"]',
    'link[rel="modulepreload"]',
    'meta[http-equiv="origin-trial"]',
  ];

  /**
   * 与 Mozilla Readability 默认 REGEXPS.videos 保持一致，并追加常见「图表 / 可视化」嵌入域名。
   * 用于 options.allowedVideoRegex，使 _clean 时保留 iframe / object / embed（仅匹配到 URL 的）。
   */
  const SAVE_LITE_ALLOWED_EMBEDS =
    /\/\/(www\.)?((dailymotion|youtube|youtube-nocookie|player\.vimeo|v\.qq)\.com|(archive|upload\.wikimedia)\.org|player\.twitch\.tv)|datawrapper\.dwcdn\.net|datawrapper\.de\/embed|\bflo\.uri\.sh\b|public\.flourish\.studio|flourish\.studio\/embed|observablehq\.com\/embed|(?:chart-studio\.)?plotly\.com|\/plotly\.com\/~|ourworldindata\.org\/grapher|\b(e\.)?infogram\.com|public\.tableau\.com|\.tableau\.com\/embed|lookerstudio\.google\.com\/embed|data\.studio\.google\.com\/embed|tradingeconomics\.com\/embed|graphics\.reuters\.com|\/graphics\/|google\.com\/maps\/embed|bing\.com\/maps\/embed|cdn\.statcdn\.com|\/embed\/chart|statista\.com\/chart|\/interactive\/\d{4}\/\d{2}\/|infographics\.economist\.com|economist(?:cdn)?\.com[^\s"']{0,280}(graphic|slideshow|embedded|interactive|chart|viz|\/assets|\/slideshow)|economistcdn\.net|economist\.com\/(interactive|graphs|graphic|graphics)|bloomberg\.com\/graphics|axios\.com\/visuals|nzz\.ch\/interactive|[\w.-]+\.github\.io\/[^"'\s]*(?:chart|viz)|\/ai2html\//i;

  const ARTICLE_TAIL_SELECTORS = [
    '[data-component*="onward-journey" i]',
    '[data-trackable*="onward-journey" i]',
    '[class*="onward-journey" i]',
    '#onward-journey-heading',
    '#onward-journey-collection',
    '[class*="standalone-teaser" i]',
    '[class*="o-teaser" i]',
    '[class*="magnet-cta" i]',
    '[data-trackable="magnet-cta"]',
    '[id*="article-topics-list" i]',
    'nav[aria-labelledby*="article-topics-list" i]',
    '[id*="comments-anchor" i]',
    '[class*="article__content-sign-up" i]',
    /* CoinDesk / Next.js 模块化页：正文末尾的「相关资产表 / 底部推荐流 / 正文结束标记」 */
    '[data-module-name="asset-mentioned-table"]',
    '[data-module-name="article-bottom-news"]',
    '[data-article-body-end]',
    /* 巴伦 / 道琼斯系：文末「相关文章」推荐轨（index-module 系列容器、teaser 缩略图卡） */
    '[class*="index-module" i]',
    '[data-testid*="teaser" i]',
    '[class*="recirc" i]',
    '[class*="most-popular" i]',
    '[aria-label*="Most Popular" i]',
  ];

  /** 正文中仍可能出现的推荐/广告块（Readability 之后二次剔除） */
  const ARTICLE_JUNK_SELECTORS = [
    ...ARTICLE_TAIL_SELECTORS,
    '[id^="taboola"]', '[class*="taboola" i]', '[id*="taboola-" i]',
    '[id^="outbrain"]', '[class*="OUTBRAIN" i]', '[class*="outbrain" i]',
    '[class*="promo-module" i]', '[data-testid*="recirc" i]',
    '[data-testid*="related" i]', '[class*="submeta" i]',
    'div[class*="newsletter" i]', 'div[class*="subscribe-" i]',
    'section[aria-label*="more stories" i]',
    'div[id*="disqus" i]',
    /* CNBC / 商业媒体：侧栏热门、文内行情带、作者条/分享条、广告位、自选按钮壳 */
    '[class*="RelatedQuotes" i]',
    '[class*="MostPopular-thumbnail" i]',
    'div[class*="MostPopular-" i]',
    '[class*="ArticleHeader-authorAndShare" i]',
    '[class*="SocialShare-socialShare" i]',
    '[data-module="GooglePreferredSource"]',
    '[class*="MobileAdhesion-container" i]',
    '[class*="ArticleBody-googlePreferredSource" i]',
    '[data-module="mps-slot"]',
    '[class*="MidResponsive-midResponsiveContainer" i]',
    'div[class*="BoxInline-container" i][data-module="mps-slot"]',
    'span[class*="AddToWatchlistButton-watchlistContainer" i]',
    'span[class*="QuoteInBody-inlineButton" i]',
    '[data-test="GlobalNavigation"]',
    '#GlobalNavigation',
    '#nav-menu-article',
    '[data-test="SidebarArticle"]',
    '[orientation="horizontal"]',
    /* WSJ：文末作者简介壳里常夹带「更多文章」缩略图轨道 */
    '[data-testid="author-module-wrapper"]',
    /* ZeroHedge：文末推荐图、订阅背景、打印/社交图标 */
    '[class*="Recirculator" i]',
    'img[class*="Recirculator_image" i]',
    'img[src*="/styles/teaser_" i]',
    'img[src*="/images/Backgrounds/newsletter" i]',
    'img[alt*="Newsletter Background" i]',
    'img[src*="/images/icons/print-icon" i]',
    'img[src*="/images/icons/Gettr_Custom_Icon" i]',
    'img[alt="print-icon" i]',
    /* CNBC / 财经媒体：内嵌行情K线小部件、视频占位 */
    '[class*="InteractiveChart-container" i]',
    '[class*="InteractiveChart-" i]',
    '[data-test="VideoPlaceHolder"]',
    '[id*="Placeholder-ArticleBody-Video" i]',
    '[class*="InlineChart" i]',
    /* 巴伦 / WSJ：首段里的行情徽章（AMZN、+4.58% 这类 chiclet 链接），不是正文文字 */
    'a[data-testid="chiclet"]',
    /* 巴伦推荐轨缩略图本体（容器被洗掉时兜底） */
    'img[class*="index-module_image" i]',
    /* CNBC 文内行情折叠副本（无障碍图表回退块） */
    'div[role="button"][tabindex] svg title',
    'img[alt*="hide content" i]',
    /* 沉浸式翻译的浮动按钮 / 字幕窗（译文本身保留，只去 UI 残留） */
    '.immersive-translate-quick-button-container',
    '#immersive-translate-caption-window',
    '#immersive-translatequick-button',
    /* 视频广告 iframe（Google IMA DAI）及广告壳 */
    'iframe[src*="imasdk.googleapis.com" i]',
    'iframe[title*="advertisement" i]',
    '#ad-ui',
  ];

  function getOptions() {
    return window.__saveLiteOptions || {
      keepImages: true,
      keepStyles: true,
      removeAds: true,
      minify: true,
      articleOnly: true,
    };
  }

  function readerCss(compact) {
    if (compact) {
      return `body{font-family:system-ui,-apple-system,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif;line-height:1.65;max-width:42rem;margin:0 auto;padding:1.25rem 1rem;color:#1a1a1a;}
h1{font-family:system-ui,-apple-system,sans-serif;font-size:1.6rem;line-height:1.3;margin:0 0 0.5rem;font-weight:650}
h1 .savelite-title-tr{display:block;margin-top:.35em;font-size:0.92em;font-weight:600;line-height:1.35;color:#3a3a3a}
img,picture,video{max-width:100%;height:auto}
figure{margin:1.25em 0}
figure iframe,article iframe{max-width:100%;width:100%;min-height:240px;border:0;display:block;margin:1rem 0}
article svg,figure svg{max-width:100%;height:auto}
article a svg,article button svg{width:1em;height:1em;max-width:1em;max-height:1em;vertical-align:-0.125em}
object,embed{max-width:100%}
blockquote{margin:1em 0;padding-left:1em;border-left:3px solid #ccc;color:#444}
.savelite-interleaved-visual{padding:0;margin:1rem 0 .75rem}
.savelite-interleaved-visual figure{margin:.75em 0}
.savelite-interleaved-visual iframe,.savelite-interleaved-visual object,.savelite-interleaved-visual embed{max-width:100%;width:100%;min-height:240px;height:auto;border:0;display:block;overflow:visible;vertical-align:top}
.savelite-interleaved-visual,.savelite-interleaved-visual figure{overflow:visible!important;max-height:none!important}
.savelite-preserved-visuals{margin:1.25rem 0;padding:.85rem 0;border-top:1px solid #ddd;border-bottom:1px solid #e5e5e5}
pre,code{font-family:ui-monospace,monospace;font-size:0.9em}
table{border-collapse:collapse;max-width:100%}
th,td{border:1px solid #ddd;padding:0.35em 0.5em}
[data-testid^="paragraph-"]>p:not(:only-child){display:inline;margin:0}
a{color:#0b57d0}`;
    }
    return `body{font-family:Charter,"Iowan Old Style","Georgia",serif;line-height:1.7;font-size:18px;max-width:40rem;margin:0 auto;padding:1.5rem 1rem;color:#222;background:#faf9f7}
h1{font-family:system-ui,-apple-system,sans-serif;font-size:1.75rem;line-height:1.25;margin:0 0 0.5rem;font-weight:650}
h1 .savelite-title-tr{display:block;margin-top:.4em;font-size:0.92em;font-weight:580;line-height:1.35;color:#4a4a4a}
.meta,.byline{font-family:system-ui,-apple-system,sans-serif;font-size:0.85rem;color:#555;margin:0 0 1.25rem}
article img,picture,video{max-width:100%;height:auto}
figure{margin:1.5em 0}
figure iframe,article iframe{max-width:100%;width:100%;min-height:260px;border:0;display:block;margin:1.25rem 0;background:#f6f6f4}
article svg,figure svg{max-width:100%;height:auto}
article a svg,article button svg{width:1em;height:1em;max-width:1em;max-height:1em;vertical-align:-0.125em}
object,embed{max-width:100%}
figcaption{font-family:system-ui,-apple-system,sans-serif;font-size:0.8rem;color:#666;margin-top:0.35em}
blockquote{margin:1.25em 0;padding-left:1rem;border-left:4px solid #c9a962;color:#444;font-style:italic}
.savelite-interleaved-visual{padding:0;margin:1.05rem 0 .85rem}
.savelite-interleaved-visual figure{margin:.85em 0}
.savelite-interleaved-visual iframe,.savelite-interleaved-visual object,.savelite-interleaved-visual embed{max-width:100%;width:100%;min-height:260px;height:auto;border:0;display:block;margin:.55rem 0;background:#f6f6f4;overflow:visible;vertical-align:top}
.savelite-interleaved-visual,.savelite-interleaved-visual figure{overflow:visible!important;max-height:none!important}
.savelite-preserved-visuals{margin:1.75rem 0;padding:1rem 0.35rem;border-top:1px solid rgba(51,51,51,0.12);border-bottom:1px solid rgba(51,51,51,0.08);background:rgba(253,251,246,0.55)}
.savelite-preserved-visuals figure{margin:1em 0}
pre{overflow:auto;background:#f4f4f2;padding:1rem;border-radius:6px;font-size:0.88em}
table{border-collapse:collapse;width:100%;margin:1rem 0;font-size:0.95em}
th,td{border:1px solid #ddd;padding:0.45em 0.6em;text-align:left}
[data-testid^="paragraph-"]>p:not(:only-child){display:inline;margin:0}
a{color:#0b57d0;text-decoration-skip-ink:auto}`;
  }

  function stripExtensionArtifacts(root) {
    root.querySelectorAll('script, noscript').forEach((el) => el.remove());
    root.querySelectorAll('link[href*="chrome-extension:"], link[href*="moz-extension:"]').forEach((el) => el.remove());
    root.querySelectorAll('iframe[src*="chrome-extension:"], iframe[src*="moz-extension:"]').forEach((el) => el.remove());
  }

  function stripTrailingPublisherFooterParagraphs(root) {
    if (!root || !root.querySelectorAll) return;
    root.querySelectorAll('p').forEach((p) => {
      try {
        const t = (p.textContent || '').replace(/\s+/g, ' ').trim();
        if (!t) return;
        if (/^copyright\s*©/i.test(t) && /\bdow\s+jones\b/i.test(t)) {
          p.remove();
          return;
        }
        if (/^appeared in the\b/i.test(t) && /print edition\b/i.test(t)) {
          p.remove();
        }
      } catch (_) {}
    });
  }

  /**
   * Reuters/Arc Publishing 等站点在「行情代码」链接末尾会插入一个仅供屏幕阅读器使用的
   * <span>, opens new tab</span>（或嵌套形式），标注该链接会在新标签页打开。
   * 保存为静态 HTML 后原站的视觉隐藏 CSS 丢失，这段文本会在每个股票代码后面重复出现
   * （如 "(MU.O), opens new tab"），把正文挤得很乱。这里按精确文本匹配把它去掉，
   * 不影响链接里其余的可见文字（例如 "Purchase Licensing Rights, opens new tab" 中的 "Rights"）。
   */
  function stripOpensNewTabHints(root) {
    if (!root || !root.querySelectorAll) return;
    root.querySelectorAll('a[data-testid="Link"] span').forEach((span) => {
      try {
        const t = (span.textContent || '').replace(/\s+/g, ' ').trim();
        if (/^,?\s*opens new tab$/i.test(t)) span.remove();
      } catch (_) {}
    });
  }

  function matchesAnySelector(el, selectors) {
    if (!el) return false;
    return selectors.some((sel) => {
      try {
        return !!(el.matches?.(sel) || el.closest?.(sel) || el.querySelector?.(sel));
      } catch (_) {
        return false;
      }
    });
  }

  function trimAfterArticleBody(root) {
    if (!root || !root.querySelector) return;
    const body = root.querySelector(
      'article#article-body, [data-attribute="article-content-body"], [data-component="article-content-body"], .n-content-body.js-article__content-body, [class*="ArticleBody-articleBody" i]',
    );
    if (body && body !== root && root.contains(body)) {
      let cur = body;
      while (cur && cur !== root) {
        let sibling = cur.nextSibling;
        while (sibling) {
          const next = sibling.nextSibling;
          sibling.remove();
          sibling = next;
        }
        cur = cur.parentNode;
      }
      return;
    }

    /* CoinDesk：正文容器带 data-article-body-start，结尾带 data-article-body-end（或 data-module-name="article-bottom-news"）。
       把「正文起点」之后出现的「结束标记」连同它后面的兄弟节点全部砍掉。 */
    const start = root.querySelector('[data-article-body-start]');
    if (!start || start === root || !root.contains(start)) return;
    const END_SEL = '[data-article-body-end], [data-module-name="article-bottom-news"], [data-module-name="asset-mentioned-table"]';
    let node = start.nextElementSibling;
    let hops = 0;
    while (node && hops < 400) {
      hops += 1;
      if (node.matches?.(END_SEL) || node.querySelector?.(END_SEL)) {
        let cur = node;
        while (cur) {
          const next = cur.nextElementSibling;
          cur.remove();
          cur = next;
        }
        return;
      }
      node = node.nextElementSibling;
    }
  }

  function removeSignupPromptBlocks(root) {
    if (!root || !root.querySelectorAll) return;
    root.querySelectorAll('div, section, aside').forEach((el) => {
      try {
        if (
          el.querySelector(
            'article#article-body, [data-attribute="article-content-body"], [data-component="article-content-body"], [class*="ArticleBody-articleBody" i]',
          )
        ) {
          return;
        }
        const text = String(el.textContent || '').replace(/\s+/g, ' ').trim();
        if (/^Stay informed with free updates\b/i.test(text) && /(sign up|delivered directly to your inbox|myFT Digest)/i.test(text)) {
          el.remove();
        }
      } catch (_) {}
    });
  }

  /**
   * 视频播放器组件（video.js / 彭博 VideoVodPlayer 等）离线保存后只剩残骸：
   * 控制条、SVG 按钮、广告 iframe、错误弹层、静音浮层会整块进入剪藏，
   * 同一张海报图还会在 poster 属性和 .vjs-poster 里重复出现。
   * 这里把播放器收敛为「海报图 + 图注」的干净 figure；没有海报时整块移除。
   * 段落里裸放的 <video>（blob: 或 m3u8，离线均播不了）有海报换图、无海报删标签留文字。
   */
  function collapseVideoPlayerShells(root) {
    if (!root || !root.querySelectorAll) return;
    const PLAYER_SEL = '[data-component*="video" i], [class*="VideoPlayer" i], [class*="VideoVodPlayer" i], .video-js';
    root.querySelectorAll(PLAYER_SEL).forEach((player) => {
      try {
        /* 外层壳先被替换后，内层匹配项已脱离文档，跳过 */
        if (player !== root && !root.contains(player)) return;
        /* 壳：优先带 data-component="video-*" 的外层，其次播放器自身 */
        let shell = player.closest('[data-component*="video" i]');
        if (!shell || (shell !== root && !root.contains(shell))) shell = player;
        /* 壳内是 YouTube/Vimeo 等可离线播放的白名单嵌入时，不动它 */
        const keepEmbed = [...shell.querySelectorAll('iframe[src]')].some((f) =>
          SAVE_LITE_ALLOWED_EMBEDS.test(f.getAttribute('src') || ''),
        );
        if (keepEmbed) return;
        const posterNode = player.querySelector('video[poster], .vjs-poster img[src], picture img[src], img[src]');
        const poster = posterNode
          ? posterNode.getAttribute('poster') || posterNode.getAttribute('src') || ''
          : '';
        const captionNode = shell.querySelector('figcaption');
        const titleText =
          compactText(player.querySelector('.vjs-title-bar-title')) || compactText(captionNode) || '';
        const doc = player.ownerDocument;
        const fig = doc.createElement('figure');
        if (poster && !/^blob:|^data:/i.test(poster)) {
          const img = doc.createElement('img');
          img.setAttribute('src', poster);
          img.setAttribute('alt', titleText || 'video poster');
          img.setAttribute('loading', 'lazy');
          fig.appendChild(img);
        }
        if (captionNode) {
          /* 直接搬走原图注，保留沉浸式翻译的双语标记 */
          fig.appendChild(captionNode);
        } else if (titleText) {
          const fc = doc.createElement('figcaption');
          fc.textContent = titleText;
          fig.appendChild(fc);
        }
        if (!fig.childNodes.length) {
          shell.remove();
          return;
        }
        shell.replaceWith(fig);
      } catch (_) {}
    });
    /* 裸 <video>：blob: / m3u8 离线播不了，避免留下一块黑框 */
    root.querySelectorAll('video').forEach((v) => {
      try {
        const src = v.getAttribute('src') || '';
        const poster = v.getAttribute('poster') || '';
        const dead = /^blob:/i.test(src) || /\.m3u8(\?|#|$)/i.test(src) || (!src && !v.querySelector('source[src]'));
        if (!dead) return;
        if (poster && !/^blob:|^data:/i.test(poster)) {
          const img = v.ownerDocument.createElement('img');
          img.setAttribute('src', poster);
          img.setAttribute('alt', 'video poster');
          v.replaceWith(img);
        } else {
          v.remove();
        }
      } catch (_) {}
    });
  }

  /**
   * 巴伦 / WSJ 超链接末尾的「External link」小图标：原站靠 CSS 压成 1em，
   * 离线后样式丢失，无 width/height 的内联 svg 被 max-width:100% 放大成整页大图标。
   * 链接/按钮里的小 viewBox 图标一律删除，图表类 SVG 不在 a/button 里，不受影响。
   */
  function stripLinkIconSvgs(root) {
    if (!root || !root.querySelectorAll) return;
    root.querySelectorAll('a svg, button svg').forEach((svg) => {
      try {
        const label = compactText(svg.querySelector('title, desc')) || svg.getAttribute('aria-label') || '';
        if (/external\s*link|opens?\s+(in\s+)?(a\s+)?new\s+(tab|window)|新标签|跳转/i.test(label)) {
          svg.remove();
          return;
        }
        if (svg.getAttribute('width') || svg.getAttribute('height')) return;
        const vb = (svg.getAttribute('viewBox') || '').trim().replace(/\s+/g, ' ');
        const m = vb.match(/^0 0 (\d+(?:\.\d+)?) (\d+(?:\.\d+)?)$/);
        if (m && parseFloat(m[1]) <= 32 && parseFloat(m[2]) <= 32) svg.remove();
      } catch (_) {}
    });
  }

  function removeArticleJunk(root) {
    collapseVideoPlayerShells(root);
    stripLinkIconSvgs(root);
    removeOfflineWidgetJunk(root);
    ARTICLE_JUNK_SELECTORS.forEach((sel) => {
      try {
        root.querySelectorAll(sel).forEach((el) => el.remove());
      } catch (_) {}
    });
    removeOfflineWidgetJunk(root);
    pruneEmptyJunkShells(root);
    stripTrailingPublisherFooterParagraphs(root);
    removeSignupPromptBlocks(root);
    trimAfterArticleBody(root);
    stripOpensNewTabHints(root);
    removeDecorativeBgImages(root);
  }

  /** 站点装饰位图：CoinDesk /bg/brand-squares.png、/bg/dots-grid.png 这类只是排版点缀，离线保存毫无意义 */
  function removeDecorativeBgImages(root) {
    if (!root || !root.querySelectorAll) return;
    root.querySelectorAll('img[src*="/images/bg/" i], img[src*="/bg/brand-squares" i], img[src*="/bg/dots-grid" i]').forEach((img) => {
      try {
        const cap = img.closest('figure, picture') || img;
        cap.remove();
      } catch (_) {}
    });
    /* 清掉只剩装饰 img 的 savelite-interleaved-visual 空壳 */
    root.querySelectorAll('.savelite-interleaved-visual').forEach((w) => {
      try {
        if (compactText(w).length > 0) return;
        if (w.querySelector('img, picture, video, canvas, svg, iframe, object, embed')) return;
        w.remove();
      } catch (_) {}
    });
  }

  function compactText(el) {
    return String((el && el.textContent) || '').replace(/\s+/g, ' ').trim();
  }

  function looksLikeMarketQuoteWidget(el) {
    const t = compactText(el);
    if (!t) return false;
    const hasQuoteUi = /(?:WATCHLIST|Quote Details|Data is delayed|Add to Watchlist|关注列表|报价详情|数据延迟)/i.test(t);
    const hasPriceMove = /\b\d{1,3}(?:,\d{3})*(?:\.\d+)?\b\s*(?:[▼▲]\s*)?[-+]?\d+(?:\.\d+)?\s*\(\s*[-+]?\d+(?:\.\d+)?%\s*\)/.test(t);
    const hasMarketTerms = /(?:Exchange|Last\s*\||TWD|USD|HKD|CTT|shares? of .*past year|股票.*过去一年)/i.test(t);
    return hasQuoteUi && (hasPriceMove || hasMarketTerms);
  }

  function marketWidgetRemovalRoot(el, boundary) {
    if (!el) return null;
    const hard = el.closest?.('.savelite-interleaved-visual, figure, [data-test="VideoPlaceHolder"], [id*="Placeholder-ArticleBody-Video" i]');
    if (hard && hard !== boundary) return hard;
    let cur = el;
    for (let i = 0; i < 6 && cur && cur !== boundary && cur.parentElement; i++, cur = cur.parentElement) {
      const cls = cur.getAttribute?.('class') || '';
      if (/InteractiveChart|InlineChart|QuoteStrip|QuoteCard|AddToWatchlist/i.test(cls)) return cur;
      if (looksLikeMarketQuoteWidget(cur)) {
        const p = cur.parentElement;
        if (p && p !== boundary && looksLikeMarketQuoteWidget(p)) return p;
        return cur;
      }
    }
    return el.closest?.('div, section, aside') || el;
  }

  function removeStockChartFallbacks(root) {
    if (!root || !root.querySelectorAll) return;
    root.querySelectorAll('svg').forEach((svg) => {
      try {
        const label = compactText(svg.querySelector('title, desc')) || svg.getAttribute('aria-label') || '';
        const hasHideToggle = !!svg.parentElement?.querySelector?.('img[alt*="hide content" i]');
        if (!/Stock Chart Icon/i.test(label) && !hasHideToggle) return;
        const button = svg.closest('div[role="button"][tabindex], button, [role="button"]') || svg.parentElement;
        let target = button;
        const parent = button && button.parentElement;
        if (parent && parent !== root && (looksLikeMarketQuoteWidget(parent) || parent.querySelector('img[alt*="hide content" i]'))) {
          target = parent;
        }
        if (target && target !== root) target.remove();
      } catch (_) {}
    });
  }

  function removeOfflineWidgetJunk(root) {
    if (!root || !root.querySelectorAll) return;
    removeStockChartFallbacks(root);
    root.querySelectorAll(
      [
        '.savelite-interleaved-visual',
        '[class*="InteractiveChart" i]',
        '[class*="InlineChart" i]',
        '[class*="QuoteStrip" i]',
        '[class*="QuoteCard" i]',
        '[data-test*="Quote" i]',
        '[data-module*="Quote" i]',
      ].join(','),
    ).forEach((el) => {
      try {
        if (!looksLikeMarketQuoteWidget(el)) return;
        const target = marketWidgetRemovalRoot(el, root);
        if (target && target !== root) target.remove();
      } catch (_) {}
    });

    root.querySelectorAll('[data-test="VideoPlaceHolder"], [id*="Placeholder-ArticleBody-Video" i]').forEach((el) => {
      try {
        const t = compactText(el);
        if (!t || /watch now|立即观看|video|play/i.test(t) || el.querySelector('img, [data-test="PlayButton"]')) el.remove();
      } catch (_) {}
    });
  }

  function pruneEmptyJunkShells(root) {
    if (!root || !root.querySelectorAll) return;
    root.querySelectorAll('.savelite-interleaved-visual, [class*="InteractiveChart" i], [class*="InlineChart" i]').forEach((el) => {
      try {
        if (el === root) return;
        const hasText = compactText(el).length > 0;
        const hasMedia = !!el.querySelector('img, picture, video, canvas, svg, iframe, object, embed');
        if (!hasText && !hasMedia) el.remove();
      } catch (_) {}
    });
  }

  const LAZY_SRCSET_ATTRS = ['data-srcset', 'data-lazy-srcset', 'data-original-set', 'data-src-set'];
  const LAZY_SRC_ATTRS = ['data-src', 'data-original', 'data-lazy-src', 'data-image', 'data-hi-res-src', 'data-full-src', 'data-zoom'];

  function unwrapPictureSource(srcEl) {
    LAZY_SRCSET_ATTRS.forEach((attr) => {
      const v = srcEl.getAttribute(attr);
      if (v && !srcEl.getAttribute('srcset')) srcEl.setAttribute('srcset', v);
    });
    LAZY_SRC_ATTRS.forEach((attr) => {
      const v = srcEl.getAttribute(attr);
      if (v && srcEl.tagName === 'SOURCE' && !srcEl.getAttribute('srcset')) srcEl.setAttribute('srcset', v);
    });
  }

  function normalizeImgTag(img) {
    LAZY_SRC_ATTRS.forEach((attr) => {
      const v = img.getAttribute(attr);
      if (!v) return;
      const cur = img.getAttribute('src') || '';
      if (!cur || cur.startsWith('data:') || /^about:/i.test(cur)) {
        img.setAttribute('src', v);
      }
    });
    LAZY_SRCSET_ATTRS.forEach((attr) => {
      const v = img.getAttribute(attr);
      if (v && !img.getAttribute('srcset')) img.setAttribute('srcset', v);
    });
    const src = img.getAttribute('src') || '';
    if (src.startsWith('data:') && src.length > 500) {
      img.setAttribute('src', '');
      img.setAttribute('alt', img.getAttribute('alt') || '[image]');
    }
    const srcset = img.getAttribute('srcset') || '';
    if (srcset.includes('data:') && srcset.length > 500) img.removeAttribute('srcset');
  }

  function normalizeSvgImages(root) {
    root.querySelectorAll('svg image').forEach((img) => {
      ['data-src', 'data-href', 'data-xlink:href'].forEach((attr) => {
        const v = img.getAttribute(attr);
        if (v) {
          if (!img.getAttribute('href')) img.setAttribute('href', v);
          if (!img.getAttribute('xlink:href')) img.setAttribute('xlink:href', v);
        }
      });
    });
  }

  function normalizeEmbeds(root) {
    root.querySelectorAll('iframe').forEach((frame) => {
      const ds = frame.getAttribute('data-src') || frame.getAttribute('data-lazy-src');
      if (ds && !frame.getAttribute('src')) frame.setAttribute('src', ds);
    });
    root.querySelectorAll('object').forEach((obj) => {
      const fallback = obj.getAttribute('data-url') || obj.getAttribute('data-src');
      if (fallback && !obj.getAttribute('data')) obj.setAttribute('data', fallback);
    });
    root.querySelectorAll('embed').forEach((em) => {
      const d = em.getAttribute('data-src') || em.getAttribute('data-url');
      if (d && !em.getAttribute('src')) em.setAttribute('src', d);
    });
  }

  function unlazyMediaInRoot(root) {
    root.querySelectorAll('picture source, picture > source').forEach(unwrapPictureSource);
    root.querySelectorAll('img').forEach(normalizeImgTag);
    normalizeSvgImages(root);
    normalizeEmbeds(root);
  }

  /** 正文内插图 / 图表：<picture>、lazy srcset、SVG、iframe/object 占位 */
  function processArticleMedia(root, keepImages) {
    if (!keepImages) {
      root.querySelectorAll('img, picture, video, canvas').forEach((el) => el.remove());
      normalizeEmbeds(root);
      return;
    }
    unlazyMediaInRoot(root);
  }

  function escapeHtmlText(s) {
    if (s == null || s === '') return '';
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function containsCJK(s) {
    return /[\u3000-\u9fff\uac00-\ud7af\u3040-\u30ff]/.test(String(s || ''));
  }

  const HEADLINE_H1_SELECTORS = [
    'article h1',
    'main h1',
    '[role="article"] h1',
    '[role="main"] h1',
    'article header h1',
    'header h1',
  ];

  function sanitizeExportedHtmlFragment(el) {
    const c = el.cloneNode(true);
    c.querySelectorAll('script, iframe, style, object, embed').forEach((n) => n.remove());
    c.querySelectorAll('*').forEach((node) => {
      [...node.attributes].forEach((attr) => {
        if (/^on/i.test(attr.name)) node.removeAttribute(attr.name);
        if ((attr.name === 'href' || attr.name === 'src') && /^javascript:/i.test(attr.value)) {
          node.removeAttribute(attr.name);
        }
      });
    });
    return c.innerHTML.trim();
  }

  function normTitleText(s) {
    return String(s || '').replace(/\s+/g, ' ').trim().toLowerCase();
  }

  /** 从当前页主标题 DOM 抓取沉浸式翻译等富文本标题（优先于 Readability 纯文本 title）。 */
  function extractRichHeadlineInnerHTML(readabilityTitle) {
    const want = normTitleText(readabilityTitle);
    let best = null;
    let bestScore = -1;
    HEADLINE_H1_SELECTORS.forEach((sel) => {
      document.querySelectorAll(sel).forEach((h1) => {
        if (h1.closest('nav, [role="navigation"], footer, [role="contentinfo"]')) return;
        const text = normTitleText(h1.textContent);
        if (text.length < 6) return;
        const inner = sanitizeExportedHtmlFragment(h1);
        if (!inner) return;
        let score = 0;
        if (/immersive-translate|data-immersive-translate|data-imt-/i.test(inner)) score += 120;
        if (/lang=["']zh/i.test(inner)) score += 40;
        if (want) {
          const pre = want.slice(0, Math.min(48, want.length));
          if (pre && (text.startsWith(pre) || text.includes(pre) || want.includes(text.slice(0, Math.min(48, text.length))))) score += 50;
        }
        if ((readabilityTitle || '').length > 8 && inner.length > readabilityTitle.length + 10) score += 18;
        if (score > bestScore) {
          bestScore = score;
          best = inner;
        }
      });
    });
    if (best && (bestScore >= 55 || /immersive-translate|data-immersive-translate|data-imt-/i.test(best))) return best;
    return null;
  }

  function isSkippableHeadlineSibling(el) {
    if (!el || el.nodeType !== 1) return true;
    const t = el.tagName.toLowerCase();
    if (t === 'script' || t === 'style' || t === 'noscript') return true;
    try {
      if (el.matches('time, [class*="byline"], [class*="author"], [data-test*="byline" i], [class*="timestamp" i], [class*="dateLine" i]')) return true;
    } catch (_) {}
    return false;
  }

  /** 译文在 h1 外、紧随其后的兄弟节点时（常见 CMS），合并进标题区。 */
  function trySiblingHeadlineTranslation() {
    let h1 = null;
    for (let i = 0; i < HEADLINE_H1_SELECTORS.length && !h1; i++) {
      const found = document.querySelector(HEADLINE_H1_SELECTORS[i]);
      if (found && !found.closest('nav, [role="navigation"], footer, [role="contentinfo"]')) h1 = found;
    }
    if (!h1) return null;
    if (/immersive-translate|data-immersive-translate|data-imt-/i.test(h1.innerHTML)) return null;
    const top = sanitizeExportedHtmlFragment(h1);
    const h1Len = Math.max(h1.textContent.trim().length, 24);
    let node = h1.nextElementSibling;
    for (let step = 0; step < 8 && node; step++, node = node.nextElementSibling) {
      if (isSkippableHeadlineSibling(node)) continue;
      const txt = (node.textContent || '').trim();
      if (txt.length > Math.max(Math.floor(h1Len * 3), 240)) continue;
      const htmlSnippet = (node.outerHTML || '').slice(0, 2500);
      if (!/immersive-translate|data-immersive-translate|data-imt-|lang=["']zh/i.test(htmlSnippet)) continue;
      if (!containsCJK(node.textContent)) continue;
      const trans = sanitizeExportedHtmlFragment(node);
      if (!trans || trans.length < 6) continue;
      return `${top}<br><span class="savelite-title-tr">${trans}</span>`;
    }
    return null;
  }

  /** 浏览器标题栏 / og:title 常见的「双语」写法：---、｜、/ */
  function parseBilingualDocumentTitle(dt) {
    if (!dt || dt.length < 10) return null;
    const t = dt.trim();
    const patterns = [/^([\s\S]+?)\s*---\s*([\s\S]+)$/, /^([\s\S]+?)\s*[|｜]\s*([\s\S]+)$/, /^([\s\S]+?)\s+[\/／]\s+([\s\S]+)$/];
    for (let i = 0; i < patterns.length; i++) {
      const m = t.match(patterns[i]);
      if (!m) continue;
      const a = m[1].trim();
      const b = m[2].trim();
      if (a.length >= 4 && b.length >= 4) return { a, b };
    }
    return null;
  }

  function headlineFromBilingualString(str) {
    const p = parseBilingualDocumentTitle(str);
    if (!p) return null;
    return `${escapeHtmlText(p.a)}<br><span class="savelite-title-tr">${escapeHtmlText(p.b)}</span>`;
  }

  function resolveHeadlineAndPageTitle(articleTitle, pageTitle) {
    const rich = extractRichHeadlineInnerHTML(articleTitle);
    if (rich) {
      return {
        headlineHtml: rich,
        pageTitleEscaped: escapeHtmlText((document.title && document.title.trim()) || pageTitle || articleTitle || ''),
      };
    }
    const merged = trySiblingHeadlineTranslation();
    if (merged) {
      return {
        headlineHtml: merged,
        pageTitleEscaped: escapeHtmlText((document.title && document.title.trim()) || pageTitle || articleTitle || ''),
      };
    }
    let bi = headlineFromBilingualString(document.title);
    if (!bi) {
      const og = document.querySelector('meta[property="og:title"]');
      const ogc = og && og.getAttribute('content') && og.getAttribute('content').trim();
      if (ogc) bi = headlineFromBilingualString(ogc);
    }
    if (bi) {
      return {
        headlineHtml: bi,
        pageTitleEscaped: escapeHtmlText((document.title && document.title.trim()) || pageTitle || articleTitle || ''),
      };
    }
    return {
      headlineHtml: escapeHtmlText(articleTitle || pageTitle || ''),
      pageTitleEscaped: escapeHtmlText((document.title && document.title.trim()) || articleTitle || pageTitle || ''),
    };
  }

  /** Readability / 版面清洗会拆掉 Graphic Detail / 沉浸式图表；从当前页回补 figure / iframe / picture 等。 */
  function domCapsuleDepth(el, stopRoot) {
    let d = 0;
    let cur = el;
    while (cur && cur !== stopRoot && stopRoot.contains(cur)) {
      d += 1;
      cur = cur.parentElement;
    }
    return d;
  }

  function dedupeContainedCapsules(nodes, stopRoot) {
    const uniq = [...new Set(nodes)].filter((n) => n && stopRoot.contains(n));
    uniq.sort((a, b) => domCapsuleDepth(a, stopRoot) - domCapsuleDepth(b, stopRoot));
    const keep = [];
    uniq.forEach((n) => {
      if (keep.some((k) => k.contains(n) && k !== n)) return;
      for (let i = keep.length - 1; i >= 0; i--) {
        if (n.contains(keep[i])) keep.splice(i, 1);
      }
      keep.push(n);
    });
    return keep;
  }

  function sanitizeCapsuleOuterHTML(el) {
    const clone = el.cloneNode(true);
    clone.querySelectorAll('script, noscript').forEach((n) => n.remove());
    clone.querySelectorAll('*').forEach((node) => {
      [...node.attributes].forEach((attr) => {
        if (/^on/i.test(attr.name)) node.removeAttribute(attr.name);
        if ((attr.name === 'href' || attr.name === 'src') && /^javascript:/i.test(attr.value)) {
          node.removeAttribute(attr.name);
        }
      });
    });
    normalizeEmbedSubtreeStyles(clone);
    return clone.outerHTML.trim();
  }

  /** 常见「图表 / 嵌入」iframe：保存后需放宽高度，避免正文里只有一条内部滚动条、图被裁切 */
  const CHART_IFRAME_SRC_RE =
    /infographics\.economist\.com|datawrapper\.(?:dwcdn\.net|de)|flourish\.studio|observablehq\.com\/embed|ourworldindata\.org\/grapher|(?:chart-studio\.)?plotly\.com|\/embed\/chart|graphics\.reuters|economist\.com\/(?:interactive|graphs|graphic)|bloomberg\.com\/graphics|\/ai2html\//i;

  function parseIframeInlineHeightPx(el) {
    const st = el.getAttribute('style') || '';
    const m = st.match(/\bheight\s*:\s*(\d+(?:\.\d+)?)\s*px/i);
    if (m) return parseFloat(m[1]);
    const ha = el.getAttribute('height');
    if (ha && String(ha).trim() && /^\d+$/.test(String(ha).trim())) return parseInt(String(ha).trim(), 10);
    return 0;
  }

  function normalizeIframeSrcKey(src, baseUri) {
    if (!src || /^javascript:/i.test(src)) return '';
    try {
      const u = new URL(src, baseUri || (typeof document !== 'undefined' && (document.baseURI || document.URL)) || 'https://example.invalid/');
      u.hash = '';
      return u.href;
    } catch (_) {
      return String(src).trim();
    }
  }

  function stripLayoutLockFromInlineStyle(styleStr) {
    if (!styleStr || !styleStr.trim()) return '';
    return styleStr
      .replace(/\boverflow(?:-[xy])?\s*:\s*(?:auto|scroll|hidden|clip)\b[^;]*;?/gi, '')
      .replace(/\bmax-height\s*:\s*[^;]+;?/gi, '')
      .replace(/;\s*;/g, ';')
      .replace(/^\s*;\s*|;\s*$/g, '')
      .trim()
      .replace(/^;+|;+$/g, '')
      .trim();
  }

  function squashEmbedPhantomSpacers(styleStr) {
    let s = stripLayoutLockFromInlineStyle(styleStr || '');
    if (!s) return '';
    s = s
      .replace(/\bpadding(?:-bottom|-top)?\s*:\s*\d+(\.\d+)?%\s*;?/gi, '')
      .replace(/\b(?:padding-block|padding-inline)\s*:\s*\d+(\.\d+)?%\s*;?/gi, '')
      .replace(/\baspect-ratio\s*:\s*[^;]+;?/gi, '')
      .replace(/\bheight\s*:\s*0(?:\.\d*)?(?:px)?\s*(!important\s*)?;?/gi, '')
      .replace(/\bmin-height\s*:\s*0\s*(!important\s*)?;?/gi, '')
      .replace(/;\s*;/g, ';')
      .replace(/^\s*;\s*|;\s*$/g, '')
      .trim()
      .replace(/^;+|;+$/g, '')
      .trim();
    return s;
  }

  function normalizeEmbedSubtreeStyles(container) {
    if (!container || !container.querySelectorAll) return;
    container.querySelectorAll('[style]').forEach((node) => {
      const raw = node.getAttribute('style') || '';
      if (node.tagName === 'IFRAME') {
        const n = stripLayoutLockFromInlineStyle(raw);
        if (n) node.setAttribute('style', n);
        else node.removeAttribute('style');
        return;
      }
      const n = squashEmbedPhantomSpacers(raw);
      if (n) node.setAttribute('style', n);
      else node.removeAttribute('style');
    });
  }

  function computeChartIframeTargetPx(liveRenderedH, inlineH) {
    const live = Number(liveRenderedH) || 0;
    const inl = Number(inlineH) || 0;
    const capPx = 3600;

    if (live >= 220) {
      const bump = Math.max(80, Math.min(240, Math.round(live * 0.25)));
      return Math.min(capPx, Math.max(420, Math.round(live + bump)));
    }

    if (inl >= 200) {
      const bump = Math.max(96, Math.min(260, Math.round(inl * 0.27)));
      return Math.min(capPx, Math.max(440, Math.round(inl + bump)));
    }

    const base = Math.max(live, inl, 300);
    return Math.min(capPx, Math.max(460, Math.round(base * 1.18 + 72)));
  }

  /** 去掉裁切/内层滚动容器，并拉高数据类 iframe，使离线打开时整图一次可见 */
  function relaxChartEmbedLayoutInRoot(rootEl, liveShell, baseUri) {
    if (!rootEl || !liveShell) return;
    const base = baseUri || (typeof document !== 'undefined' && (document.baseURI || document.URL)) || '';
    const liveMap = new Map();
    try {
      liveShell.querySelectorAll('iframe[src]').forEach((ifr) => {
        const src = ifr.getAttribute('src');
        if (!src || !CHART_IFRAME_SRC_RE.test(src)) return;
        let h = 0;
        try {
          h = Math.max(ifr.getBoundingClientRect().height || 0, parseIframeInlineHeightPx(ifr));
        } catch (_) {
          h = parseIframeInlineHeightPx(ifr);
        }
        const key = normalizeIframeSrcKey(src, base);
        if (!key) return;
        liveMap.set(key, Math.max(liveMap.get(key) || 0, h));
      });
    } catch (_) {}

    rootEl.querySelectorAll('.savelite-interleaved-visual').forEach((w) => normalizeEmbedSubtreeStyles(w));

    rootEl.querySelectorAll('iframe[src]').forEach((frame) => {
      const src = frame.getAttribute('src');
      if (!src || !CHART_IFRAME_SRC_RE.test(src)) return;

      let p = frame.parentElement;
      for (let i = 0; i < 8 && p; i++) {
        const st = p.getAttribute('style');
        if (st) {
          const n = squashEmbedPhantomSpacers(st);
          if (n) p.setAttribute('style', n);
          else p.removeAttribute('style');
        }
        p = p.parentElement;
      }

      const key = normalizeIframeSrcKey(src, base);
      const liveH = (key && liveMap.get(key)) || 0;
      const inl = parseIframeInlineHeightPx(frame);
      const px = computeChartIframeTargetPx(liveH, inl);
      let st = stripLayoutLockFromInlineStyle(frame.getAttribute('style') || '');
      st = (st ? `${st};` : '') + `width:100%;max-width:100%;height:${px}px;max-height:none;border:0;display:block;`;
      frame.setAttribute('style', st);
      frame.setAttribute('height', String(Math.round(px)));
      frame.removeAttribute('scrolling');
    });
  }

  /**
   * 经济学人 ai2html 图解：剪藏里只存了 iframe 引用,离线打开时高度是抓取时写死的,
   * 内容一变矮就留一大片空白;网络或 JS 受限时整块空白。
   * 这类图解都有固定命名的静态画板 PNG({id}-Artboard_1-700.png),
   * 剪藏时用 Image() 预加载验证(普通 <img> 加载不受 CORS 限制),
   * 通过后把 iframe 换成「静态图 + 互动版链接」的 figure,高度自适应、不再有空白。
   */
  function economistAi2htmlImgUrl(src) {
    const m = String(src || '').match(
      /^https?:\/\/infographics\.economist\.com\/(\d{4})\/([A-Za-z0-9_-]+)\/?(?:[?#].*)?$/i,
    );
    if (!m) return '';
    return `https://infographics.economist.com/${m[1]}/${m[2]}/${m[2]}-Artboard_1-700.png`;
  }

  function preloadImageOk(url, timeoutMs) {
    return new Promise((resolve) => {
      let done = false;
      const finish = (ok) => {
        if (!done) {
          done = true;
          resolve(ok);
        }
      };
      const timer = setTimeout(() => finish(false), timeoutMs || 5000);
      const img = new Image();
      img.onload = () => {
        clearTimeout(timer);
        finish(true);
      };
      img.onerror = () => {
        clearTimeout(timer);
        finish(false);
      };
      img.src = url;
    });
  }

  async function embedEconomistAi2htmlImages(html) {
    if (!html || !/infographics\.economist\.com/i.test(html)) return html;
    let doc;
    try {
      doc = new DOMParser().parseFromString(html, 'text/html');
    } catch (_) {
      return html;
    }
    const frames = [...doc.querySelectorAll('iframe[src]')].filter((f) => economistAi2htmlImgUrl(f.getAttribute('src')));
    if (!frames.length) return html;
    await Promise.all(
      frames.map(async (frame) => {
        try {
          const src = frame.getAttribute('src');
          const imgUrl = economistAi2htmlImgUrl(src);
          const ok = await preloadImageOk(imgUrl, 5000);
          if (!ok) return;
          const fig = doc.createElement('figure');
          const img = doc.createElement('img');
          img.setAttribute('src', imgUrl);
          img.setAttribute('alt', 'The Economist graphic (static version)');
          img.setAttribute('loading', 'lazy');
          fig.appendChild(img);
          const fc = doc.createElement('figcaption');
          const a = doc.createElement('a');
          a.setAttribute('href', src.split(/[?#]/)[0]);
          a.textContent = '互动版图解(在线) ↗';
          fc.appendChild(a);
          fig.appendChild(fc);
          frame.replaceWith(fig);
        } catch (_) {}
      }),
    );
    return '<!DOCTYPE html>\n' + doc.documentElement.outerHTML;
  }

  function extractResourceKeysFromHtml(html, baseUri) {
    const keys = [];
    const add = (raw) => {
      if (!raw || raw.startsWith('data:')) return;
      try {
        let u = raw.trim();
        if (u.startsWith('//')) u = `https:${u}`;
        if (u.startsWith('/')) u = new URL(u, baseUri || document.baseURI || location.href).href;
        const pu = new URL(u);
        const key = `${pu.hostname}${pu.pathname}`.replace(/\/$/, '').toLowerCase();
        if (key.length > 14) keys.push(key);
      } catch (_) {
        const s = raw.split(/[?#]/)[0];
        if (s.length > 18) keys.push(s.toLowerCase());
      }
    };
    let m;
    const re = /\b(?:src|href|poster)=["']([^"']+)["']/gi;
    while ((m = re.exec(html))) add(m[1]);
    const reSs = /\bsrcset=["']([^"']+)["']/gi;
    while ((m = reSs.exec(html))) {
      m[1].split(',').forEach((part) => {
        const u = part.trim().split(/\s+/)[0];
        if (u) add(u);
      });
    }
    return [...new Set(keys)];
  }

  function isSnippetRedundantWithExtracted(snippet, haystack) {
    const keys = extractResourceKeysFromHtml(snippet, document.baseURI || document.URL);
    if (!keys.length) return false;
    const h = haystack.toLowerCase();
    return keys.every((k) => h.includes(k));
  }

  function iframeVisualCapsule(ifr) {
    const cap = ifr.closest('figure, [data-component], [data-module], [data-test], [class*="embed" i], [class*="Embed" i], [class*="chart" i], [class*="Chart" i], [class*="Wildcard" i]');
    if (cap && cap !== document.body) return cap;
    const p = ifr.parentElement;
    if (p && p !== document.body && (p.children.length <= 5 || p.tagName === 'P')) return p;
    return ifr;
  }

  function imgVisualCapsule(img) {
    return img.closest('figure') || img.closest('[data-component], [data-module], [data-test="InlineImage" i], [class*="inline" i], [class*="InlineImage" i]') || img;
  }

  /** 《经济学人》URLs 形如 /2026/04/26/article-slug */
  function economistArticleSlugDateMs(docUrl) {
    try {
      const base = typeof document !== 'undefined' ? document.URL : 'https://www.economist.com/';
      const u = new URL(docUrl || '', base);
      const m = u.pathname.match(/\/(\d{4})\/(\d{2})\/(\d{2})\//);
      if (!m) return NaN;
      return Date.UTC(+m[1], +m[2] - 1, +m[3]);
    } catch (_) {
      return NaN;
    }
  }

  /** content-assets/images/YYYYMMDD_xxxx.ext */
  function economistAssetPackDateMsFromBlob(blob) {
    const m = String(blob || '').match(/content-assets\/images\/(\d{4})(\d{2})(\d{2})[_-]/i);
    if (!m) return NaN;
    return Date.UTC(+m[1], +m[2] - 1, +m[3]);
  }

  function maxEconomistContentAssetDateMsFromSubtree(el) {
    if (!el || !el.querySelectorAll) return NaN;
    let max = NaN;
    const up = (ts) => {
      if (Number.isNaN(ts)) return;
      max = Number.isNaN(max) ? ts : Math.max(max, ts);
    };
    el.querySelectorAll('img[src], source[srcset]').forEach((node) => {
      up(economistAssetPackDateMsFromBlob(node.getAttribute('src')));
      const ss = node.getAttribute('srcset');
      if (ss)
        ss.split(',').forEach((part) => {
          const u = part.trim().split(/\s+/)[0];
          up(economistAssetPackDateMsFromBlob(u));
        });
    });
    return max;
  }

  /** 文末推荐流的图往往带更晚一周的 YYYYMMDD 打包 ID，明显晚于本篇 URL 日期 */
  function shouldSkipEconomistRecircByAssetDate(el, pageUrl) {
    if (!pageUrl || !/economist\.com/i.test(pageUrl)) return false;
    const slugTs = economistArticleSlugDateMs(pageUrl);
    if (Number.isNaN(slugTs)) return false;
    const assetMax = maxEconomistContentAssetDateMsFromSubtree(el);
    if (Number.isNaN(assetMax)) return false;
    const MS_PER_DAY = 86400000;
    return assetMax - slugTs >= 12 * MS_PER_DAY;
  }

  /** 视频播放器残骸判定：含 video.js / data-component="video-*" 结构且没有白名单可播放嵌入 */
  function isVideoPlayerWreck(el) {
    if (!el || !el.querySelector) return false;
    const SEL = '.video-js, [class*="VideoPlayer" i], [class*="VideoVodPlayer" i], [data-component*="video" i]';
    const hit = el.matches?.(SEL) || el.querySelector(SEL);
    if (!hit) return false;
    const keepEmbed = [...el.querySelectorAll('iframe[src]')].some((f) =>
      SAVE_LITE_ALLOWED_EMBEDS.test(f.getAttribute('src') || ''),
    );
    return !keepEmbed;
  }

  /** 侧栏热门、文内 RelatedQuotes、作者/分享条、整段重复 ArticleBody 等，不可当「回补插图」 */
  function shouldSkipParasiticVisualCapsule(el, liveRoot) {
    if (!el || !liveRoot || !liveRoot.contains(el)) return true;
    try {
      /* 视频播放器组件：离线只剩控制条/广告残骸，正文图由 Readability 前的收敛负责 */
      if (isVideoPlayerWreck(el)) return true;
      if (el.closest('aside[role="complementary"], nav, footer, [role="contentinfo"], [role="navigation"]')) return true;
      if (matchesAnySelector(el, ARTICLE_TAIL_SELECTORS)) return true;
      const tailText = String(el.textContent || '').replace(/\s+/g, ' ').trim();
      if (/^(Latest on|Follow the topics|Useful links|Comments|Reuse this content)\b/i.test(tailText)) return true;
      if (
        el.closest(
          '[class*="MostPopular" i], [class*="TrendingNow" i], [data-test*="trending" i], [aria-label*="Trending now" i], [aria-label*="trending" i]',
        )
      ) {
        return true;
      }
      if (el.closest('[class*="RelatedQuotes" i], [id*="RelatedQuotes" i]')) return true;
      if (el.matches('[class*="RelatedQuotes" i]')) return true;
      if (el.querySelector?.('[class*="RelatedQuotes" i], [id*="RelatedQuotes" i]')) return true;
      if (el.closest('[class*="ArticleHeader-authorAndShare" i]')) return true;
      if (el.querySelector?.('[class*="ArticleHeader-authorAndShare" i], [class*="SocialShare-socialShare" i]')) return true;
      if (
        el.querySelector?.(
          '.ArticleBody-articleBody[data-module="ArticleBody"], [data-module="ArticleBody"][id^="RegularArticle-ArticleBody"], [id^="RegularArticle-ArticleBody"][data-module="ArticleBody"]',
        )
      ) {
        return true;
      }
      if (el.querySelector?.('img[class*="MostPopular-thumbnail" i], .MostPopular-thumbnail')) return true;
      if (el.closest('[data-test="SidebarArticle"], [class*="SidebarArticle" i]')) return true;
      if (el.closest('[data-testid="author-module-wrapper"], [data-testid="author-module-bio"]')) return true;
      if (el.closest('[data-test="GlobalNavigation"], #GlobalNavigation, #nav-menu-article')) return true;
      if (el.closest('[class*="Recirculator" i], [class*="newsletter" i], [class*="subscribe" i]')) return true;
      if (
        el.matches?.(
          'img[class*="Recirculator_image" i], img[src*="/styles/teaser_" i], img[src*="/images/Backgrounds/newsletter" i], img[src*="/images/icons/print-icon" i], img[src*="/images/icons/Gettr_Custom_Icon" i], img[alt*="Newsletter Background" i], img[alt="print-icon" i]',
        )
      ) {
        return true;
      }
      if (
        el.querySelector?.(
          'img[class*="Recirculator_image" i], img[src*="/styles/teaser_" i], img[src*="/images/Backgrounds/newsletter" i], img[src*="/images/icons/print-icon" i], img[src*="/images/icons/Gettr_Custom_Icon" i], img[alt*="Newsletter Background" i], img[alt="print-icon" i]',
        )
      ) {
        return true;
      }
      if (el.querySelector?.('img[class*="Card-media" i]')) return true;
      if (el.matches?.('img[class*="Card-media" i]')) return true;
      /* 巴伦推荐轨：index-module_image 缩略图 */
      if (el.matches?.('img[class*="index-module_image" i]') || el.querySelector?.('img[class*="index-module_image" i]')) return true;
      /* 图片被「指向另一篇文章」的链接包住 → 推荐位缩略图，不是正文插图 */
      const teaserLink = el.matches?.('a[href*="/articles/" i]') ? el : el.closest?.('a[href*="/articles/" i]');
      if (teaserLink && !el.querySelector?.('figcaption')) return true;
      if (
        el.closest('[class*="Card-" i]') &&
        !el.closest('[data-test="InlineImage" i], [id*="InlineImage" i], [class*="InlineImage" i]')
      ) {
        return true;
      }
      const docUrl = liveRoot.ownerDocument?.URL || liveRoot.ownerDocument?.documentURI || '';
      if (shouldSkipEconomistRecircByAssetDate(el, docUrl)) return true;
      if (el.closest?.('[orientation="horizontal"]')) return true;
      /* 跳过内嵌行情K线、视频占位 —— 不回收为正文图表 */
      if (el.matches?.('[class*="InteractiveChart" i], [data-test="VideoPlaceHolder"], [id*="Placeholder-ArticleBody-Video" i]')) return true;
      if (el.querySelector?.('[class*="InteractiveChart" i], [data-test="VideoPlaceHolder"], [id*="Placeholder-ArticleBody-Video" i]')) return true;
    } catch (_) {}
    return false;
  }

  function collectMissedVisualCapsules(liveRoot) {
    const raw = [];
    liveRoot.querySelectorAll('figure').forEach((fig) => {
      if (fig.closest('nav, footer, [role="contentinfo"]')) return;
      if (shouldSkipParasiticVisualCapsule(fig, liveRoot)) return;
      raw.push(fig);
    });
    liveRoot.querySelectorAll('iframe[src]').forEach((ifr) => {
      const s = ifr.getAttribute('src') || '';
      if (!s.trim() || /^javascript:|chrome-extension:|moz-extension:|about:/i.test(s)) return;
      if (ifr.closest('nav, footer, [role="contentinfo"]')) return;
      const cap = iframeVisualCapsule(ifr);
      if (shouldSkipParasiticVisualCapsule(cap, liveRoot)) return;
      raw.push(cap);
    });
    liveRoot.querySelectorAll('picture').forEach((pc) => {
      if (pc.closest('nav, footer') || pc.closest('figure')) return;
      if (shouldSkipParasiticVisualCapsule(pc, liveRoot)) return;
      raw.push(pc);
    });
    liveRoot.querySelectorAll('svg').forEach((svg) => {
      if (svg.closest('figure, nav, footer, button') || svg.closest('a[href*="icon" i]')) return;
      const cap = svg.closest('[data-component],[data-graphic],[data-chart]') || svg;
      if (shouldSkipParasiticVisualCapsule(cap, liveRoot)) return;
      const rr = svg.getBoundingClientRect();
      if (rr.width * rr.height < 11000) return;
      raw.push(cap);
    });
    liveRoot.querySelectorAll('img[src]').forEach((img) => {
      if (img.closest('figure, picture, svg')) return;
      if (img.closest('nav, footer, [role="contentinfo"], button')) return;
      if (img.matches('[class*="MostPopular-thumbnail" i], .MostPopular-thumbnail')) return;
      if (img.closest('[class*="MostPopular" i], [class*="TrendingNow" i]')) return;
      if (
        img.matches(
          '[class*="Recirculator_image" i], [src*="/styles/teaser_" i], [src*="/images/Backgrounds/newsletter" i], [src*="/images/icons/print-icon" i], [src*="/images/icons/Gettr_Custom_Icon" i], [alt*="Newsletter Background" i], [alt="print-icon" i]',
        )
      ) {
        return;
      }
      if (img.closest('[class*="Recirculator" i], [class*="newsletter" i], [class*="subscribe" i]')) return;
      if (/\bCard-media/i.test(img.className || '')) return;
      if (
        img.closest('[class*="Card-" i]') &&
        !img.closest('[data-test="InlineImage" i], [id*="InlineImage" i], [class*="InlineImage" i]')
      ) {
        return;
      }
      const src = img.getAttribute('src') || '';
      if (/^data:/i.test(src) && src.length > 800) return;
      const r = img.getBoundingClientRect();
      const nw = img.naturalWidth || 0;
      const nh = img.naturalHeight || 0;
      const px = Math.max(r.width || 0, r.height || 0, nw * 0.25, nh * 0.25);
      const seemsAsset = /content-assets|graphic|cnb|economist|imgix|\b(chart|slideshow|graphic|hero|lead|featured)\b|\/images?\/[^"'\s]+/i.test(src);
      if (px < 200 && !seemsAsset) return;
      const cap = imgVisualCapsule(img);
      if (shouldSkipParasiticVisualCapsule(cap, liveRoot)) return;
      raw.push(cap);
    });
    const merged = dedupeContainedCapsules(raw, liveRoot);
    const filtered = merged.filter((el) => !shouldSkipParasiticVisualCapsule(el, liveRoot));
    filtered.sort((a, b) => {
      try {
        return (a.getBoundingClientRect().top || 0) - (b.getBoundingClientRect().top || 0);
      } catch (_) {
        return 0;
      }
    });
    return filtered;
  }

  function shouldSkipEconomistFigureNearInfographic(capsuleEl) {
    try {
      if (!capsuleEl || capsuleEl.tagName !== 'FIGURE') return false;
      if (capsuleEl.querySelector('iframe')) return false;
      if (!capsuleEl.querySelector('img[src]')) return false;
      const parent = capsuleEl.parentElement;
      if (!parent) return false;
      const near = parent.querySelector('iframe[src*="infographics.economist.com"]');
      if (!near) return false;
      const r1 = capsuleEl.getBoundingClientRect();
      const r2 = near.getBoundingClientRect();
      return Math.abs(r1.top - r2.top) < 180 && Math.abs(r1.left - r2.left) < 120;
    } catch (_) {
      return false;
    }
  }

  /** \u6bb5\u843d\u6307\u7eb9\uff1a\u4fdd\u7559 CJK \u4e0e\u5b57\u6bcd\u6570\u5b57\uff0c\u4e2d\u82f1\u6587\u6b63\u6587\u90fd\u80fd\u53c2\u4e0e\u951a\u70b9\u5339\u914d */
  function normalizeVisualFingerprint(text) {
    return String(text || '')
      .toLowerCase()
      .replace(/[^a-z0-9\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uac00-\ud7af]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 220);
  }

  /** \u6b63\u6587\u6bb5\u843d\u5224\u5b9a\uff1a\u6d3b\u9875\u7edf\u8ba1\u4e0e\u4fdd\u5b58\u6587\u68c0\u7d22\u5171\u7528\u540c\u4e00\u6807\u51c6\uff0c\u5e8f\u53f7\u624d\u80fd\u5bf9\u5f97\u4e0a */
  function isCountableBodyParagraph(p) {
    if (p.querySelector('time[datetime]')) return false;
    const t = (p.textContent || '').replace(/\s+/g, ' ').trim();
    if (t.length < 24) return false;
    if (/Apr \d|min read|Share\b/i.test(t)) return false;
    if (p.closest('header, nav, footer, [role="contentinfo"], [role="navigation"]')) return false;
    return true;
  }

  function paragraphFingerprintAroundVisual(visualEl, liveShell, side) {
    try {
      if (!liveShell.contains(visualEl)) return '';
      const doc = liveShell.ownerDocument;
      const r = doc.createRange();
      r.selectNodeContents(liveShell);
      if (side === 'before') r.setEndBefore(visualEl);
      else r.setStartAfter(visualEl);
      const frag = r.cloneContents();
      let ps = [...frag.querySelectorAll('p[data-component="paragraph"]')];
      if (!ps.length) ps = [...frag.querySelectorAll('p')].filter(isCountableBodyParagraph);
      if (!ps.length) return '';
      const raw = (side === 'before' ? ps[ps.length - 1] : ps[0]).textContent || '';
      if (!raw.trim() || raw.length < 18) return '';
      return normalizeVisualFingerprint(raw);
    } catch (_) {
      return '';
    }
  }

  function listLiveBodyParagraphs(liveShell) {
    const tagged = [...liveShell.querySelectorAll('p[data-component="paragraph"]')].filter(
      (p) => !p.closest('nav, footer, [role="contentinfo"]'),
    );
    if (tagged.length) return tagged;
    return [...liveShell.querySelectorAll('p')].filter(isCountableBodyParagraph);
  }

  function countBodyParagraphsBeforeVisual(visualEl, liveParas) {
    let n = 0;
    try {
      liveParas.forEach((p) => {
        if (p.compareDocumentPosition(visualEl) & Node.DOCUMENT_POSITION_FOLLOWING) n++;
      });
    } catch (_) {}
    return n;
  }

  function listArticleBodyParagraphsInRoot(root) {
    const tagged = [...root.querySelectorAll('p[data-component="paragraph"]')];
    if (tagged.length) return tagged;
    return [...root.querySelectorAll('p')].filter(isCountableBodyParagraph);
  }

  function buildSavedParagraphIndex(root) {
    return listArticleBodyParagraphsInRoot(root).map((p) => ({
      p,
      fp: normalizeVisualFingerprint(p.textContent || ''),
    }));
  }

  /** CJK 无空格、单字信息量大，取更短的前缀即可判定同段 */
  function fingerprintNeedleMatches(fp, pfp) {
    if (!fp || !pfp) return false;
    const cjk = containsCJK(fp);
    if (fp.length < (cjk ? 12 : 24)) return false;
    const nLen = cjk ? 14 : 28;
    const minLen = cjk ? 10 : 20;
    const needle = fp.slice(0, nLen);
    if (needle.length >= minLen && pfp.includes(needle)) return true;
    const rev = pfp.slice(0, nLen);
    if (rev.length >= minLen && fp.includes(rev)) return true;
    return false;
  }

  function findSavedParagraphByFingerprint(savedIndex, fp) {
    if (!fp) return null;
    for (const entry of savedIndex) {
      if (fingerprintNeedleMatches(fp, entry.fp)) return entry.p;
    }
    return null;
  }

  /** 依次用「图前段落指纹 → 图后段落指纹 → 段落序号」在保存文中定位插入点 */
  function resolveSavedInsertionForVisual(savedIndex, payload) {
    let p = findSavedParagraphByFingerprint(savedIndex, payload.fp);
    if (p && p.parentNode) return { node: p, mode: 'after' };
    p = findSavedParagraphByFingerprint(savedIndex, payload.fpAfter);
    if (p && p.parentNode) return { node: p, mode: 'before' };
    if (payload.ordinal >= 1 && savedIndex.length) {
      const idx = Math.min(Math.max(payload.ordinal - 1, 0), savedIndex.length - 1);
      const byIdx = savedIndex[idx].p;
      if (byIdx && byIdx.parentNode) return { node: byIdx, mode: 'after' };
    }
    return null;
  }

  function findIntroSectionForEarlyVisual(root) {
    const h2 = root.querySelector('h2');
    if (h2) {
      const sec = h2.closest('section');
      if (sec) return sec;
    }
    return root.querySelector('section');
  }

  function findTailFallbackInsertPoint(root) {
    const junk = root.querySelector('h3#article-topics-list, [id="article-topics-list"]');
    if (junk && junk.parentNode) return junk;
    const nav = root.querySelector('nav[aria-labelledby="article-topics-list"]');
    if (nav && nav.parentNode) return nav;
    return null;
  }

  function injectMissedVisualsFromLivePage(parsedDoc, saveliteRoot, liveDocument, opts) {
    if (opts.keepImages === false) return;
    const haystack = saveliteRoot.innerHTML;
    const liveShell = liveDocument.querySelector(
      'article[data-test*="article" i], article, main [data-module*="Article"], main, [role="main"], [role="article"], #content',
    ) || liveDocument.body;
    if (!liveShell) return;
    const capsules = collectMissedVisualCapsules(liveShell).filter((el) => !shouldSkipEconomistFigureNearInfographic(el));
    if (!capsules.length) return;
    const baseUri = liveDocument.baseURI || liveDocument.URL || '';
    const liveParas = listLiveBodyParagraphs(liveShell);
    const seenSig = new Set();
    const payloads = [];
    capsules.forEach((el) => {
      let html = '';
      try {
        html = sanitizeCapsuleOuterHTML(el);
      } catch (_) {
        return;
      }
      if (!html || html.length < 45 || html.length > 480000) return;
      if (isSnippetRedundantWithExtracted(html, haystack)) return;
      const keys = extractResourceKeysFromHtml(html, baseUri);
      const sig = keys.sort().join('|') || html.replace(/\s+/g, '').slice(0, 380);
      if (seenSig.has(sig)) return;
      seenSig.add(sig);
      let top = 0;
      try {
        top = el.getBoundingClientRect().top || 0;
      } catch (_) {}
      const fp = paragraphFingerprintAroundVisual(el, liveShell, 'before');
      const fpAfter = paragraphFingerprintAroundVisual(el, liveShell, 'after');
      const ordinal = countBodyParagraphsBeforeVisual(el, liveParas);
      payloads.push({ html, top, fp, fpAfter, ordinal });
    });
    if (!payloads.length) return;
    payloads.sort((a, b) => a.top - b.top);
    const savedIndex = buildSavedParagraphIndex(saveliteRoot);
    const lastAfterByPara = new Map();
    let lastAfterIntro = null;
    const tailFallback = findTailFallbackInsertPoint(saveliteRoot);
    payloads.forEach((pl) => {
      const wrap = parsedDoc.createElement('div');
      wrap.className = 'savelite-interleaved-visual';
      wrap.setAttribute('aria-label', 'Chart or visual');
      wrap.innerHTML = pl.html;
      const ins = resolveSavedInsertionForVisual(savedIndex, pl);
      if (ins) {
        if (ins.mode === 'after') {
          const ref = lastAfterByPara.get(ins.node) || ins.node;
          ref.insertAdjacentElement('afterend', wrap);
          lastAfterByPara.set(ins.node, wrap);
        } else {
          ins.node.parentNode.insertBefore(wrap, ins.node);
        }
        return;
      }
      if (pl.ordinal === 0) {
        const intro = findIntroSectionForEarlyVisual(saveliteRoot);
        if (intro && intro.parentNode) {
          const ref = lastAfterIntro || intro;
          ref.insertAdjacentElement('afterend', wrap);
          lastAfterIntro = wrap;
          return;
        }
        /* 头图：没有 section 结构时放到首段之前，而不是丢去文末 */
        const firstPara = savedIndex.length ? savedIndex[0].p : null;
        if (firstPara && firstPara.parentNode) {
          firstPara.parentNode.insertBefore(wrap, firstPara);
          return;
        }
      }
      if (tailFallback && tailFallback.parentNode) {
        tailFallback.parentNode.insertBefore(wrap, tailFallback);
        return;
      }
      const page = saveliteRoot.querySelector('[id^="readability-page"]') || saveliteRoot;
      page.appendChild(wrap);
    });
  }

  /** 文末推荐轨兜底：最后一个实质段落之后若拖着 ≥2 个无文字说明的回补插图块，整串视为「相关文章」缩略图 */
  function removeTrailingUncaptionedVisualRuns(root) {
    if (!root || !root.querySelectorAll) return;
    const parents = new Set();
    root.querySelectorAll('.savelite-interleaved-visual').forEach((w) => {
      if (w.parentElement) parents.add(w.parentElement);
    });
    parents.forEach((parent) => {
      try {
        const kids = [...parent.children];
        let lastTextIdx = -1;
        kids.forEach((k, i) => {
          if (k.classList?.contains('savelite-interleaved-visual')) return;
          if (compactText(k).length > 40) lastTextIdx = i;
        });
        if (lastTextIdx < 0) return;
        const tail = kids.slice(lastTextIdx + 1);
        const run = tail.filter((k) => k.classList?.contains('savelite-interleaved-visual'));
        /* 尾部必须整串都是回补插图块（中间不夹别的元素），且数量 ≥2 才动手 */
        if (run.length < 2 || run.length !== tail.length) return;
        const uncaptioned = run.filter((w) => compactText(w).length < 24 && !w.querySelector('figcaption'));
        if (uncaptioned.length >= 2) uncaptioned.forEach((w) => w.remove());
      } catch (_) {}
    });
  }

  function pruneSaveliteInterleavedGarbage(rootEl, articleUrl) {
    if (!rootEl || !rootEl.querySelectorAll) return;
    const url =
      articleUrl ||
      rootEl.ownerDocument?.URL ||
      (typeof document !== 'undefined' ? document.URL : '');
    rootEl.querySelectorAll('.savelite-interleaved-visual').forEach((w) => {
      try {
        if (shouldSkipParasiticVisualCapsule(w, rootEl)) {
          w.remove();
          return;
        }
        if (url && shouldSkipEconomistRecircByAssetDate(w, url)) {
          w.remove();
          return;
        }
        /* 纯装饰位图：站点里 bg-squares / dots-grid / brand-squares 这类背景修饰，不是正文插图 */
        const decoImg = w.querySelector('img[src*="/images/bg/" i], img[src*="/bg/brand-squares" i], img[src*="/bg/dots-grid" i]');
        if (decoImg) {
          w.remove();
          return;
        }
        /* 胶囊里只剩一张「无 alt 的装饰 img」且没有任何文字，也视为修饰 */
        const onlyImgs = w.querySelectorAll('img');
        const textLen = compactText(w).length;
        if (onlyImgs.length === 1 && textLen === 0) {
          const alt = (onlyImgs[0].getAttribute('alt') || '').trim();
          const src = onlyImgs[0].getAttribute('src') || '';
          if (!alt && /\/(bg|background|decor|pattern)[\/\-.]/i.test(src)) {
            w.remove();
            return;
          }
        }
        /* WSJ 文末推荐轨：picture 内 source[height="74"] 的缩略条，不是正文插图 */
        if (w.querySelector('picture source[height="74"]')) {
          w.remove();
          return;
        }
        if (
          w.querySelector('[class*="RelatedQuotes" i], [id*="RelatedQuotes" i]') ||
          w.querySelector('img[class*="MostPopular-thumbnail" i], .MostPopular-thumbnail') ||
          w.querySelector('[class*="ArticleHeader-authorAndShare" i]') ||
          w.querySelector('[class*="SocialShare-socialShare" i]') ||
          w.querySelector(
            '.ArticleBody-articleBody[data-module="ArticleBody"], [data-module="ArticleBody"][id^="RegularArticle-ArticleBody"], [id^="RegularArticle-ArticleBody"][data-module="ArticleBody"]',
          ) ||
          w.querySelector('img[class*="Card-media" i]') ||
          w.querySelector('img[class*="index-module_image" i]') ||
          w.querySelector(
            'img[class*="Recirculator_image" i], img[src*="/styles/teaser_" i], img[src*="/images/Backgrounds/newsletter" i], img[src*="/images/icons/print-icon" i], img[src*="/images/icons/Gettr_Custom_Icon" i], img[alt*="Newsletter Background" i], img[alt="print-icon" i]',
          ) ||
          w.querySelector('[class*="Recirculator" i], [class*="newsletter" i], [class*="subscribe" i]') ||
          /* CNBC / 财经媒体：内嵌行情K线、视频占位（回补后二次剔除） */
          w.querySelector('[class*="InteractiveChart" i], [data-test="VideoPlaceHolder"], [id*="Placeholder-ArticleBody-Video" i]')
        ) {
          w.remove();
        }
      } catch (_) {}
    });
    removeTrailingUncaptionedVisualRuns(rootEl);
  }

  function countSubstantialArticleParagraphs(container) {
    if (!container || !container.querySelectorAll) return 0;
    let n = 0;
    container.querySelectorAll('p').forEach((p) => {
      if (((p.textContent || '').replace(/\s+/g, ' ').trim()).length > 140) n += 1;
    });
    return n;
  }

  function removeCnbcDupArticleHeaderFromRoot(root) {
    root.querySelectorAll('[id^="RegularArticle-ArticleHeader"]').forEach((el) => el.remove());
  }

  /** Readability 仅抓到 #root 壳、没有 ArticleBody 时，从当前页拉回正文 DOM */
  function tryReplaceWithLiveCnbcArticleBody(parsedDoc, saveliteRoot, liveDocument) {
    try {
      const host = liveDocument.location && liveDocument.location.hostname;
      if (!host || !/(^|\.)cnbc\.com$/i.test(host)) return false;
      const page = saveliteRoot.querySelector('[id^="readability-page"]') || saveliteRoot;
      if (countSubstantialArticleParagraphs(page) >= 2) return false;
      const liveBody =
        liveDocument.querySelector('.ArticleBody-articleBody[data-module="ArticleBody"]') ||
        liveDocument.querySelector('[data-module="ArticleBody"][class*="ArticleBody-articleBody" i]') ||
        liveDocument.querySelector('[id^="RegularArticle-ArticleBody"][data-module="ArticleBody"]');
      if (!liveBody) return false;
      const kp =
        liveDocument.querySelector('[data-test*="keyPoints" i]') ||
        liveDocument.querySelector('[id*="KeyPoints" i][id^="RegularArticle"]');
      const frag = parsedDoc.createDocumentFragment();
      if (kp && kp.closest('[role="main"], main, article, #MainContentContainer, #root')) {
        const kc = kp.cloneNode(true);
        kc.querySelectorAll('script, noscript').forEach((n) => n.remove());
        frag.appendChild(parsedDoc.importNode(kc, true));
      }
      const bc = liveBody.cloneNode(true);
      bc.querySelectorAll('script, noscript').forEach((n) => n.remove());
      stripExtensionArtifacts(bc);
      const bodyImported = parsedDoc.importNode(bc, true);
      stripExtensionArtifacts(bodyImported);
      removeArticleJunk(bodyImported);
      frag.appendChild(bodyImported);
      page.replaceChildren(frag);
      removeArticleJunk(page);
      return true;
    } catch (_) {
      return false;
    }
  }

  /** Readability 文章题（文件名用）：去标签、留白，不配时用浏览器标题 */
  function readabilityTitleForFilename(readabilityTitle, documentTitleFallback) {
    let t = String(readabilityTitle || '').replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
    if (!t) t = String(documentTitleFallback || '').replace(/\s+/g, ' ').trim();
    return t;
  }

  function directDownloadHtml(html, filename) {
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename || 'page.html';
    a.style.display = 'none';
    (document.body || document.documentElement).appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
    return blob.size;
  }

  function tryReadabilityArticle(opts, pageUrl, pageTitle) {
    if (typeof Readability !== 'function') return null;
    const clone = document.cloneNode(true);
    stripExtensionArtifacts(clone);
    removeArticleJunk(clone);
    if (opts.keepImages) {
      unlazyMediaInRoot(clone.documentElement);
    }
    try {
      const reader = new Readability(clone, {
        docURI: pageUrl,
        allowedVideoRegex: SAVE_LITE_ALLOWED_EMBEDS,
      });
      const article = reader.parse();
      if (!article || !article.content || article.length < 120) return null;

      const parser = new DOMParser();
      const wrapped = `<!DOCTYPE html><html><body><div id="savelite-root">${article.content}</div></body></html>`;
      const doc = parser.parseFromString(wrapped, 'text/html');
      const root = doc.getElementById('savelite-root');
      if (!root) return null;

      stripExtensionArtifacts(doc);
      removeArticleJunk(root);
      removeCnbcDupArticleHeaderFromRoot(root);
      tryReplaceWithLiveCnbcArticleBody(doc, root, document);
      injectMissedVisualsFromLivePage(doc, root, document, opts);
      pruneSaveliteInterleavedGarbage(root, pageUrl);
      removeArticleJunk(root);
      const liveShellCharts =
        document.querySelector(
          'article[data-test*="article" i], article, main [data-module*="Article"], main, [role="main"], [role="article"], #content',
        ) || document.body;
      relaxChartEmbedLayoutInRoot(root, liveShellCharts, pageUrl);
      stripExtensionArtifacts(root);
      processArticleMedia(root, opts.keepImages);

      const { headlineHtml, pageTitleEscaped } = resolveHeadlineAndPageTitle(article.title || pageTitle || '', pageTitle);
      const site = (article.siteName || '').replace(/</g, '&lt;').replace(/>/g, '&gt;');
      const byline = (article.byline || '').replace(/</g, '&lt;').replace(/>/g, '&gt;');
      const pub = (article.publishedTime || '').replace(/</g, '&lt;').replace(/>/g, '&gt;');
      const rawLang = article.lang || document.documentElement.lang || '';
      const lang = rawLang.replace(/[^\w\-]/g, '').slice(0, 24) || 'und';

      const metaParts = [];
      if (site) metaParts.push(site);
      if (pub) metaParts.push(pub);
      const metaLine = metaParts.join(' · ');

      const styleBlock = opts.keepStyles
        ? `<style>${readerCss(false)}</style>`
        : `<style>${readerCss(true)}</style>`;

      const bylineHtml = byline ? `<p class="byline">${byline}</p>` : '';
      const metaHtml = metaLine ? `<p class="meta">${metaLine}</p>` : '';

      const canonical = `<link rel="canonical" href="${String(pageUrl).replace(/"/g, '&quot;')}">`;

      let inner = `<header><h1>${headlineHtml}</h1>${bylineHtml}${metaHtml}</header>${root.innerHTML}`;

      const suggestedFilenameBase = readabilityTitleForFilename(article.title, pageTitle);

      const htmlOut = `<!DOCTYPE html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
${canonical}
<base href="${String(pageUrl).replace(/"/g, '&quot;')}">
<title>${pageTitleEscaped}</title>
${styleBlock}
</head>
<body>
<article>${inner}</article>
</body>
</html>`;
      return { html: htmlOut, suggestedFilenameBase };
    } catch (e) {
      console.warn('SaveLite Readability:', e);
      return null;
    }
  }

  function cleanHTML() {
    const opts = getOptions();
    const pageUrl = document.location.href;
    const pageTitle = document.title || '';

    let readabilityFailed = false;
    if (opts.articleOnly !== false) {
      const extracted = tryReadabilityArticle(opts, pageUrl, pageTitle);
      if (extracted && extracted.html) {
        let html = extracted.html;
        if (opts.minify) {
          html = html.replace(/\n\s+/g, '\n').replace(/\n{3,}/g, '\n\n');
          html = html.replace(/<!--[\s\S]*?-->/g, '');
        }
        return { html, suggestedFilenameBase: extracted.suggestedFilenameBase || pageTitle };
      }
      readabilityFailed = true;
    }

    const doc = document.cloneNode(true);

    doc.querySelectorAll('script').forEach((el) => el.remove());

    if (opts.removeAds) {
      TRACKING_SELECTORS.forEach((sel) => {
        try {
          doc.querySelectorAll(sel).forEach((el) => el.remove());
        } catch (_) {}
      });
      removeArticleJunk(doc);
    }

    processArticleMedia(doc.documentElement, opts.keepImages);
    if (opts.keepImages) {
      relaxChartEmbedLayoutInRoot(doc.body, document.body, pageUrl);
    }
    if (!opts.keepStyles) {
      doc.querySelectorAll('style, link[rel="stylesheet"]').forEach((el) => el.remove());
    } else {
      doc.querySelectorAll('style').forEach((styleEl) => {
        let css = styleEl.textContent;
        css = css.replace(/@font-face\s*\{[^}]*base64[^}]*\}/gi, '');
        css = css.replace(/url\(["']?data:[^)]{500,}\)["']?/g, 'none');
        if (css !== styleEl.textContent) styleEl.textContent = css;
      });

      doc.querySelectorAll('[style]').forEach((el) => {
        const style = el.getAttribute('style');
        if (style && style.includes('base64') && style.length > 500) {
          el.setAttribute('style', style.replace(/url\(["']?data:[^)]{500,}\)["']?/g, 'none'));
        }
      });
    }

    doc.querySelectorAll('style').forEach((styleEl) => {
      let css = styleEl.textContent;
      css = css.replace(/--sf-img-\d+\s*:\s*url\(["']?data:[^)]{500,}\)["']?\s*;?/g, '');
      if (css !== styleEl.textContent) styleEl.textContent = css;
    });

    stripExtensionArtifacts(doc);
    if (opts.removeAds) removeArticleJunk(doc);

    const walker = doc.createTreeWalker(doc.body || doc, NodeFilter.SHOW_COMMENT);
    const comments = [];
    while (walker.nextNode()) comments.push(walker.currentNode);
    comments.forEach((c) => c.parentNode.removeChild(c));

    let html = `<!DOCTYPE html>\n${doc.documentElement.outerHTML}`;

    if (opts.minify) {
      html = html.replace(/\n\s+/g, '\n');
      html = html.replace(/\n{3,}/g, '\n\n');
      html = html.replace(/<!--[\s\S]*?-->/g, '');
    }

    if (readabilityFailed && /<html/i.test(html)) {
      html = html.replace(/<html/i, '<!-- SaveLite: 未抽取到文章主体，已保存整页精简版 -->\n<html');
    }

    return { html, suggestedFilenameBase: pageTitle };
  }

  const opts = getOptions();
  const out = cleanHTML();

  /* 收尾可能包含异步步骤(经济学人图解换静态图需预加载验证),
     调用方(popup / batch)读取结果前会 await window.__saveLiteResultReady */
  window.__saveLiteResultReady = (async () => {
    if (opts.keepImages !== false) {
      try {
        out.html = await embedEconomistAi2htmlImages(out.html);
      } catch (_) {}
    }

    let downloadStarted = false;
    let size = new Blob([out.html]).size;

    if (opts.directDownload) {
      size = directDownloadHtml(out.html, opts.directFilename || 'page.html');
      downloadStarted = true;
    }

    window.__saveLiteResult = {
      html: downloadStarted ? '' : out.html,
      size,
      downloadStarted,
      suggestedFilenameBase: out.suggestedFilenameBase || '',
    };
  })();
})();
