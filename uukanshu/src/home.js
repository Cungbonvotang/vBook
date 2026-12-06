load("config.js");

function execute() {
    return Response.success([
        { title: "熱門推薦", input: "/#fengtui", script: "homecontent.js" },
        { title: "閱讀排行", input: "/top/allvisit_1.html", script: "gen.js" },
        { title: "最新小說", input: "/#zuixin", script: "homecontent.js" },
        { title: "最近更新", input: "/#gengxin", script: "homecontent.js" },
        { title: "全本小說", input: "/quanben/", script: "gen.js" }
    ]);
}
