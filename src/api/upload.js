import { put } from "@vercel/blob";
import { requireAdmin } from "./_lib/auth.js";
export const config={api:{bodyParser:{sizeLimit:"5mb"}}};
export default async function handler(req,res){
 res.setHeader("Cache-Control","no-store");
 if(req.method!=="POST")return res.status(405).end();
 if(!requireAdmin(req,res))return;
 try{
  const {filename,mime,data}=req.body||{};
  if(!data||!mime||!mime.startsWith("image/"))return res.status(400).json({error:"Geçerli bir fotoğraf seçin."});
  if(data.length>4*1024*1024)return res.status(413).json({error:"Fotoğraf boyutu çok büyük."});
  const ext=(String(filename||"photo").split(".").pop()||"jpg").replace(/[^a-z0-9]/gi,"").toLowerCase().slice(0,8)||"jpg";
  const blob=await put("vehicle-photos/"+Date.now()+"-"+Math.random().toString(36).slice(2)+"."+ext,Buffer.from(data,"base64"),{access:"public",addRandomSuffix:true,contentType:mime});
  return res.status(200).json({url:blob.url});
 }catch(err){console.error(err);return res.status(500).json({error:"Fotoğraf yüklenemedi. Depolama bağlantısını kontrol edin."});}
}
