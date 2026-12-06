load('config.js');

function execute(url, page) {
    let doc = fetchDoc(absUrl(page || url));
    if (!doc) return Response.error("Không tải được danh sách truyện");

    let data = parseBookTable(doc);
    let next = nextPage(doc);
    return Response.success(data, data.length && next ? next : null);
}
