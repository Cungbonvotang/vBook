let BASE_URL = "https://twkan.com";
try {
    if (DOMAIN) {
        BASE_URL = DOMAIN;
    }
} catch (error) {
}
try {
    if (CONFIG_URL) {
        BASE_URL = CONFIG_URL;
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
    if (url.indexOf("http") === 0) return url;
    return BASE_URL + (url.indexOf("/") === 0 ? "" : "/") + url;
}

function bookId(url) {
    let m = url.match(/\/(?:book|txt)\/(\d+)/);
    return m ? m[1] : "";
}

function isChallenge(text) {
    return /<title>\s*(Just a moment|Attention Required)/i.test(text);
}

// twkan sits behind Cloudflare. A plain request usually works once the app
// has the clearance cookie; otherwise load the page in the app's browser so
// the reader can pass the check, then read the HTML from there.
function fetchDoc(url, options) {
    let response = fetch(url, options);
    if (response.ok) {
        let text = response.text();
        if (!isChallenge(text)) return Html.parse(text);
    }
    if (options && options.method === "POST") return null;

    let browser = Engine.newBrowser();
    try {
        browser.launch(url, 15000);
        let doc = browser.html();
        if (doc && !isChallenge(doc.html())) return doc;
    } finally {
        browser.close();
    }
    return null;
}

function cover(img) {
    let src = img.attr("data-src") || img.attr("src");
    return absUrl(src);
}

// Book cards on the category and search pages share the same markup.
function parseBookList(doc) {
    let data = [];
    doc.select(".newbox li, #article_list_content li").forEach(function (e) {
        let a = e.select(".newnav h3 > a:not([class])").first() || e.select("h3 > a").first();
        if (!a) return;
        data.push({
            name: a.text().trim(),
            link: absUrl(a.attr("href")),
            cover: cover(e.select(".imgbox img")),
            description: e.select(".zxzj > p").text().replace("最近章節", "").replace("最近章节", "").trim(),
            host: BASE_URL
        });
    });
    return data;
}

function cleanHtml(html) {
    return html
        .replace(/<!--[\s\S]*?-->/g, "")
        .replace(/&nbsp;/g, " ")
        .replace(/\n/g, "<br>")
        .replace(/(<br\s*\/?>\s*){2,}/g, "<br>")
        .replace(/^(\s*<br\s*\/?>\s*)+|(\s*<br\s*\/?>\s*)+$/g, "")
        .trim();
}
