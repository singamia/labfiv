const{DynamoDBClient}=require('@aws-sdk/client-dynamodb');
const{DynamoDBDocumentClient,GetCommand,PutCommand,QueryCommand}=require('@aws-sdk/lib-dynamodb');
const{S3Client,PutObjectCommand,GetObjectCommand,DeleteObjectCommand}=require('@aws-sdk/client-s3');
const db=DynamoDBDocumentClient.from(new DynamoDBClient(process.env.DDB_ENDPOINT?{endpoint:process.env.DDB_ENDPOINT}:{}));
const s3=new S3Client(process.env.S3_ENDPOINT?{endpoint:process.env.S3_ENDPOINT,forcePathStyle:true}:{});
const T=process.env.TABLE,B=process.env.BUCKET,PK='LAB',TK=/^[A-Za-z0-9_-]{8,64}$/,SV=/^[\w-]{1,64}$/;
const r=(s,b,h)=>({statusCode:s,headers:{'content-type':'application/json',...h},body:JSON.stringify(b)});
const get=async sk=>{const o=await db.send(new GetCommand({TableName:T,Key:{pk:PK,sk}}));return o.Item&&!o.Item.del&&o.Item.d?JSON.parse(o.Item.d):null};
const fotosDe=async sid=>{const out=[];let K;do{const o=await db.send(new QueryCommand({TableName:T,KeyConditionExpression:'pk=:p and begins_with(sk,:s)',ExpressionAttributeValues:{':p':PK,':s':'fotos#'},ExclusiveStartKey:K}));
 for(const i of o.Items){if(i.del||!i.d)continue;const d=JSON.parse(i.d);if(d.servicoId===sid)out.push(d)}K=o.LastEvaluatedKey}while(K);return out};
async function salvar(sid,b,origem,who){
 if(typeof b.img!=='string'||b.img.length>5e6||typeof b.thumb!=='string'||b.thumb.length>60000)return r(400,{erro:'Imagem inválida ou muito grande'});
 const buf=Buffer.from(b.img,'base64');if(buf[0]!==0xFF||buf[1]!==0xD8)return r(400,{erro:'Envie uma foto (JPEG)'});
 const id=require('crypto').randomUUID().replace(/-/g,''),key='servicos/'+sid+'/'+id+'.jpg';
 await s3.send(new PutObjectCommand({Bucket:B,Key:key,Body:buf,ContentType:'image/jpeg'}));
 const d={id,servicoId:sid,key,origem,em:Date.now(),by:who,w:+b.w||0,h:+b.h||0,nome:String(b.nome||'').slice(0,80),thumb:b.thumb.startsWith('data:image/jpeg;base64,')?b.thumb:''};
 await db.send(new PutCommand({TableName:T,Item:{pk:PK,sk:'fotos#'+id,ts:Date.now()*1000+Math.floor(Math.random()*999),c:'fotos',id,d:JSON.stringify(d),del:false,by:who,u:d.em}}));
 return r(200,d)}
exports.handler=async e=>{try{
 const m=e.requestContext.http.method,seg=(e.rawPath||'').split('/'),id=decodeURIComponent(seg[2]||''),who=e.requestContext.authorizer?.jwt?.claims?.email;
 const body=()=>JSON.parse(e.isBase64Encoded?Buffer.from(e.body||'','base64').toString():e.body||'{}');
 if(seg[1]==='fotos'){if(!who)return r(401,{erro:'Entre no app'});
  if(m==='POST'){const b=body();if(!SV.test(b.servicoId||''))return r(400,{erro:'Serviço inválido'});return salvar(b.servicoId,b,'lab',who)}
  if(!/^[a-f0-9]{32}$/.test(id))return r(404,{erro:'Foto não encontrada'});const d=await get('fotos#'+id);if(!d)return r(404,{erro:'Foto não encontrada'});
  const o=await s3.send(new GetObjectCommand({Bucket:B,Key:d.key}));
  return{statusCode:200,headers:{'content-type':'image/jpeg','cache-control':'private, max-age=86400'},body:Buffer.from(await o.Body.transformToByteArray()).toString('base64'),isBase64Encoded:true}}
 if(seg[1]==='campo'){if(!TK.test(id))return r(404,{erro:'Link inexistente'});const c=await get('campo#'+id);
  if(!c||c.ativo===false||(c.expira&&Date.now()>c.expira))return r(404,{erro:'Link desativado ou vencido'});
  const F=await fotosDe(c.servicoId);
  if(m==='GET')return r(200,{...c,fotos:F.sort((a,b)=>a.em-b.em).map(f=>({id:f.id,em:f.em,origem:f.origem,thumb:f.thumb}))},{'cache-control':'no-store'});
  const b=body(),who='campo:'+id.slice(0,6);
  if(b.excluir){const f=F.find(x=>x.id===b.excluir);if(!f||f.origem!=='campo')return r(404,{erro:'Foto não encontrada'});
   if(Date.now()-f.em>864e5)return r(403,{erro:'Só dá para excluir fotos enviadas nas últimas 24 horas. Peça ao laboratório.'});
   await db.send(new PutCommand({TableName:T,Item:{pk:PK,sk:'fotos#'+f.id,ts:Date.now()*1000+Math.floor(Math.random()*999),c:'fotos',id:f.id,d:null,del:true,by:who,u:Date.now()}}));
   await s3.send(new DeleteObjectCommand({Bucket:B,Key:f.key}));return r(200,{ok:true})}
  if(F.filter(f=>f.origem==='campo').length>=60)return r(429,{erro:'Limite de fotos deste link atingido'});
  return salvar(c.servicoId,b,'campo',who)}
 return r(404,{erro:'Rota inexistente'})}catch(x){console.error(x);return r(500,{erro:String(x.message||x)})}};
