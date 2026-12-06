load('config.js');

function execute(url) {
    let doc = fetchDoc(BASE_URL + "/book/" + bookId(url) + ".html");
    if (!doc) return Response.error("Không tải được thông tin truyện");

    let info = doc.select("div.booknav2");
    let genres = [];
    info.select("p a[href*='/novels/']").forEach(function (e) {
        let input = e.attr("href").replace(/^https?:\/\/[^\/]+/, "").replace(/_\d+\.html$/, "_{0}.html");
        if (input.indexOf("{0}") < 0) return;
        genres.push({title: e.text().trim(), input: input, script: "gen.js"});
    });
    let detail = [];
    info.select("p").forEach(function (e) {
        detail.push(e.text().trim());
    });
    let status = info.text();

    return Response.success({
        name: info.select("h1 > a").text().trim() || info.select("h1").text().trim(),
        cover: cover(doc.select("div.bookimg2 img")),
        author: info.select("p a[href*=author]").text().trim() || info.select("p:nth-child(2) > a").text().trim(),
        description: doc.select("div.navtxt > p").html(),
        detail: detail.join("<br>"),
        genres: genres,
        ongoing: !/全本|完本|完結|完结/.test(status),
        host: BASE_URL
    });
}
