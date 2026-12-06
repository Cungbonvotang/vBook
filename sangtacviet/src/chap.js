load('config.js');

function execute(url) {
    let doc = browse(normalizeUrl(url), "#content-container .contentbox[id^='cld-'] i");
    if (!doc) return Response.error("Không tải được nội dung chương");

    let box = doc.select("#content-container .contentbox[id^='cld-']").first();
    let text = box ? chapterText(box) : "";
    if (!text) return Response.error("Chương chưa tải xong hoặc cần đăng nhập. Hãy mở chương trên web trong app rồi thử lại.");
    return Response.success(text);
}
