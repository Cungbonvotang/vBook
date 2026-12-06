load('config.js');

function execute(url) {
    let doc = fetchDoc(BASE_URL + "/ajax_novels/chapterlist/" + bookId(url) + ".html");
    if (!doc) return Response.error("Không tải được mục lục");

    let data = [];
    let seen = {};
    doc.select("ul > li > a").forEach(function (e) {
        let href = absUrl(e.attr("href"));
        if (!href || seen[href]) return;
        seen[href] = true;
        data.push({
            name: e.text().trim(),
            url: href,
            host: BASE_URL
        });
    });
    return Response.success(data);
}
