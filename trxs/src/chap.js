load('config.js');
function execute(url) {
    url = normalizeUrl(url);
    let doc = getDoc(url);
    if (!doc) return Response.error("Không tải được chương");

    // Trang kiểu /view/... là một "节" có thể gồm vài chương: giữ tên trong mục lục,
    // không lấy tiêu đề chương đầu tiên đè lên.
    let isSection = /\/view\/\d+-\d+-\d+\.html/.test(url);
    let title = "";
    if (!isSection) {
        doc.select("h1, h2").forEach(function (h) {
            let t = cleanText(h.text());
            if (!title && /第.+[章节回]|^\d+/.test(t)) title = t;
        });
    }

    let box = firstNonEmpty(doc, [
        "div.read_chapterDetail",
        "#content",
        "div.content",
        "div.read_content",
        "#chaptercontent",
        "div.chapter_content"
    ]);
    if (!box) box = guessContentBox(doc);
    if (!box) return Response.error("Không tìm thấy nội dung chương");

    // Giữ h1-h3 trong khối nội dung: với trang "节" đó là tiêu đề các chương bên trong.
    box.select("script, style, ins, iframe, a, div.read_chapterName, div.page, div.pages").remove();
    let html = String(box.html()).replace(/<!--[\s\S]*?-->/g, "");
    // jsoup chèn xuống dòng khi in HTML; chỉ đổi "\n" thành <br> khi chương là chữ trơn.
    if (!/<(p|br|h\d)[\s>\/]/i.test(html)) html = html.replace(/\r?\n/g, "<br>");
    else html = html.replace(/\s*\r?\n\s*/g, "");
    html = html.replace(/&nbsp;/g, " ")
        .replace(/(<br\s*\/?>\s*){2,}/gi, "<br><br>")
        .replace(/^(\s*<br\s*\/?>\s*)+|(\s*<br\s*\/?>\s*)+$/gi, "")
        .trim();
    if (!cleanText(html.replace(/<[^>]+>/g, ""))) return Response.error("Chương trống");
    return Response.success(html, title);
}

// Khi trang đổi tên khối nội dung: tính lượng chữ không nằm trong link của từng div,
// rồi chọn div nhỏ nhất vẫn giữ được gần hết lượng chữ ấy (bỏ được menu, chân trang).
function guessContentBox(doc) {
    let divs = doc.select("div");
    let scores = [];
    let max = 0;
    divs.forEach(function (d) {
        let s = cleanText(d.text()).length - cleanText(d.select("a").text()).length;
        scores.push(s);
        if (s > max) max = s;
    });
    if (max < 100) return null;
    let best = null;
    let bestLen = 0;
    for (let i = 0; i < scores.length; i++) {
        if (scores[i] < max * 0.9) continue;
        let d = divs.get(i);
        let len = String(d.html()).length;
        if (!best || len < bestLen) {
            best = d;
            bestLen = len;
        }
    }
    return best;
}
