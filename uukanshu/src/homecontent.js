load("config.js");

function execute(url, page) {
    var res = fetch(BASE_URL + "/");
    if (!res.ok) return Response.error("Không thể tải trang chủ: " + res.status);

    var doc = res.html();
    var data = [];
    var seen = {};

    if (url.indexOf("#fengtui") >= 0) {
        doc.select("#fengtui .item").forEach(function (el) {
            var linkEl = el.select("dt a, .image a").first();
            if (!linkEl) return;
            var link = normalizeUrl(linkEl.attr("href"));
            if (!link || seen[link]) return;
            seen[link] = true;

            var imgEl = el.select("img").first();
            var cover = imgEl ? normalizeUrl(imgEl.attr("data-src") || imgEl.attr("src")) : buildCoverFromUrl(link);
            var author = el.select("dt span").text().trim();
            var intro = el.select("dd").text().trim();
            var desc = author ? (author + (intro ? " - " + intro : "")) : intro;

            data.push({
                name: el.select("dt a").text().trim() || linkEl.text().trim(),
                link: link,
                cover: cover || buildCoverFromUrl(link),
                description: desc,
                host: BASE_URL
            });
        });
    } else if (url.indexOf("#gengxin") >= 0) {
        doc.select("#gengxin ul li").forEach(function (el) {
            var linkEl = el.select(".s2 a").first();
            if (!linkEl) return;
            var link = normalizeUrl(linkEl.attr("href"));
            if (!link || seen[link]) return;
            seen[link] = true;

            var author = el.select(".s4").text().trim();
            var latest = el.select(".s3 a").text().trim();
            var cat = el.select(".s1").text().trim();
            var descParts = [];
            if (author) descParts.push(author);
            if (cat) descParts.push(cat);
            if (latest) descParts.push(latest);

            data.push({
                name: linkEl.text().trim(),
                link: link,
                cover: buildCoverFromUrl(link),
                description: descParts.join(" · "),
                host: BASE_URL
            });
        });
    } else {
        var selector = url.indexOf("#zuixin") >= 0 ? "#zuixin ul li" : "#fengyou ul li";
        doc.select(selector).forEach(function (el) {
            var linkEl = el.select("a[href*=/book/]").first();
            if (!linkEl) return;
            var link = normalizeUrl(linkEl.attr("href"));
            if (!link || seen[link]) return;
            seen[link] = true;

            var author = el.select("span").text().trim();
            data.push({
                name: linkEl.text().trim(),
                link: link,
                cover: buildCoverFromUrl(link),
                description: author,
                host: BASE_URL
            });
        });
    }

    return Response.success(data);
}
