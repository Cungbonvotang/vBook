load('config.js');

function execute(key, page) {
    page = page || "1";
    let url = BASE_URL + "/?find=&findinname=" + encodeURIComponent(key) + "&minc=0&tag=&p=" + page;
    let doc = browse(url, "#searchviewdiv a.booksearch, .pagination");
    if (!doc) return Response.error("Không tìm được: " + key);

    let data = parseBookList(doc);
    return Response.success(data, data.length ? nextPage(doc) : null);
}
