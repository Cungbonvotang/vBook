function execute() {
    let hosts = [
        ["Qidian", "qidian"], ["Fanqie", "fanqie"], ["Qimao", "qimao"], ["69shu", "69shu"],
        ["Faloo", "faloo"], ["Ciweimao", "ciweimao"], ["SFACG", "sfacg"], ["Tấn Giang", "jjwxc"],
        ["Sáng tác", "sangtac"]
    ];
    return Response.success(hosts.map(function (h) {
        return {title: h[0], input: "?find=&host=" + h[1] + "&minc=0&sort=viewweek&step=1&tag=", script: "gen.js"};
    }));
}
