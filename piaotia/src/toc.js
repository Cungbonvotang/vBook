load('config.js');

function execute(url) {
    let key = bookKey(url);
    if (!key) return Response.error("Link truyện không hợp lệ");
    let base = BASE_URL + "/html/" + key.a + "/" + key.id + "/";
    let doc = fetchDoc(base);
    if (!doc) return Response.error("Không tải được mục lục");

    let data = [];
    doc.select(".centent ul li a").forEach(function (a) {
        let href = a.attr("href");
        if (!/^\d+\.html$/.test(href)) return;
        data.push({name: a.text().trim(), url: base + href, host: BASE_URL});
    });
    return Response.success(data);
}
