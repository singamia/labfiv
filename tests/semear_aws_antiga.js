// Grava itens direto no DynamoDB da AWS simulada, no formato que o servidor antigo (v2) gravava.
// Uso (NODE_PATH=aws/node_modules): node tests/semear_aws_antiga.js '[{"c":"receptoras","id":"x","d":{...}}]'
process.env.AWS_REGION='sa-east-1';process.env.AWS_ACCESS_KEY_ID='x';process.env.AWS_SECRET_ACCESS_KEY='x';
const {DynamoDBClient}=require('@aws-sdk/client-dynamodb');const {DynamoDBDocumentClient,PutCommand}=require('@aws-sdk/lib-dynamodb');
const db=DynamoDBDocumentClient.from(new DynamoDBClient({endpoint:'http://localhost:4567'}));
(async()=>{let ts=Date.now()*1000;for(const x of JSON.parse(process.argv[2]))
 await db.send(new PutCommand({TableName:'dados',Item:{pk:'LAB',sk:x.c+'#'+x.id,ts:ts++,c:x.c,id:x.id,d:x.del?null:JSON.stringify(x.d),del:!!x.del,by:'antigo',u:1}}));console.log('ok')})();
