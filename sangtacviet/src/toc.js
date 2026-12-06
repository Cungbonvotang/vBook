load('config.js');

function execute(url) {
    let key = bookKey(url);
    if (!key) return Response.error("Link truyện không hợp lệ");

    // The book page loads its chapter list itself; ask it for the list the
    // same way and leave the raw answer in the page for us to read.
    let api = "/index.php?ngmar=chapterlist&h=" + key.host + "&bookid=" + key.id + "&sajax=getchapterlist";
    let js = "fetch('" + api + "',{credentials:'include'}).then(function(r){return r.text()}).then(function(t){" +
        "var e=document.createElement('pre');e.id='vbooktoc';e.style.display='none';e.textContent=t;document.body.appendChild(e)})";
    let doc = browse(bookUrl(key), "#vbooktoc", js);
    if (!doc) return Response.error("Không tải được mục lục");

    let data = [];
    let raw = doc.select("#vbooktoc").text();
    try {
        // oridata: "x-/-chapterId-/-name-//-x-/-chapterId-/-name..."
        JSON.parse(raw).oridata.split("-//-").forEach(function (item) {
            let p = item.split("-/-");
            if (p.length < 3 || !p[1]) return;
            data.push({name: p[2].trim(), url: bookUrl(key) + p[1] + "/", host: BASE_URL});
        });
    } catch (error) {
    }
    if (data.length) return Response.success(data);

    // Fallback: chapter links already rendered on the book page.
    let seen = {};
    doc.select("a[href*='/truyen/" + key.host + "/" + key.type + "/" + key.id + "/']").forEach(function (a) {
        let k = bookKey(a.attr("href"));
        if (!k || !k.chapter || seen[k.chapter]) return;
        seen[k.chapter] = true;
        data.push({name: a.text().trim(), url: bookUrl(key) + k.chapter + "/", host: BASE_URL});
    });
    if (!data.length) return Response.error("Không đọc được mục lục. Hãy mở truyện trên web trong app (để qua Cloudflare/đăng nhập) rồi thử lại.");
    return Response.success(data);
}
