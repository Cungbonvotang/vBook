load("config.js");

function cleanHtml(html) {
    if (!html) return "";
    html = (html + "").replace(/&nbsp;/g, " ");
    html = html.replace(/[\u200b-\u200f\ufeff]/g, "");
    html = html.replace(/www\.biquge\.tw/gi, "");
    html = html.replace(/biquge\.tw/gi, "");
    html = html.replace(/本章未完[^<\n]*下一页[^<\n]*/g, "");
    html = html.replace(/请记住本书首发域名[^<\n]*/g, "");
    html = html.replace(/(?:<br\s*\/?>\s*){3,}/gi, "<br><br>");
    html = html.replace(/<p>\s*<\/p>/gi, "");
    return html.trim();
}

function extractBody(doc) {
    var contentEl = doc.select("#chaptercontent").first();
    if (!contentEl) contentEl = doc.select(".read-content, #content").first();
    if (!contentEl) return "";

    contentEl.select("script, style, iframe, ins, .con_ad, .dahengfu, div[class*=ad], a").remove();
    return cleanHtml(contentEl.html() + "");
}

function findNextPage(doc) {
    var nextEl = doc.select("#next_url").first();
    if (nextEl) {
        var t = (nextEl.text() + "").trim();
        if (t === "下一页" || t === "下一頁") {
            return normalizeUrl(nextEl.attr("href") + "");
        }
    }

    var found = "";
    doc.select("a").forEach(function (a) {
        if (found) return;
        var text = (a.text() + "").trim();
        if (text === "下一页" || text === "下一頁") {
            var href = (a.attr("href") + "").trim();
            if (href && href !== "#" && href.indexOf("javascript") < 0) {
                found = normalizeUrl(href);
            }
        }
    });
    return found || null;
}

function execute(url) {
    url = normalizeHost(url);
    var parts = [];
    var seen = {};
    var currentUrl = url;
    var guard = 0;

    while (currentUrl && !seen[currentUrl] && guard < 15) {
        seen[currentUrl] = true;
        guard++;

        var res = loadPage(currentUrl);
        if (!res.ok || !res.doc) {
            if (parts.length > 0) break;
            return Response.error("Không thể tải nội dung chương (HTTP " + res.status + ")");
        }

        var body = extractBody(res.doc);
        if (body) parts.push(body);

        currentUrl = findNextPage(res.doc);
    }

    if (parts.length === 0) {
        return Response.error("Không tìm thấy nội dung chương");
    }

    return Response.success(parts.join("<br><br>") + "");
}
