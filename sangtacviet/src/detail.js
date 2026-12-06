load('config.js');

function execute(url) {
    let key = bookKey(url);
    if (!key) return Response.error("Link truyện không hợp lệ");
    let doc = browse(bookUrl(key), "#oriname, #book_name2");
    if (!doc) return Response.error("Không tải được thông tin truyện");

    let name = doc.select("#book_name2").first();
    let oriname = doc.select("#oriname").text().trim();
    let author = doc.select("i.cap").attr("onclick").replace(/^.*findinname=([^'"&]*).*$/, "$1");
    try {
        author = decodeURIComponent(author);
    } catch (error) {
    }
    let cover = doc.select("meta[property='og:image']").attr("content");
    let description = doc.select(".blk:has(.fa-water) .blk-body").html();

    return Response.success({
        name: name ? name.text().trim() : oriname,
        cover: cover ? absUrl(cover).replace(/\/cdn\/images\/nc\.jpg$/, "https://static.sangtacvietcdn.xyz/img/bookcover256.jpg") : "",
        author: author,
        description: description,
        detail: (oriname ? "Tên gốc: " + oriname + "<br>" : "") + "Nguồn: " + key.host,
        host: BASE_URL
    });
}
