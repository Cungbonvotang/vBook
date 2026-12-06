load("config.js");

function execute(url, page) {
    var res = loadPage(normalizeUrl(url || "/"));
    if (!res.ok || !res.doc) return Response.error("Không thể tải trang chủ (HTTP " + res.status + "). Hãy mở thử trang trong trình duyệt vBook nếu gặp Cloudflare.");

    var doc = res.doc;
    var data = [];
    var seen = {};

    doc.select(".result-item, .item, .bookbox, .book-item, ul li, dl").forEach(function (el) {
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

        var authorEl = el.select(".author, p.text-gray-500, span").first();
        var introEl = el.select("p.text-gray-600, dd, .intro").first();
        var author = authorEl ? (authorEl.text() + "").trim() : "";
        var intro = introEl ? (introEl.text() + "").trim() : "";
        var desc = author && intro && intro.indexOf(author) < 0 ? (author + " - " + intro) : (intro || author);

        data.push({
            name: name + "",
            link: link + "",
            cover: cover + "",
            description: desc + "",
            host: BASE_URL
        });
    });

    return Response.success(data);
}
