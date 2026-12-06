load('config.js');

function execute(url) {
    let key = bookKey(url);
    if (!key) return Response.error("Link truyện không hợp lệ");
    let doc = browse(bookUrl(key), "#book_name2");
    if (!doc) return Response.error("Không tải được thông tin truyện");

    // "Thông tin" block: one line per field, e.g. "Tác giả:     Thập nguyệt hồng nhật".
    let info = {};
    let lines = [];
    doc.select(".blk-body.ib-100").forEach(function (e) {
        let text = e.text().replace(/ /g, " ").replace(/\s+/g, " ").trim();
        let m = text.match(/^([^:]{1,20}):\s*(.*)$/);
        if (!m) return;
        info[m[1].trim()] = m[2].trim();
        lines.push(m[1].trim() + ": " + m[2].trim());
    });
    let chapters = doc.select("#noofchapter").text().trim();
    if (chapters) lines.push("Số chương: " + chapters);
    let status = doc.select("#bookstatus").text().trim();
    if (status) lines.push("Trạng thái: " + status);

    let name = doc.select("#book_name2").text().trim() || doc.select("#oriname").text().trim();
    let author = doc.select("i.cap h2").text().trim() || info["Tác giả"] || "";
    let cover = doc.select("#thumb-prop").attr("src") || doc.select("meta[property='og:image']").attr("content");
    let summary = doc.select("#book-sumary").html()
        .replace(/<br\s*\/?>/gi, "\n")
        .replace(/<[^>]+>/g, "")
        .split("\n")
        .map(function (line) { return line.trim(); })
        .filter(Boolean)
        .join("<br>");

    return Response.success({
        name: name,
        cover: absUrl(cover),
        author: author,
        description: summary,
        detail: lines.join("<br>"),
        ongoing: !/hoàn thành|full|hoàn/i.test(status),
        host: BASE_URL
    });
}
