// AWS simulada: DynamoDB (dynalite) + Lambda real + autorizador JWT fake + Cognito fake
process.env.AWS_REGION='sa-east-1';process.env.AWS_ACCESS_KEY_ID='x';process.env.AWS_SECRET_ACCESS_KEY='x';
const http=require('http'),dynalite=require('dynalite');let THR=Number(process.env.THROTTLE||0);
const {DynamoDBClient,CreateTableCommand}=require('@aws-sdk/client-dynamodb');
(async()=>{
 await new Promise(r=>dynalite({createTableMs:0}).listen(4567,r));
 process.env.DDB_ENDPOINT='http://localhost:4567';process.env.TABLE='dados';
 const c=new DynamoDBClient({endpoint:process.env.DDB_ENDPOINT});
 await c.send(new CreateTableCommand({TableName:'dados',AttributeDefinitions:[{AttributeName:'pk',AttributeType:'S'},{AttributeName:'sk',AttributeType:'S'},{AttributeName:'ts',AttributeType:'N'}],KeySchema:[{AttributeName:'pk',KeyType:'HASH'},{AttributeName:'sk',KeyType:'RANGE'}],
  GlobalSecondaryIndexes:[{IndexName:'porTs',KeySchema:[{AttributeName:'pk',KeyType:'HASH'},{AttributeName:'ts',KeyType:'RANGE'}],Projection:{ProjectionType:'ALL'},ProvisionedThroughput:{ReadCapacityUnits:10,WriteCapacityUnits:10}}],ProvisionedThroughput:{ReadCapacityUnits:10,WriteCapacityUnits:10}}));
 const objs=new Map();await new Promise(r=>http.createServer(async(q,s)=>{const ch=[];q.on('data',d=>ch.push(d));await new Promise(r=>q.on('end',r));
  if(q.method==='PUT'){objs.set(q.url.split('?')[0],Buffer.concat(ch));s.writeHead(200,{ETag:'"x"'});return s.end()}
  if(q.method==='DELETE'){objs.delete(q.url.split('?')[0]);s.writeHead(204);return s.end()}
  const o=objs.get(q.url.split('?')[0]);if(!o){s.writeHead(404,{'content-type':'application/xml'});return s.end('<Error><Code>NoSuchKey</Code></Error>')}s.writeHead(200,{'content-type':'image/jpeg','content-length':o.length});s.end(o)}).listen(4569,r));
 process.env.S3_ENDPOINT='http://localhost:4569';process.env.BUCKET='fotos';
 const fotos=require('./fotos.js').handler;
 const {handler}=require('./handler.js');
 const users={'admin@lab.com':{pw:'Temp1234',temp:true},'vet@lab.com':{pw:'Senha123',temp:false}};const tokens=new Map();
 const cors={'access-control-allow-origin':'*','access-control-allow-headers':'authorization,content-type,x-amz-target','access-control-allow-methods':'GET,POST,OPTIONS'};
 const tok=(u,ms=3600)=>{const t='tok_'+Math.random().toString(36).slice(2);tokens.set(t,{u,exp:Date.now()+ms*1000});return t};
 global.SHORT=false;
 http.createServer(async(q,s)=>{let b='';q.on('data',d=>b+=d);await new Promise(r=>q.on('end',r));
  if(q.method==='OPTIONS'){s.writeHead(204,cors);return s.end()}
  const url=new URL(q.url,'http://x');
  if(url.pathname==='/cognito/'){const tgt=(q.headers['x-amz-target']||'').split('.').pop();const j=JSON.parse(b||'{}');const send=(st,o)=>{s.writeHead(st,{...cors,'content-type':'application/x-amz-json-1.1'});s.end(JSON.stringify(o))};
   if(tgt==='InitiateAuth'&&j.AuthFlow==='USER_PASSWORD_AUTH'){const u=users[j.AuthParameters.USERNAME];if(!u||u.pw!==j.AuthParameters.PASSWORD)return send(400,{__type:'NotAuthorizedException',message:'Incorrect username or password.'});
    if(u.temp)return send(200,{ChallengeName:'NEW_PASSWORD_REQUIRED',Session:'sess:'+j.AuthParameters.USERNAME});
    return send(200,{AuthenticationResult:{IdToken:tok(j.AuthParameters.USERNAME,global.SHORT?1:3600),RefreshToken:'ref:'+j.AuthParameters.USERNAME,ExpiresIn:global.SHORT?121:3600}})}
   if(tgt==='InitiateAuth'&&j.AuthFlow==='REFRESH_TOKEN_AUTH'){const u=j.AuthParameters.REFRESH_TOKEN.slice(4);console.log('refresh',u);return send(200,{AuthenticationResult:{IdToken:tok(u),ExpiresIn:3600}})}
   if(tgt==='RespondToAuthChallenge'){const u=j.Session.slice(5);if((j.ChallengeResponses.NEW_PASSWORD||'').length<8)return send(400,{__type:'InvalidPasswordException',message:'Password does not conform'});users[u]={pw:j.ChallengeResponses.NEW_PASSWORD,temp:false};return send(200,{AuthenticationResult:{IdToken:tok(u),RefreshToken:'ref:'+u,ExpiresIn:3600}})}
   return send(400,{__type:'InvalidParameterException',message:tgt})}
  if(url.pathname.startsWith('/fotos')||url.pathname.startsWith('/campo/')){let claims;if(url.pathname.startsWith('/fotos')){const a=(q.headers.authorization||'').replace(/^Bearer /,'');const t=tokens.get(a);if(!t||t.exp<Date.now()){s.writeHead(401,{...cors,'content-type':'application/json'});return s.end('{"message":"Unauthorized"}')}claims={email:t.u}}
   const r=await fotos({rawPath:url.pathname,requestContext:{http:{method:q.method,path:url.pathname},...(claims?{authorizer:{jwt:{claims}}}:{})},body:b,isBase64Encoded:false});
   s.writeHead(r.statusCode,{...cors,...r.headers});return s.end(r.isBase64Encoded?Buffer.from(r.body,'base64'):r.body)}
  if(url.pathname.startsWith('/pub/')){const r=await handler({rawPath:url.pathname,requestContext:{http:{method:'GET',path:url.pathname}},queryStringParameters:{}});s.writeHead(r.statusCode,{...cors,...r.headers});return s.end(r.body)}
  if(url.pathname==='/sync'){const a=(q.headers.authorization||'').replace(/^Bearer /,'');const t=tokens.get(a);
   if(!t||t.exp<Date.now()){s.writeHead(401,{...cors,'content-type':'application/json'});return s.end('{"message":"Unauthorized"}')}
   if(q.method==='POST'&&THR>0){THR--;s.writeHead(503,{...cors,'content-type':'application/json'});return s.end(JSON.stringify({erro:'Banco ocupado, tente novamente',busy:true}))}
   const ev={requestContext:{http:{method:q.method},authorizer:{jwt:{claims:{email:t.u}}}},queryStringParameters:Object.fromEntries(url.searchParams),body:b,isBase64Encoded:false};
   const r=await handler(ev);s.writeHead(r.statusCode,{...cors,...r.headers});return s.end(r.body)}
  s.writeHead(404,cors);s.end()}).listen(4600,()=>console.log('mock aws on 4600'));
})();
