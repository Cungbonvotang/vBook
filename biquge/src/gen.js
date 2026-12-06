load('config.js');

function execute(url, page) {
    let doc = fetchDoc(absUrl(page || url));
    if (!doc) return Response.error("Không tải được danh sách truyện");

    let data = parseBookList(doc);
    return Response.success(data, data.length ? nextLink(doc) : null);
}
