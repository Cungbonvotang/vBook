load("config.js");

function execute(url) {
    url = normalizeHost(url);

    var detailUrl = url;
    if (/\/book\/\d+\/?$/.test(detailUrl)) {
        detailUrl = detailUrl.replace(/\/?$/, ".html");
    }

    var res = loadPage(detailUrl);
    if ((!res.ok || !res.doc) && detailUrl !== url) {
        res = loadPage(url);
    }
    if (!res.ok || !res.doc) return Response.error("Không thể tải thông tin truyện (HTTP " + res.status + ")");

    var html = res.html + "";
    var doc = res.doc;

    var name = (doc.select("h1 a").text() + "").trim();
    if (!name) name = (doc.select("h1").text() + "").trim();
    if (!name) name = (doc.select("meta[property=og:title]").attr("content") + "").trim();

    var author = (doc.select("h2 span:first-of-type a").text() + "").trim();
    if (!author) author = (doc.select("meta[property=og:novel:author]").attr("content") + "").trim();

    var wordCount = (doc.select("h2 span:nth-of-type(2)").text() + "").replace(/字数[:：]?/, "").trim();
    var lastChapter = (doc.select(".status a").text() + "").trim();
    if (!lastChapter) lastChapter = (doc.select("meta[property=og:novel:latest_chapter_name]").attr("content") + "").trim();

    var coverEl = doc.select(".cover img").first();
    var cover = coverEl ? normalizeUrl((coverEl.attr("data-src") + "") || (coverEl.attr("src") + "")) : "";
    if (!cover) cover = normalizeUrl((doc.select("meta[property=og:image]").attr("content") + "").trim());

    var status = "";
    var updated = "";
    var statusMatch = html.match(/状态：\s*<\/i>\s*([^<]+)</);
    if (statusMatch) status = statusMatch[1].trim();
    if (!status) status = (doc.select("meta[property=og:novel:status]").attr("content") + "").trim();

    var updatedMatch = html.match(/更新：\s*<\/i>\s*([^<]+)</);
    if (updatedMatch) updated = updatedMatch[1].trim();
    if (!updated) updated = (doc.select("meta[property=og:novel:update_time]").attr("content") + "").trim();

    var introEl = doc.select(".intro p").first();
    var description = introEl ? (introEl.html() + "").trim() : "";
    if (!description) {
        var introBox = doc.select(".intro").first();
        description = introBox ? (introBox.text() + "").trim() : "";
    }
    if (!description) {
        description = (doc.select("meta[property=og:description]").attr("content") + "").trim();
    }

    var detailParts = [];
    if (author) detailParts.push("Tác giả: " + author);
    if (wordCount) detailParts.push("Số chữ: " + wordCount);
    if (status) detailParts.push("Trạng thái: " + status);
    if (lastChapter) detailParts.push("Mới nhất: " + lastChapter);
    if (updated) detailParts.push("Cập nhật: " + updated);

    var ongoing = status.indexOf("完结") < 0 && status.indexOf("完本") < 0 && status.indexOf("全本") < 0 && status.indexOf("完結") < 0;

    return Response.success({
        name: name + "",
        cover: cover + "",
        author: author + "",
        description: description + "",
        detail: detailParts.join("<br>") + "",
        host: BASE_URL,
        ongoing: ongoing
    });
}
