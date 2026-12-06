function execute() {
    return Response.success([
        { title: "最新同人", input: "/tongren/", script: "list.js" },
        { title: "全本同人", input: "/tags-150-0.html", script: "list.js" },
        { title: "连载同人", input: "/tags-151-0.html", script: "list.js" },
        { title: "高分榜单", input: "/rating/", script: "list.js" }
    ]);
}
