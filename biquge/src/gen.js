load("config.js");

function buildPageUrl(url, page) {
    var full = normalizeUrl(url);
    var p = parseInt(page || "1", 10);
    if (isNaN(p) || p <= 1) return full;

    if (/[?&]page=\d+/.test(full)) {
        return full.replace(/([?&]page=)\d+/, "$1" + p);
    }
    if (/_\d+\.html$/.test(full)) {
        return full.replace(/_\d+(\.html)$/, "_" + p + "$1");
    }
    if (/\/\d+\/?$/.test(full)) {
        return full.replace(/\/\d+(\/?)$/, "/" + p + "$1");
    }
    return full + (full.indexOf("?") >= 0 ? "&page=" + p : "?page=" + p);
}

function findNextHref(doc, currentPage) {
    var nextHref = "";
    doc.select("a").forEach(function (a) {
        if (nextHref) return;
        var t = (a.text() + "").trim();
        if (t === "下一页" || t === "下一頁" || t === "下页" || t === ">>") {
            var h = (a.attr("href") + "").trim();
            if (h && h !== "#" && h.indexOf("javascript") < 0) {
                nextHref = h;
            }
        }
    });
    if (nextHref) return (currentPage + 1) + "";
    return null;
}

function execute(url, page) {
    if (!page) page = "1";
    var currentPage = parseInt(page, 10);
    if (isNaN(currentPage) || currentPage < 1) currentPage = 1;

    var res = loadPage(buildPageUrl(url, currentPage));
    if (!res.ok || !res.doc) return Response.error("Không thể tải danh sách (HTTP " + res.status + ")");

    var doc = res.doc;
    var data = [];
    var seen = {};

    doc.select(".result-item, .item, .bookbox, .book-item, ul li, table tr").forEach(function (el) {
        var linkEl = el.select("h3 a[href*=/book/], h4 a[href*=/book/], dt a[href*=/book/], a[href*=/book/]").first();
        if (!linkEl) return;

        var href = (linkEl.attr("href") + "").trim();
        if (!/\/book\/\d+(?:\.html|\/?)$/.test(href)) return;

        var link = normalizeUrl(href);
        if (!link || seen[link]) return;
        seen[link] = true;

        var name = (linkEl.text() + "").trim();
        if (!name) return;

        var imgEl = el.select("img").first();
        var cover = imgEl ? normalizeUrl((imgEl.attr("data-src") + "") || (imgEl.attr("src") + "")) : "";

        var metaEl = el.select("p.text-sm.text-gray-500, .author, span").first();
        var introEl = el.select("p.text-gray-600, dd, .intro").first();
        var meta = metaEl ? (metaEl.text() + "").trim() : "";
        var intro = introEl ? (introEl.text() + "").trim() : "";
        var desc = meta && intro && intro.indexOf(meta) < 0 ? (meta + " - " + intro) : (intro || meta);

        data.push({
            name: name + "",
            link: link + "",
            cover: cover + "",
            description: desc + "",
            host: BASE_URL
        });
    });

    var next = data.length > 0 ? findNextHref(doc, currentPage) : null;
    return Response.success(data, next);
}
