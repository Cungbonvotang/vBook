load('config.js');

function execute(url, page) {
    page = page || "1";
    let doc = fetchDoc(BASE_URL + url.replace("{0}", page));
    if (!doc) return Response.error("Không tải được danh sách truyện");

    let data = parseBookList(doc);
    let next = data.length > 0 ? String(parseInt(page, 10) + 1) : null;
    return Response.success(data, next);
}
