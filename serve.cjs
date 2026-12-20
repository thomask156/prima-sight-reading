const fs=require("node:fs")
require("node:http").createServer((req,res)=>{
 const file=req.url==='/'?'index.html':req.url.slice(1)
 if(!/^[\w.-]+\.(js|css|html|woff2|svg)$/.test(file)||!fs.existsSync(file)){res.writeHead(404);return res.end()}
 res.setHeader('Content-Type',({js:'text/javascript',css:'text/css',html:'text/html',woff2:'font/woff2',svg:'image/svg+xml'})[file.split('.').pop()])
 fs.createReadStream(file).pipe(res)
}).listen(5179,'127.0.0.1')
