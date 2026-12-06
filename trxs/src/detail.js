load('config.js');
function execute(url) {
    url = normalizeUrl(url);
    let doc = getDoc(url);
    if (!doc) return Response.error("Không tải được trang truyện");

    let titleNode = firstNonEmpty(doc, ["div.infos h1", "div.book_info h1", "h1"]);
    let info = splitStatus(titleNode ? titleNode.text() : "");

    let pics = doc.select("div.pic img");
    let cover = pics.size() > 0 ? imgSrc(pics.first()) : "";
    if (!cover) {
        doc.select("img").forEach(function (img) {
            if (!cover && imgSrc(img).indexOf("/d/file/") !== -1) cover = imgSrc(img);
        });
    }
    if (!cover) cover = absUrl(doc.select("meta[property='og:image']").attr("content"));

    let author = "";
    let authorUrl = "";
    doc.select("a[href]").forEach(function (a) {
        if (author) return;
        let href = absUrl(a.attr("href"));
        if (href.indexOf("/author/") !== -1 && cleanText(a.text())) {
            author = cleanText(a.text());
            authorUrl = href;
        }
    });

    let description = cleanText(doc.select("div.booktips + p").text());
    if (!description) description = cleanText(doc.select("meta[name='description']").attr("content"));

    let detail = cleanText(doc.select("div.infos div.date, div.book_info div.date").text());
    if (!detail) {
        detail = (author ? "作者：" + author : "");
    }
    if (info.status) detail = (detail ? detail + "<br>" : "") + "状态：" + (info.status === "全本" ? "全本" : "连载 " + info.status);

    let genres = [];
    if (authorUrl) genres.push({ title: "作者：" + author, input: authorUrl, script: "list.js" });

    return Response.success({
        name: info.name,
        author: author,
        cover: cover,
        description: description,
        detail: detail,
        url: url,
        type: "novel",
        format: "novel",
        ongoing: info.status !== "全本",
        locale: "zh-CN",
        genres: genres
    });
}
