load('config.js');

function execute(key, page) {
    // charset=utf-8 makes the site accept a UTF-8 key and answer in UTF-8.
    let doc = fetchDoc(BASE_URL + "/modules/article/search.php", "utf-8", {
        queries: {searchkey: key, searchtype: "articlename", charset: "utf-8"}
    });
    if (!doc) return Response.error("Không tìm được: " + key);

    let data = parseBookTable(doc);
    if (data.length) return Response.success(data);

    // A single match redirects to the (GBK) book page: read its id from the
    // cover path, which survives the wrong charset, and load it properly.
    let img = doc.select("#centerm img[src*='/files/article/image/']").first();
    let book = img ? bookKey(img.attr("src")) : null;
    if (book) {
        let info = fetchDoc(bookUrl(book));
        let name = info ? info.select("#centerm h1").text().trim() : "";
        return Response.success([{
            name: name || key,
            link: bookUrl(book),
            cover: coverUrl(book),
            description: info ? infoValue(bookInfo(info), "作\\s*者") : "",
            host: BASE_URL
        }]);
    }
    return Response.success([]);
}
