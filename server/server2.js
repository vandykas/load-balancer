import http from "node:http";

const server = new http.Server();

server.on("request", (req, res) => {
    const method = req.method;

    res.writeHead(200, {
        "Content-Type": "text/html",
        "Transfer-Encoding": "chunked"
    });

    res.write("<!DOCTYPE html>");
    res.write("<html><body>");
    res.write("<h1>Server 2, GET</h1>");
    res.end("</body></html>");
});

server.listen({
    host: "127.0.0.2",
    port: 8000
})