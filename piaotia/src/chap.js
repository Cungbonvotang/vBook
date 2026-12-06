load('config.js');

function execute(url) {
    let doc = fetchDoc(absUrl(url));
    if (!doc) return Response.error("Không tải được nội dung chương");

    // The chapter text is not wrapped in any element: it sits loose in the
    // body between the ad tables under the title and the "翻页上AD" comment.
    let html = doc.select("body").html();
    let end = html.indexOf("翻页上AD开始");
    if (end < 0) return Response.error("Không tìm thấy nội dung chương");
    html = html.substring(0, html.lastIndexOf("<!--", end));
    let start = html.lastIndexOf("</table>");
    if (start < 0) start = html.search(/<\/h1>/i);
    html = html.substring(start).replace(/^<\/(table|h1)>/i, "");

    // Some chapters repeat their title as the first line.
    let text = cleanHtml(html).replace(/^第[^<]{1,12}章[^<]{0,30}<br>/, "");
    if (!text) return Response.error("Không tìm thấy nội dung chương");
    return Response.success(text);
}
