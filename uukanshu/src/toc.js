load("config.js");

function execute(url) {
    url = url.replace(/^(?:https?:\/\/)?(?:[^@\n]+@)?(?:www\.)?([^:\/\n?]+)/img, BASE_URL);
    if (url.slice(-1) !== "/") url = url + "/";

    var res = fetch(url);
    if (!res.ok) return Response.error("Không thể tải mục lục: " + res.status);

    var doc = res.html();
    var data = [];
    var seen = {};

    var links = doc.select("#list-chapterAll dd a");
    if (links.size() === 0) {
        links = doc.select("dd > a[href*=/book/]");
    }

    links.forEach(function (el) {
        var href = (el.attr("href") || "").trim();
        var name = el.text().trim();
        if (!href || !name) return;

        var fullUrl = normalizeUrl(href);
        if (seen[fullUrl]) return;
        seen[fullUrl] = true;

        data.push({
            name: name,
            url: fullUrl,
            host: BASE_URL
        });
    });

    return Response.success(data);
}
