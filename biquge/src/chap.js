load('config.js');

function pageText(doc) {
    let box = doc.select("#chaptercontent").first();
    if (!box) return "";
    let lines = [];
    box.select("p").forEach(function (p) {
        let line = p.text().replace(/ /g, " ").trim();
        if (line) lines.push(line);
    });
    return lines.join("<br>");
}

function execute(url) {
    let doc = fetchDoc(normalizeUrl(url));
    if (!doc) return Response.error("Không tải được nội dung chương");

    let parts = [pageText(doc)];
    // Long chapters are split into pages: the title ends with "（1 / 3）"
    // and the bottom link reads "下一页" until the last page.
    for (let i = 0; i < 20; i++) {
        let next = doc.select("#next_url").first();
        if (!next || !/下一[页頁]/.test(next.text())) break;
        doc = fetchDoc(absUrl(next.attr("href")));
        if (!doc) break;
        parts.push(pageText(doc));
    }

    let text = parts.filter(Boolean).join("<br>");
    if (!text) return Response.error("Không tìm thấy nội dung chương");
    return Response.success(text);
}
