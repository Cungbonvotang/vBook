load("config.js");

function getChapterBase(url) {
    var clean = (url || "").replace(/\?.*$/, "").replace(/\.html$/i, "");
    return clean.replace(/_\d+$/, "");
}

function cleanHtml(html) {
    if (!html) return "";
    html = html.replace(/&nbsp;/g, " ");
    html = html.replace(/[\u200b-\u200f\ufeff]/g, "");
    html = html.replace(/UU看書\s*uukanshu\.cc/gi, "");
    html = html.replace(/uukanshu\.cc/gi, "");
    html = html.replace(/請記住本站域名[^<\n]*/g, "");
    html = html.replace(/本章未完[^<\n]*下一頁[^<\n]*/g, "");
    html = html.replace(/(?:<br\s*\/?>\s*){3,}/gi, "<br><br>");
    html = html.replace(/<p>\s*<\/p>/gi, "");
    return html.trim();
}

function extractPageContent(doc) {
    var contentEl = doc.select(".readcotent").first();
    if (!contentEl) contentEl = doc.select("#content, .readcontent, .content").first();
    if (!contentEl) return "";

    contentEl.select("script, style, iframe, ins, .ad_content, .gad2, .read_ad, div[class*=ad], a").remove();
    return cleanHtml(contentEl.html());
}

function findNextChapterPart(doc, chapBase) {
    var nextEl = doc.select("#linkNext, a.next").first();
    if (!nextEl) {
        doc.select("a").forEach(function (a) {
            if (nextEl) return;
            var t = a.text().trim();
            if (t === "下一頁" || t === "下一页") {
                nextEl = a;
            }
        });
    }
    if (!nextEl) return null;

    var nextHref = normalizeUrl(nextEl.attr("href"));
    if (!nextHref) return null;

    if (nextHref.indexOf(chapBase + "_") === 0) {
        return nextHref;
    }
    return null;
}

function execute(url) {
    url = url.replace(/^(?:https?:\/\/)?(?:[^@\n]+@)?(?:www\.)?([^:\/\n?]+)/img, BASE_URL);
    var chapBase = getChapterBase(url);
    var parts = [];
    var visited = {};
    var currentUrl = url;
    var guard = 0;

    while (currentUrl && !visited[currentUrl] && guard < 15) {
        visited[currentUrl] = true;
        guard++;

        var res = fetch(currentUrl);
        if (!res.ok) {
            if (parts.length > 0) break;
            return Response.error("Không thể tải nội dung chương: " + res.status);
        }

        var doc = res.html();
        var chunk = extractPageContent(doc);
        if (chunk) parts.push(chunk);

        currentUrl = findNextChapterPart(doc, chapBase);
    }

    if (parts.length === 0) {
        return Response.error("Không tìm thấy nội dung chương");
    }

    return Response.success(parts.join("<br><br>"));
}
