load('config.js');

// Ask the book page for its chapter list the same way the page itself does,
// and copy what the page rendered, leaving both in the DOM for us to read.
function collectJs(key) {
    let api = "/index.php?ngmar=chapterlist&h=" + key.host + "&bookid=" + key.id + "&sajax=getchapterlist";
    return "(function(){" +
        "function put(id,t){var e=document.getElementById(id)||document.createElement('pre');e.id=id;e.style.display='none';e.textContent=t;document.body.appendChild(e)}" +
        "fetch('" + api + "',{credentials:'include'}).then(function(r){return r.text()})" +
        ".then(function(t){put('vbooktoc',t)},function(e){put('vbooktoc','ERR '+e)});" +
        "})()";
}

// The rendered list (a.listchapitem) keeps the chapter id in its attributes
// (onclick/data-*), not in href; dump them for the fallback.
var DUMP_ITEMS = "(function(){var o=[].map.call(document.querySelectorAll('a.listchapitem'),function(a){" +
    "var x={text:a.textContent};[].forEach.call(a.attributes,function(t){x[t.name]=t.value});return x});" +
    "var e=document.getElementById('vbookitems')||document.createElement('pre');e.id='vbookitems';e.style.display='none';" +
    "e.textContent=JSON.stringify(o);document.body.appendChild(e)})()";

function fromApi(key, raw) {
    let data = [];
    try {
        // oridata: "x-/-chapterId-/-name-//-x-/-chapterId-/-name..."
        JSON.parse(raw).oridata.split("-//-").forEach(function (item) {
            let p = item.split("-/-");
            if (p.length < 3 || !/^\d+$/.test(p[1])) return;
            data.push({name: p[2].trim(), url: bookUrl(key) + p[1] + "/", host: BASE_URL});
        });
    } catch (error) {
    }
    return data;
}

function fromItems(key, raw) {
    let data = [];
    try {
        JSON.parse(raw).forEach(function (item) {
            let id = "";
            Object.keys(item).forEach(function (k) {
                if (id || k === "text" || k === "title") return;
                let v = String(item[k]);
                let m = v.match(new RegExp(key.id + "\\D+(\\d{3,})")) || (/^data-/.test(k) && v.match(/^(\d{3,})$/));
                if (m && m[1] !== key.id) id = m[1];
            });
            if (id) data.push({name: item.text.trim(), url: bookUrl(key) + id + "/", host: BASE_URL});
        });
    } catch (error) {
    }
    return data;
}

function execute(url) {
    let key = bookKey(url);
    if (!key) return Response.error("Link truyện không hợp lệ");

    let browser = Engine.newBrowser();
    let data = [];
    try {
        browser.launch(bookUrl(key), 10000);
        browser.callJs(collectJs(key), 3000);
        let doc = browser.html();
        for (let i = 0; i < 10 && doc && doc.select("#vbooktoc").size() === 0; i++) {
            browser.callJs("1", 1500);
            doc = browser.html();
        }
        if (doc) data = fromApi(key, doc.select("#vbooktoc").text());
        if (!data.length) {
            browser.callJs(DUMP_ITEMS, 1000);
            doc = browser.html();
            if (doc) data = fromItems(key, doc.select("#vbookitems").text());
        }
    } finally {
        browser.close();
    }
    if (!data.length) return Response.error("Không đọc được mục lục. Hãy mở truyện trên web trong app (để qua Cloudflare/đăng nhập) rồi thử lại.");
    return Response.success(data);
}
