load('config.js');

function execute(url) {
    let id = bookId(url);
    if (!id) return Response.error("Link truyện không hợp lệ");
    let doc = fetchDoc(BASE_URL + "/book/" + id + ".html");
    if (!doc) return Response.error("Không tải được thông tin truyện");

    let book = doc.select(".book").first();
    if (!book) return Response.error("Không tìm thấy thông tin truyện");

    // <h2><span><i>作者：</i>…</span><span><i>字数：</i>…</span>…</h2>
    let info = {};
    let lines = [];
    book.select(".right h2 span").forEach(function (span) {
        let text = span.text().trim();
        let m = text.match(/^(.+?)[：:]\s*(.*)$/);
        if (!m) return;
        info[m[1]] = m[2];
        lines.push(m[1] + "：" + m[2]);
    });
    let latest = book.select(".status a").first();
    if (latest) lines.push("最新章节：" + latest.text().trim());

    let intro = book.select(".intro p").html() || book.select(".intro").html().replace(/^\s*小说简介：/, "");
    let status = info["状态"] || info["狀態"] || "";

    return Response.success({
        name: book.select(".right h1").text().trim(),
        cover: cover(book.select(".cover img").first()),
        author: book.select(".right h2 a[href*='/author/']").text().trim() || info["作者"] || "",
        description: intro.replace(/　　/g, "<br>").replace(/^(\s*<br>)+/, "").trim(),
        detail: lines.join("<br>"),
        ongoing: !/完结|完結|完本|全本/.test(status),
        host: BASE_URL
    });
}
