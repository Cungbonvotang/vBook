load('config.js');
function execute(url) {
    url = normalizeUrl(url);
    let bookMatch = BOOK_RE.exec(url);
    let bookId = bookMatch ? bookMatch[1] : "";
    let doc = getDoc(url);
    if (!doc) return Response.error("Không tải được mục lục");

    let chapters = collect(doc.select("div.book_list a[href]"), bookId);
    if (chapters.length === 0) {
        // Không có khối mục lục quen thuộc thì quét cả trang, rồi xếp theo số chương
        // để nút "đọc từ đầu" hay "chương mới nhất" không chen lên đầu.
        chapters = collect(doc.select("a[href]"), bookId);
        chapters.sort(function (x, y) { return x.num - y.num; });
    }

    let result = chapters.map(function (c) { return { name: c.name, url: c.url, host: c.host }; });
    if (result.length === 0) return Response.error("Không tìm thấy chương nào");
    return Response.success(result);
}

function collect(anchors, bookId) {
    let chapters = [];
    let seen = {};
    anchors.forEach(function (a) {
        let href = absUrl(a.attr("href"));
        let c = parseChapUrl(href);
        if (!c || (bookId && c.book !== bookId)) return;
        let name = cleanText(a.text()).replace(/^(最新章节|最新|最近更新|开始阅读|立即阅读|从头阅读|在线阅读)\s*[:：]?\s*/, "");
        let looksLikeChapter = /第|章|节|^\d/.test(name);
        if (seen[href]) {
            // Nút như "在线阅读" trỏ tới chương 1: giữ tên thật của chương nếu gặp sau.
            if (looksLikeChapter && seen[href].weak) {
                seen[href].name = name;
                seen[href].weak = false;
            }
            return;
        }
        let chap = { name: name || ("第" + c.num + "节"), url: href, host: BASE_URL, num: c.num, weak: !looksLikeChapter };
        seen[href] = chap;
        chapters.push(chap);
    });
    return chapters;
}
