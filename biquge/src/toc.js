load('config.js');

function execute(url) {
    let id = bookId(url);
    if (!id) return Response.error("Link truyện không hợp lệ");
    let doc = fetchDoc(BASE_URL + "/book/" + id + "/");
    if (!doc) return Response.error("Không tải được mục lục");

    let data = [];
    let seen = {};
    doc.select(".list-chapter .booklist ul li a").forEach(function (a) {
        let href = absUrl(a.attr("href"));
        if (!/\/book\/\d+\/\d+\.html/.test(href) || seen[href]) return;
        seen[href] = true;
        data.push({name: a.text().trim(), url: href, host: BASE_URL});
    });
    return Response.success(data);
}
