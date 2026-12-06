let BASE_URL = "https://www.biquge.tw";
try {
    if (DOMAIN) {
        BASE_URL = DOMAIN;
    }
} catch (error) {
}
BASE_URL = BASE_URL.replace(/\/+$/, "");

function normalizeUrl(url) {
    return url.replace(/^(?:https?:\/\/)?(?:[^@\n]+@)?(?:www\.|m\.)?([^:\/\n?]+)/img, BASE_URL);
}

function absUrl(url) {
    if (!url) return "";
    url = url.trim().replace(/&amp;/g, "&");
    if (url.indexOf("//") === 0) return "https:" + url;
    if (/^https?:\/\/(www\.|m\.)?biquge\.tw/.test(url)) return normalizeUrl(url);
    if (url.indexOf("http") === 0) return url;
    return BASE_URL + (url.indexOf("/") === 0 ? "" : "/") + url;
}

function bookId(url) {
    let m = url.match(/\/book\/(\d+)/);
    return m ? m[1] : "";
}

function isChallenge(text) {
    return /<title>\s*(Just a moment|Attention Required)/i.test(text);
}

// The site is behind Cloudflare. A plain request works once the app holds
// the clearance cookie; otherwise open the page in the app's browser so the
// reader can pass the check there.
function fetchDoc(url) {
    let response = fetch(url);
    if (response.ok) {
        let text = response.text();
        if (!isChallenge(text)) return Html.parse(text);
    }
    let browser = Engine.newBrowser();
    try {
        browser.launch(url, 15000);
        let doc = browser.html();
        for (let i = 0; i < 8 && doc && isChallenge(doc.html()); i++) {
            browser.callJs("1", 2000);
            doc = browser.html();
        }
        if (doc && !isChallenge(doc.html())) return doc;
    } finally {
        browser.close();
    }
    return null;
}

function cover(img) {
    if (!img) return "";
    let src = img.attr("data-src") || img.attr("src");
    return /nocover/.test(src) ? "" : absUrl(src);
}

// Book lists come in two layouts: search results (.result-card) and the
// .item cards used for recommendations and lists.
function parseBookList(doc) {
    let data = [];
    let seen = {};
    function add(a, img, author, extra) {
        if (!a) return;
        let link = absUrl(a.attr("href"));
        if (!/\/book\/\d+\.html/.test(link) || seen[link]) return;
        seen[link] = true;
        data.push({
            name: (a.attr("title") || a.text()).trim(),
            link: link,
            cover: cover(img),
            description: [author, extra].filter(Boolean).join(" · "),
            host: BASE_URL
        });
    }
    doc.select(".result-card").forEach(function (e) {
        add(e.select("a.book-title").first(), e.select(".book-cover img").first(),
            e.select(".book-meta .author").text().trim(), e.select(".book-meta .badge").text().trim());
    });
    doc.select(".item").forEach(function (e) {
        add(e.select("dt a").first() || e.select("a[href*='/book/']").first(), e.select(".cover img, img").first(),
            e.select(".author").text().trim(), e.select(".more span").first() ? e.select(".more span").first().text().trim() : "");
    });
    return data;
}

// "下一页" / "下一頁" link, or null on the last page.
function nextLink(doc) {
    let next = null;
    doc.select("a").forEach(function (a) {
        if (!next && /^下一[页頁]/.test(a.text().trim())) next = absUrl(a.attr("href"));
    });
    return next;
}
