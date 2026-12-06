load("config.js");

function execute(key, page) {
    if (!key) return Response.success([]);
    if (!page) page = "1";
    var currentPage = parseInt(page, 10);
    if (isNaN(currentPage) || currentPage < 1) currentPage = 1;

    var searchUrl = BASE_URL + "/search/?searchkey=" + encodeURIComponent(key) + "&page=" + currentPage;
    var res = loadPage(searchUrl);
    if (!res.ok || !res.doc) return Response.error("Không thể tìm kiếm (HTTP " + res.status + ")");

    var doc = res.doc;
    var data = [];
    var seen = {};

    doc.select(".result-item").forEach(function (el) {
        var linkEl = el.select("h3 a").first();
        if (!linkEl) return;

        var link = normalizeUrl(linkEl.attr("href") + "");
        if (!link || seen[link]) return;
        seen[link] = true;

        var name = (linkEl.text() + "").trim();
        if (!name) return;

        var imgEl = el.select("img").first();
        var cover = imgEl ? normalizeUrl((imgEl.attr("data-src") + "") || (imgEl.attr("src") + "")) : "";

        var metaText = (el.select("p.text-sm.text-gray-500.mb-1").text() + "").trim();
        var author = metaText ? metaText.replace(/\s*\|.*$/, "").trim() : "";
        var kind = metaText && metaText.indexOf("|") >= 0 ? metaText.replace(/^.*\|\s*/, "").trim() : "";
        var lastChap = (el.select("p.text-sm.text-teal-700 a").text() + "").trim();
        var intro = (el.select("p.text-gray-600.text-sm.line-clamp-2.mb-2").text() + "").trim();

        var descParts = [];
        if (author) descParts.push(author);
        if (kind) descParts.push(kind);
        if (lastChap) descParts.push(lastChap);
        if (intro) descParts.push(intro);

        data.push({
            name: name + "",
            link: link + "",
            cover: cover + "",
            description: descParts.join(" · ") + "",
            host: BASE_URL
        });
    });

    var next = null;
    if (data.length > 0) {
        doc.select("a").forEach(function (a) {
            if (next) return;
            var t = (a.text() + "").trim();
            if (t === "下一页" || t === "下一頁") {
                var h = (a.attr("href") + "").trim();
                if (h && h !== "#" && h.indexOf("javascript") < 0) {
                    next = (currentPage + 1) + "";
                }
            }
        });
    }

    return Response.success(data, next);
}
