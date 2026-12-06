load('config.js');
load('gbk.js');
function execute(query, page) {
    query = cleanText(query);
    let url;
    if (page) {
        url = page;
    } else {
        if (!query) return Response.success([], "");
        url = BASE_URL + "/e/search/index.php?searchget=1&show=title&keyboard=" + gbkEncode(query);
    }
    let doc = getDoc(url);
    if (!doc) return Response.error("Không tải được trang tìm kiếm");

    // Trang báo của EmpireCMS ("信息提示"): không có kết quả, hoặc tìm quá nhanh.
    let title = cleanText(doc.select("title").text());
    if (title.indexOf("信息提示") !== -1) {
        let msg = cleanText(doc.select("body").text()).replace(/如果您的浏览器.*$/, "").trim();
        if (msg.indexOf("没有搜索到") !== -1) return Response.success([], "");
        return Response.error(msg || title);
    }

    let items = parseBookList(doc);
    let next = items.length > 0 ? nextPageUrl(doc, url) : "";
    return Response.success(items, next);
}
