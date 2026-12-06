load('config.js');

function execute() {
    let data = GENRES.map(function (g) {
        return {title: g[0], input: "/booksort" + g[1] + "/0/1.html", script: "gen.js"};
    });
    data.push({title: "全部文章", input: "/booksort/0/1.html", script: "gen.js"});
    return Response.success(data);
}
