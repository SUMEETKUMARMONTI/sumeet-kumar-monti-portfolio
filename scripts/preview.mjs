// The managed Cloud preview terminates HTTPS and forwards HTTP to this port.
// The Compose gateway stays bound to loopback.
import http from 'node:http'
http.createServer((req,res)=>{
 const upstream=http.request({hostname:'127.0.0.1',port:8088,path:req.url,method:req.method,headers:req.headers},reply=>{
  const headers={...reply.headers}
  if(headers['set-cookie'])headers['set-cookie']=headers['set-cookie'].map(c=>c.includes('Secure')?c:c+'; Secure')
  res.writeHead(reply.statusCode,headers)
  reply.pipe(res)
 })
 upstream.on('error',()=>{if(!res.headersSent)res.writeHead(503);res.end('PrepPath is starting. Please retry shortly.')})
 req.pipe(upstream)
}).listen(3000,'0.0.0.0')
