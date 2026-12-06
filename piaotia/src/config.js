let BASE_URL = "https://www.piaotia.com";
try {
    if (DOMAIN) {
        BASE_URL = DOMAIN;
    }
} catch (error) {
}
BASE_URL = BASE_URL.replace(/\/+$/, "");

const GENRES = [
    ["玄幻魔法", 1], ["武侠修真", 2], ["都市言情", 3], ["历史军事", 4], ["网游竞技", 5],
    ["科幻小说", 6], ["恐怖灵异", 7], ["同人漫画", 8], ["其他类型", 9]
];

function absUrl(url) {
    if (!url) return "";
    url = url.trim();
    if (url.indexOf("//") === 0) return "https:" + url;
    if (url.indexOf("http") === 0) return url.replace(/^https?:\/\/(www\.)?piaotia\.com/, BASE_URL);
    return BASE_URL + (url.indexOf("/") === 0 ? "" : "/") + url;
}

// Books live at /bookinfo/{a}/{id}.html, chapters at /html/{a}/{id}/{chapter}.html.
function bookKey(url) {
    let m = url.match(/\/(?:bookinfo|html|files\/article\/image)\/(\d+)\/(\d+)/);
    return m ? {a: m[1], id: m[2]} : null;
}

function bookUrl(key) {
    return BASE_URL + "/bookinfo/" + key.a + "/" + key.id + ".html";
}

function coverUrl(key) {
    return BASE_URL + "/files/article/image/" + key.a + "/" + key.id + "/" + key.id + "s.jpg";
}

// Pages are GBK unless the request asked for charset=utf-8.
function fetchDoc(url, charset, options) {
    let response = fetch(url, options);
    if (!response.ok) return null;
    return response.html(charset || "gbk");
}

// Category, ranking and search pages all use the same table:
// name | latest chapter | author | size | updated | status.
function parseBookTable(doc) {
    let data = [];
    doc.select("table.grid tr").forEach(function (tr) {
        let tds = tr.select("td");
        if (tds.size() < 3) return;
        let a = tds.get(0).select("a[href*=bookinfo]").first();
        if (!a) return;
        let key = bookKey(a.attr("href"));
        if (!key) return;
        let latest = tds.get(1).text().trim();
        let author = tds.get(2).text().trim();
        data.push({
            name: a.text().trim(),
            link: bookUrl(key),
            cover: coverUrl(key),
            description: author + (latest ? " · " + latest : ""),
            host: BASE_URL
        });
    });
    return data;
}

function nextPage(doc) {
    let next = doc.select("#pagelink a.next").first();
    return next ? next.attr("href") : "";
}

// Book page info table, one cell per line ("作    者：xxx").
function bookInfo(doc) {
    let lines = [];
    doc.select("#centerm td").forEach(function (td) {
        if (td.select("td, table").size() === 0) lines.push(td.text().trim());
    });
    return lines.join("\n");
}

function infoValue(text, label) {
    let m = text.match(new RegExp(label + "：\\s*([^\\n]*)"));
    return m ? m[1].trim() : "";
}

function cleanHtml(html) {
    return html
        .replace(/<!--[\s\S]*?-->/g, "")
        .replace(/<script[\s\S]*?<\/script>/gi, "")
        .replace(/<br\s*\/?>/gi, "<br>")
        .replace(/<(?!br>)[^>]+>/g, "")
        .replace(/&nbsp;| /g, " ")
        .replace(/[ \t　]*<br>[ \t　]*/g, "<br>")
        .replace(/\s*\n\s*/g, "")
        .replace(/(<br>){2,}/g, "<br>")
        .replace(/^(<br>)+|(<br>)+$/g, "")
        .trim();
}
