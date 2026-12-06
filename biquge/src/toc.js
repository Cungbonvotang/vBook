load("config.js");

function parseChapters(doc) {
    var list = [];
    var seen = {};
    var links = doc.select(".booklist li a");
    if (links.size() === 0) {
        links = doc.select("#list dd a, .chapterlist li a");
    }

    links.forEach(function (el) {
        var href = (el.attr("href") + "").trim();
        var name = (el.text() + "").trim();
        if (!href || !name) return;

        var fullUrl = normalizeUrl(href);
        if (!fullUrl || seen[fullUrl]) return;
        seen[fullUrl] = true;

        list.push({
            name: name + "",
            url: fullUrl + "",
            host: BASE_URL
        });
    });

    return list;
}

function execute(url) {
    url = normalizeHost(url);

    var res = loadPage(url);
    if (!res.ok || !res.doc) return Response.error("Không thể tải mục lục (HTTP " + res.status + ")");

    var doc = res.doc;
    var tocLinkEl = doc.select("a.chapterlist").first();
    if (tocLinkEl) {
        var tocHref = normalizeUrl(tocLinkEl.attr("href") + "");
        if (tocHref && tocHref !== url) {
            var tocRes = loadPage(tocHref);
            if (tocRes.ok && tocRes.doc) {
                doc = tocRes.doc;
            }
        }
    }

    var chapters = parseChapters(doc);

    if (chapters.length === 0 && /\/book\/\d+\.html$/.test(url)) {
        var altUrl = url.replace(/\.html$/, "/");
        var altRes = loadPage(altUrl);
        if (altRes.ok && altRes.doc) {
            chapters = parseChapters(altRes.doc);
        }
    }

    return Response.success(chapters);
}
