load('config.js');

function execute(url) {
    let key = bookKey(url);
    if (!key) return Response.error("Link truyện không hợp lệ");
    let doc = fetchDoc(bookUrl(key));
    if (!doc) return Response.error("Không tải được thông tin truyện");

    let content = doc.select("#centerm");
    let info = bookInfo(doc);

    let category = infoValue(info, "类\\s*别");
    let genres = [];
    GENRES.forEach(function (g) {
        if (g[0] === category) genres.push({title: g[0], input: "/booksort" + g[1] + "/0/1.html", script: "gen.js"});
    });

    let intro = content.select("div[style*='float:left']").html();
    let at = intro.indexOf("内容简介");
    intro = at >= 0 ? intro.substring(intro.indexOf("<br", at)) : "";

    let status = infoValue(info, "文章状态");
    let img = content.select("img[src*='/files/article/image/']").first();
    return Response.success({
        name: content.select("h1").text().trim(),
        cover: img ? absUrl(img.attr("src")) : coverUrl(key),
        author: infoValue(info, "作\\s*者"),
        description: cleanHtml(intro.replace(/\n|\u3000{2,}/g, "<br>")),
        detail: [
            "类别：" + category,
            "状态：" + status,
            "字数：" + infoValue(info, "全文长度"),
            "更新：" + infoValue(info, "最后更新")
        ].join("<br>"),
        genres: genres,
        ongoing: !/完成|完本|全本|完结/.test(status),
        host: BASE_URL
    });
}
