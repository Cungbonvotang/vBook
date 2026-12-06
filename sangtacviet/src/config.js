let BASE_URL = "https://sangtacviet.app";
try {
    if (DOMAIN) {
        BASE_URL = DOMAIN;
    }
} catch (error) {
}
BASE_URL = BASE_URL.replace(/\/+$/, "");

function normalizeUrl(url) {
    return url.replace(/^(?:https?:\/\/)?(?:[^@\n]+@)?(?:www\.)?([^:\/\n?]+)/img, BASE_URL);
}

function absUrl(url) {
    if (!url) return "";
    url = url.trim();
    if (url.indexOf("//") === 0) return "https:" + url;
    if (/^https?:\/\/(www\.)?sangtacviet\./.test(url)) return normalizeUrl(url);
    if (url.indexOf("http") === 0) return url;
    return BASE_URL + (url.indexOf("/") === 0 ? "" : "/") + url;
}

// Book: /truyen/{source}/{type}/{bookId}/  Chapter: /truyen/{source}/{type}/{bookId}/{chapterId}/
function bookKey(url) {
    let m = url.match(/\/truyen\/([a-z0-9]+)\/(\d+)\/(\d+)(?:\/(\d+))?/);
    return m ? {host: m[1], type: m[2], id: m[3], chapter: m[4] || ""} : null;
}

function bookUrl(key) {
    return BASE_URL + "/truyen/" + key.host + "/" + key.type + "/" + key.id + "/";
}

// The site is behind Cloudflare and builds most of its content with
// JavaScript, so pages are opened in the app's browser. The reader passes
// the Cloudflare check there once; we then wait until `ready` matches.
function browse(url, ready, js) {
    let browser = Engine.newBrowser();
    try {
        browser.launch(url, 10000);
        if (js) browser.callJs(js, 3000);
        let doc = browser.html();
        for (let i = 0; i < 10 && doc && ready && doc.select(ready).size() === 0; i++) {
            browser.callJs("1", 1500);
            doc = browser.html();
        }
        return doc;
    } finally {
        browser.close();
    }
}

function capitalize(text) {
    return text.replace(/(^|\s)(\S)/g, function (m, s, c) {
        return s + c.toUpperCase();
    });
}

// Search results and the home lists share the same markup.
function parseBookList(doc) {
    let data = [];
    doc.select("#searchviewdiv a.booksearch").forEach(function (e) {
        let img = e.select("img").first();
        let tags = [e.select(".searchbookauthor").text().trim()];
        // First tags are the source site and the status, e.g. "qidian", "Còn Tiếp".
        let plain = e.select("span.searchtag");
        for (let i = 0; i < plain.size() && i < 2; i++) tags.push(plain.get(i).text().trim());
        data.push({
            name: capitalize(e.select(".searchbooktitle").first().text().trim()),
            link: absUrl(e.attr("href")),
            cover: img ? absUrl(img.attr("src")) : "",
            description: tags.filter(Boolean).join(" · "),
            host: BASE_URL
        });
    });
    return data;
}

function nextPage(doc) {
    let next = doc.select(".pagination li.active + li").first();
    let text = next ? next.text().trim() : "";
    return /^\d+$/.test(text) ? text : null;
}

// Chapter text is one <i> per translated phrase plus <br> line breaks.
function chapterText(box) {
    box.select("span[style*='color:gray']").remove();
    return box.html()
        .replace(/<br\s*\/?>/gi, "\n")
        .replace(/<[^>]+>/g, "")
        .replace(/&nbsp;/g, " ")
        .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, "\"").replace(/&#39;/g, "'").replace(/&amp;/g, "&")
        .split("\n")
        .map(function (line) { return line.replace(/[ \t]+/g, " ").trim(); })
        .filter(function (line) { return line && !/^@Bạn đang đọc/.test(line); })
        .join("<br>");
}
