load('config.js');
function execute(input, page) {
    let url = page;
    if (!url) {
        url = absUrl(input || "/tongren/");
        // App bỏ dấu "/" cuối của URL; thư mục như /tongren cần trả lại.
        if (!/\.html?$/i.test(url) && url.indexOf("?") === -1 && !/\/$/.test(url)) url += "/";
    }
    let doc = getDoc(url);
    if (!doc) return Response.error("Không tải được trang: " + url);
    let items = parseBookList(doc);
    let next = items.length > 0 ? nextPageUrl(doc, url) : "";
    return Response.success(items, next);
}
