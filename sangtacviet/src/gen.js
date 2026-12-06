load('config.js');

function execute(url, page) {
    page = page || "1";
    let doc = browse(BASE_URL + "/" + url + "&p=" + page, "#searchviewdiv a.booksearch");
    if (!doc) return Response.error("Không tải được danh sách truyện");

    let data = parseBookList(doc);
    return Response.success(data, data.length ? nextPage(doc) : null);
}
