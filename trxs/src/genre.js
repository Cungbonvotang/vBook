load('config.js');
function execute() {
    let genres = [];
    let seen = {};
    let doc = getDoc(BASE_URL + "/m_tags.html");
    if (doc) {
        doc.select("a[href]").forEach(function (a) {
            let href = absUrl(a.attr("href"));
            let title = cleanText(a.text());
            if (!title || seen[href]) return;
            if (!/\/tags-\d+-0\.html$/.test(href) && !/\/tongren\/?$/.test(href)) return;
            // Mục VIP cần tài khoản hội viên nên không đưa vào.
            if (/vip/i.test(title)) return;
            seen[href] = true;
            genres.push({ title: title, input: href, script: "list.js" });
        });
    }
    if (genres.length === 0) {
        genres = [
            { title: "同人", input: BASE_URL + "/tongren/", script: "list.js" },
            { title: "全本", input: BASE_URL + "/tags-150-0.html", script: "list.js" },
            { title: "连载", input: BASE_URL + "/tags-151-0.html", script: "list.js" }
        ];
    }
    return Response.success(genres);
}
