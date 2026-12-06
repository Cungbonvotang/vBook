load("config.js");

function execute(url) {
    url = url.replace(/^(?:https?:\/\/)?(?:[^@\n]+@)?(?:www\.)?([^:\/\n?]+)/img, BASE_URL);
    if (url.slice(-1) !== "/") url = url + "/";

    var res = fetch(url);
    if (!res.ok) return Response.error("Không thể tải thông tin truyện: " + res.status);

    var doc = res.html();

    var name = doc.select("meta[property=og:title]").attr("content").trim();
    if (!name) name = doc.select("h1.booktitle").text().trim();

    var cover = doc.select("meta[property=og:image]").attr("content").trim();
    if (!cover) {
        var imgEl = doc.select("img.thumbnail").first();
        cover = imgEl ? imgEl.attr("src").trim() : "";
    }
    cover = cover ? normalizeUrl(cover) : buildCoverFromUrl(url);

    var author = doc.select("meta[property=og:novel:author]").attr("content").trim();
    if (!author) author = doc.select(".booktag a[href*=authorarticle]").text().trim();

    var category = doc.select("meta[property=og:novel:category]").attr("content").trim();
    var status = doc.select("meta[property=og:novel:status]").attr("content").trim();
    if (!status) status = doc.select(".booktag span.red").text().trim();

    var updateTime = doc.select("meta[property=og:novel:update_time]").attr("content").trim();
    var latestChap = doc.select("meta[property=og:novel:latest_chapter_name]").attr("content").trim();

    var introEl = doc.select(".bookintro").first();
    var description = "";
    if (introEl) {
        introEl.select("img").remove();
        description = introEl.html().trim();
    }
    if (!description) {
        description = doc.select("meta[property=og:description]").attr("content").trim();
    }

    var wordCount = "";
    doc.select(".booktag span.blue").forEach(function (sp) {
        var t = sp.text().trim();
        if (t.indexOf("字") >= 0) wordCount = t;
    });

    var detailParts = [];
    if (author) detailParts.push("Tác giả: " + author);
    if (category) detailParts.push("Thể loại: " + category);
    if (wordCount) detailParts.push("Số chữ: " + wordCount);
    if (status) detailParts.push("Trạng thái: " + status);
    if (latestChap) detailParts.push("Mới nhất: " + latestChap);
    if (updateTime) detailParts.push("Cập nhật: " + updateTime);

    var ongoing = status.indexOf("全本") < 0 && status.indexOf("完結") < 0 && status.indexOf("完结") < 0 && status.indexOf("完本") < 0;

    var genres = [];
    doc.select("ol.breadcrumb a[href*=/class_]").forEach(function (el) {
        var title = el.text().trim();
        var href = el.attr("href").trim();
        if (title && href) {
            genres.push({
                title: title,
                input: href,
                script: "gen.js"
            });
        }
    });

    return Response.success({
        name: name,
        cover: cover,
        author: author,
        description: description,
        detail: detailParts.join("<br>"),
        host: BASE_URL,
        ongoing: ongoing,
        genres: genres
    });
}
