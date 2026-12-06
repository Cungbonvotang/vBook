load("config.js");

function buildPageUrl(url, page) {
    var full = normalizeUrl(url);
    var p = parseInt(page || "1", 10);
    if (isNaN(p) || p < 1) p = 1;

    if (/\/class_(\d+)_\d+\.html$/.test(full)) {
        return full.replace(/(\/class_\d+_)\d+(\.html)$/, "$1" + p + "$2");
    }
    if (/\/top\/([a-zA-Z]+)_\d+\.html$/.test(full)) {
        return full.replace(/(\/top\/[a-zA-Z]+_)\d+(\.html)$/, "$1" + p + "$2");
    }
    if (/\/quanben\/?$/.test(full)) {
        return p === 1 ? full : full.replace(/\/?$/, "/" + p + ".html");
    }
    if (/\/quanben\/\d+\.html$/.test(full)) {
        return full.replace(/(\/quanben\/)\d+(\.html)$/, "$1" + p + "$2");
    }
    return full;
}

function parseBookList(doc) {
    var data = [];
    var seen = {};

    var cards = doc.select(".bookbox, .item, .panel-body .row > div");
    if (cards.size() > 0) {
        cards.forEach(function (el) {
            var linkEl = el.select(".bookname a, h4 a, dt a, a[href*=/book/]").first();
            if (!linkEl) return;
            var link = normalizeUrl(linkEl.attr("href"));
            if (!link || link.indexOf("/book/") < 0 || /\.html$/.test(link) || seen[link]) return;
            seen[link] = true;

            var name = linkEl.text().trim();
            if (!name) return;

            var imgEl = el.select("img").first();
            var cover = imgEl ? normalizeUrl(imgEl.attr("data-src") || imgEl.attr("src")) : "";
            if (!cover) cover = buildCoverFromUrl(link);

            var author = el.select(".author, dt span").text().trim();
            var intro = el.select(".update, dd, .bookintro, p").first() ? el.select(".update, dd, .bookintro, p").first().text().trim() : "";
            var desc = author && intro && intro.indexOf(author) < 0 ? (author + " - " + intro) : (intro || author);

            data.push({
                name: name,
                link: link,
                cover: cover,
                description: desc,
                host: BASE_URL
            });
        });
    }

    if (data.length === 0) {
        doc.select("table tr, ul li").forEach(function (el) {
            var linkEl = el.select(".s2 a, td a[href*=/book/], a[href*=/book/]").first();
            if (!linkEl) return;
            var link = normalizeUrl(linkEl.attr("href"));
            if (!link || link.indexOf("/book/") < 0 || /\.html$/.test(link) || seen[link]) return;
            seen[link] = true;

            var name = linkEl.text().trim();
            if (!name) return;

            var author = el.select(".s4, .author, span").last() ? el.select(".s4, .author, span").last().text().trim() : "";
            data.push({
                name: name,
                link: link,
                cover: buildCoverFromUrl(link),
                description: author,
                host: BASE_URL
            });
        });
    }

    return data;
}

function findNextPage(doc, currentPage) {
    var nextEl = doc.select("#pagelink a.next, .pagination a[rel=next], a.next").first();
    if (!nextEl) {
        doc.select("a").forEach(function (a) {
            if (nextEl) return;
            var t = a.text().trim();
            if (t === "下一頁" || t === "下一页" || t === "下頁" || t === ">>") {
                nextEl = a;
            }
        });
    }
    if (nextEl) {
        var href = (nextEl.attr("href") || "").trim();
        if (href && href !== "#" && href.indexOf("javascript") < 0) {
            return (currentPage + 1) + "";
        }
    }
    return null;
}

function execute(url, page) {
    if (!page) page = "1";
    var currentPage = parseInt(page, 10);
    if (isNaN(currentPage) || currentPage < 1) currentPage = 1;

    var targetUrl = buildPageUrl(url, currentPage);
    var res = fetch(targetUrl);
    if (!res.ok) return Response.error("Không thể tải danh sách: " + res.status);

    var doc = res.html();
    var data = parseBookList(doc);
    var next = data.length > 0 ? findNextPage(doc, currentPage) : null;

    return Response.success(data, next);
}
