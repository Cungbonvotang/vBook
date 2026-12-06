load('config.js');

function execute(key, page) {
    let doc = fetchDoc(BASE_URL + "/modules/article/search.php", {
        method: "POST",
        body: {
            "searchkey": key,
            "searchtype": "all"
        }
    });
    if (!doc) return Response.error("Không tìm được: " + key);

    let data = parseBookList(doc);
    if (data.length) return Response.success(data);

    // An exact title match redirects straight to the book page.
    let title = doc.select("div.booknav2 > h1 > a").first();
    if (title) {
        return Response.success([{
            name: title.text().trim(),
            link: absUrl(title.attr("href")),
            cover: cover(doc.select("div.bookimg2 img")),
            description: doc.select("div.booknav2 > p a[href*=author]").text().trim(),
            host: BASE_URL
        }]);
    }
    return Response.success([]);
}
