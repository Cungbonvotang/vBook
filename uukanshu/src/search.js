load("config.js");

function execute(key, page) {
    if (!key) return Response.success([]);
    if (!page) page = "1";

    var res = fetch(BASE_URL + "/search", {
        method: "POST",
        headers: {
            "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
            "Referer": BASE_URL + "/"
        },
        body: {
            "searchkey": key,
            "searchtype": "all"
        }
    });

    if (!res.ok) return Response.error("Không thể tìm kiếm: " + res.status);

    var doc = res.html();
    var data = [];
    var seen = {};

    // Trường hợp kết quả khớp duy nhất và trả thẳng trang chi tiết truyện
    var bookTitleEl = doc.select("h1.booktitle").first();
    if (bookTitleEl) {
        var readUrl = doc.select("meta[property=og:novel:read_url]").attr("content");
        var bookId = doc.select("meta[property=og:book_id]").attr("content");
        var directLink = readUrl ? normalizeUrl(readUrl) : (bookId ? BASE_URL + "/book/" + bookId + "/" : "");
        if (directLink) {
            var directCover = doc.select("meta[property=og:image]").attr("content") || buildCoverFromUrl(directLink);
            var directAuthor = doc.select("meta[property=og:novel:author]").attr("content") || doc.select(".booktag a[href*=authorarticle]").text().trim();
            data.push({
                name: bookTitleEl.text().trim(),
                link: directLink,
                cover: normalizeUrl(directCover),
                description: directAuthor,
                host: BASE_URL
            });
            return Response.success(data);
        }
    }

    // Trường hợp trả về danh sách kết quả tìm kiếm
    doc.select(".bookbox, .item, table tr, ul li").forEach(function (el) {
        var linkEl = el.select(".bookname a, h4 a, dt a, .s2 a, a[href*=/book/]").first();
        if (!linkEl) return;
        var link = normalizeUrl(linkEl.attr("href"));
        if (!link || link.indexOf("/book/") < 0 || /\.html$/.test(link) || seen[link]) return;
        seen[link] = true;

        var name = linkEl.text().trim();
        if (!name) return;

        var imgEl = el.select("img").first();
        var cover = imgEl ? normalizeUrl(imgEl.attr("data-src") || imgEl.attr("src")) : "";
        if (!cover) cover = buildCoverFromUrl(link);

        var author = el.select(".author, .s4, dt span").first() ? el.select(".author, .s4, dt span").first().text().trim() : "";
        var desc = el.select(".update, dd").first() ? el.select(".update, dd").first().text().trim() : "";
        var info = author && desc && desc.indexOf(author) < 0 ? (author + " - " + desc) : (desc || author);

        data.push({
            name: name,
            link: link,
            cover: cover,
            description: info,
            host: BASE_URL
        });
    });

    return Response.success(data);
}
