load('config.js');

function execute(url) {
    let doc = fetchDoc(normalizeUrl(url));
    if (!doc) return Response.error("Không tải được nội dung chương");

    let content = doc.select("#txtcontent0");
    if (!content.size()) return Response.error("Không tìm thấy nội dung chương");
    content.select("h1, div, script, style, ins").remove();

    let htm = cleanHtml(content.html())
        .replace(/^\s*第[\d零一二三四五六七八九十百千萬万]+章.*?<br>/, "")
        .replace(/【麻煩您動動手指，把本網站分享到Facebook臉書，這樣我們能堅持運營下去】/g, "")
        .replace(/💘🎈 ６９şнυ𝕩\.𝕔ό𝕞 ♨🐧/g, "")
        .replace(/\(本章完\)|（本章完）/g, "");
    return Response.success(cleanHtml(htm));
}
