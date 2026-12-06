let BASE_URL = "https://www.trxs.cc";
try {
    if (DOMAIN) {
        BASE_URL = String(DOMAIN).replace(/\/+$/, "");
    }
} catch (error) {
}

var BOOK_RE = /\/tongren\/(\d+)\.html/;

// Link chương có hai kiểu: truyện cũ /tongren/6201/1.html,
// truyện mới /view/2-12331-1.html (mỗi trang là một "节", có thể gồm vài chương).
function parseChapUrl(href) {
    let m = /\/tongren\/(\d+)\/(\d+)\.html/.exec(href);
    if (m) return { book: m[1], num: parseInt(m[2]) };
    m = /\/view\/\d+-(\d+)-(\d+)\.html/.exec(href);
    if (m) return { book: m[1], num: parseInt(m[2]) };
    return null;
}

function normalizeUrl(url) {
    url = String(url || "").trim();
    if (url.indexOf("/") === 0 && url.indexOf("//") !== 0) return BASE_URL + url;
    return url.replace(/^(?:https?:\/\/)?(?:[^@\n]+@)?(?:www\.|m\.)?([^:\/\n?]+)/i, BASE_URL);
}

function absUrl(href) {
    href = String(href || "").trim();
    if (!href || href.indexOf("javascript") === 0 || href.indexOf("#") === 0) return "";
    if (href.indexOf("//") === 0) return "https:" + href;
    if (/^https?:\/\//i.test(href)) return normalizeUrl(href);
    if (href.indexOf("/") === 0) return BASE_URL + href;
    return BASE_URL + "/" + href;
}

// trxs.cc trả về GBK mà không ghi charset trong header, nên mặc định giải mã GBK.
function getDoc(url) {
    let response = fetch(url, { headers: { "Referer": BASE_URL + "/" } });
    if (!response.ok) return null;
    let type = String(response.header("content-type") || "").toLowerCase();
    if (type.indexOf("utf-8") !== -1 || type.indexOf("utf8") !== -1) return response.html();
    return response.html("gbk");
}

function firstNonEmpty(doc, selectors) {
    for (let i = 0; i < selectors.length; i++) {
        let els = doc.select(selectors[i]);
        if (els.size() > 0 && String(els.text()).trim()) return els.first();
    }
    return null;
}

function cleanText(s) {
    return String(s || "").replace(/ /g, " ").replace(/\s+/g, " ").trim();
}

// Tên sách trên trang có đuôi trạng thái: "(全本)" hoặc "(1-226)".
function splitStatus(name) {
    name = cleanText(name);
    let m = /^(.*?)\s*[(（]\s*(全本|\d+\s*-\s*\d+)\s*[)）]\s*$/.exec(name);
    if (m) return { name: m[1], status: m[2].replace(/\s+/g, "") };
    return { name: name, status: "" };
}

function imgSrc(img) {
    if (!img) return "";
    let src = img.attr("data-original") || img.attr("data-src") || img.attr("src");
    return absUrl(src);
}

function parseBookList(doc) {
    let items = [];
    let index = {};
    let anchors = doc.select("div.bk > a");
    if (anchors.size() === 0) anchors = doc.select("a[href]");
    anchors.forEach(function (a) {
        let link = absUrl(a.attr("href"));
        if (!BOOK_RE.test(link)) return;
        let titleNode = a.select("h3");
        let rawName = cleanText(titleNode.size() > 0 ? titleNode.text() : (a.attr("title") || a.text()));
        let info = splitStatus(rawName);
        let imgs = a.select("img");
        let cover = imgs.size() > 0 ? imgSrc(imgs.first()) : "";
        let desc = cleanText(a.select("p").text());
        let author = cleanText(a.select("div.author, span.author").text());
        let item = index[link];
        if (!item) {
            item = { name: info.name, link: link, cover: cover, description: desc || author, tag: info.status, host: BASE_URL };
            index[link] = item;
            items.push(item);
            return;
        }
        if (!item.name && info.name) item.name = info.name;
        if (!item.cover && cover) item.cover = cover;
        if (!item.description && (desc || author)) item.description = desc || author;
        if (!item.tag && info.status) item.tag = info.status;
    });
    return items.filter(function (it) { return it.name; });
}

function nextPageUrl(doc, currentUrl) {
    let next = "";
    doc.select("a[href]").forEach(function (a) {
        if (next) return;
        if (cleanText(a.text()) !== "下一页") return;
        let href = absUrl(a.attr("href"));
        if (href && href !== currentUrl) next = href;
    });
    return next;
}
