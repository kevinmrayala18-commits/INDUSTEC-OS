import { createClient } from "npm:@supabase/supabase-js@2.95.0";
const cors={
  "Access-Control-Allow-Origin":"*",
  "Access-Control-Allow-Methods":"POST, OPTIONS",
  "Access-Control-Allow-Headers":"apikey,authorization,content-type",
  "Content-Type":"application/json",
  "Cache-Control":"no-store"
};
const response=(data:unknown,status=200)=>new Response(JSON.stringify(data),{status,headers:cors});
const invalid=()=>response({error:"Usuario o contraseña incorrectos"},401);
Deno.serve(async(req:Request)=>{
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers:cors});
 if(req.method!=="POST")return response({error:"Método no permitido"},405);
 if(!req.headers.get("apikey"))return invalid();
 if(Number(req.headers.get("content-length")||"0")>2048)return invalid();
 let data:Record<string,unknown>;
 try{data=await req.json()}catch{return invalid()}
 const alias=String(data.identifier||"").trim().toLowerCase();
 const password=String(data.password||"");
 if(!/^[a-z][a-z0-9._-]{2,31}@industec\.com$/.test(alias)||!password||password.length>128)return invalid();
 const url=Deno.env.get("SUPABASE_URL")||"";
 const anon=Deno.env.get("SUPABASE_ANON_KEY")||"";
 const secret=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")||"";
 if(!url||!anon||!secret)return response({error:"Servicio de acceso no disponible"},503);
 try{
   const admin=createClient(url,secret,{auth:{persistSession:false,autoRefreshToken:false}});
   const {data:entry,error:findError}=await admin.from("employee_logins")
      .select("user_id,organization_id").eq("login_alias",alias).maybeSingle();
   if(findError)throw findError;
   if(!entry)return invalid();
   const {data:profile,error:profileError}=await admin.from("profiles")
      .select("active,organization_id").eq("id",entry.user_id).maybeSingle();
   if(profileError)throw profileError;
   if(!profile?.active||profile.organization_id!==entry.organization_id)return invalid();
   const {data:found,error:findAuthError}=await admin.auth.admin.getUserById(entry.user_id);
   if(findAuthError||!found.user?.email)return invalid();
   const client=createClient(url,anon,{auth:{persistSession:false,autoRefreshToken:false}});
   // La contraseña nunca se consulta ni se almacena: Supabase Auth verifica las credenciales.
   const {data:signed,error:signError}=await client.auth.signInWithPassword({
     email:found.user.email,password
   });
   if(signError||!signed.session)return invalid();
   return response(signed.session);
 }catch(err){
   console.error("INDUSTEC: error de servicio de acceso",err instanceof Error?err.message:"Error");
   return response({error:"No fue posible comprobar el acceso; inténtalo de nuevo"},503);
 }
});
