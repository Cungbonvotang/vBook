load('config.js');

function execute(key, page) {
    let url = page || BASE_URL + "/search/?searchkey=" + encodeURIComponent(key) + "&submit=";
    let doc = fetchDoc(url);
    if (!doc) return Response.error("Không tìm được: " + key);

    let data = parseBookList(doc);
    return Response.success(data, data.length ? nextLink(doc) : null);
}
