const{DynamoDBClient}=require('@aws-sdk/client-dynamodb');
const{DynamoDBDocumentClient,QueryCommand,BatchWriteCommand,GetCommand}=require('@aws-sdk/lib-dynamodb');
const db=DynamoDBDocumentClient.from(new DynamoDBClient(process.env.DDB_ENDPOINT?{endpoint:process.env.DDB_ENDPOINT}:{}));
const T=process.env.TABLE,PK='LAB';
const C=/^[a-zA-Z]{2,24}$/;
const r=(s,b)=>({statusCode:s,headers:{'content-type':'application/json'},body:JSON.stringify(b)});
const P=/^[A-Za-z0-9_-]{8,64}$/;
const DROP=new Set(['receptoras','protocolos']);
const wait=ms=>new Promise(f=>setTimeout(f,ms));
const busy=x=>/Throughput|Throttl|RequestLimit/i.test(String(x&&(x.name+' '+x.message)));
const ddb=async(cmd,t0)=>{for(let k=0;;k++){try{return await db.send(cmd)}catch(x){if(!busy(x)||!(Date.now()-t0<12000))throw x;await wait(Math.min(2500,250*2**k))}}};
exports.handler=async e=>{
 const t0=Date.now(),who=e.requestContext?.authorizer?.jwt?.claims?.email||'?';
 try{
  const pa=e.rawPath||e.requestContext?.http?.path||'';
  if(pa.startsWith('/pub/')){const id=decodeURIComponent(pa.slice(5));if(!P.test(id))return r(404,{erro:'Link inexistente'});
   const o=await db.send(new GetCommand({TableName:T,Key:{pk:PK,sk:'pub#'+id}}));const d=o.Item&&!o.Item.del&&o.Item.d?JSON.parse(o.Item.d):null;
   if(!d||d.ativo===false)return r(404,{erro:'Link desativado ou inexistente'});
   return{statusCode:200,headers:{'content-type':'application/json','cache-control':'public, max-age=60'},body:JSON.stringify(d)}}
  if(e.requestContext.http.method==='POST'){
   const b=JSON.parse(e.isBase64Encoded?Buffer.from(e.body,'base64').toString():e.body||'{}');
   const ch=(b.changes||[]).filter(c=>C.test(c.c||'')&&typeof c.id==='string'&&c.id.length<80).slice(0,500);
   let t=Date.now()*1000;
   const it=ch.map(c=>DROP.has(c.c)?{DeleteRequest:{Key:{pk:PK,sk:c.c+'#'+c.id}}}:{PutRequest:{Item:{pk:PK,sk:c.c+'#'+c.id,ts:t++,c:c.c,id:c.id,d:c.del?null:JSON.stringify(c.d),del:!!c.del,by:who,u:Number(c.u)||0}}});
   for(let i=0;i<it.length;i+=25){
    let q={[T]:it.slice(i,i+25)};
    for(let k=0;k<8&&q&&q[T]&&q[T].length;k++){const o=await ddb(new BatchWriteCommand({RequestItems:q}),t0);q=o.UnprocessedItems;if(q&&q[T]&&q[T].length)await wait(150*2**k)}
    if(q&&q[T]&&q[T].length)return r(503,{erro:'Banco ocupado, tente novamente',busy:true})
   }
   return r(200,{ok:it.length})
  }
  const q=e.queryStringParameters||{},s=Number(q.since)||0,out=[];
  let K=q.next?JSON.parse(Buffer.from(q.next,'base64').toString()):undefined;
  do{
   const o=await ddb(new QueryCommand({TableName:T,IndexName:'porTs',KeyConditionExpression:'pk=:p and ts>:s',ExpressionAttributeValues:{':p':PK,':s':s},ExclusiveStartKey:K}),t0);
   for(const i of o.Items)out.push({c:i.c,id:i.id,d:i.d?JSON.parse(i.d):null,del:!!i.del,ts:i.ts});
   K=o.LastEvaluatedKey
  }while(K&&out.length<3000);
  return r(200,{v:3,items:out,next:K?Buffer.from(JSON.stringify(K)).toString('base64'):null,now:Date.now()*1000})
 }catch(x){console.error(x);if(busy(x))return r(503,{erro:'Banco ocupado, tente novamente',busy:true});return r(500,{erro:String(x.message||x)})}
};
